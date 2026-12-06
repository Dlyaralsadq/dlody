"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { getAppSession } from "@/lib/auth";

const MAX_LENGTH = 1000;

type Actor = {
  userId: string;
  doctorId: string;
  name: string;
  role: "doctor" | "secretary";
};

async function clinicActor(): Promise<Actor | null> {
  const session = await getAppSession();
  if (!session) return null;

  if (session.role === "doctor") {
    const doctor = await prisma.doctor.findUnique({
      where: { userId: session.userId },
      select: { id: true, nameAr: true, name: true },
    });
    if (!doctor) return null;
    return {
      userId: session.userId,
      doctorId: doctor.id,
      name: doctor.nameAr || doctor.name || session.name,
      role: "doctor",
    };
  }

  if (session.role === "secretary") {
    const user = await prisma.user.findUnique({
      where: { id: session.userId },
      select: { name: true, linkedDoctorId: true, isActive: true },
    });
    if (!user?.linkedDoctorId || user.isActive === false) return null;
    return {
      userId: session.userId,
      doctorId: user.linkedDoctorId,
      name: user.name || session.name,
      role: "secretary",
    };
  }

  return null;
}

export type ClinicChatMessage = {
  id: string;
  fromUserId: string;
  fromName: string;
  fromRole: string;
  content: string;
  createdAt: Date;
};

export async function getClinicChatState(): Promise<
  | { ok: false }
  | {
      ok: true;
      messages: ClinicChatMessage[];
      unread: number;
      role: "doctor" | "secretary";
      userId: string;
      hasSecretary: boolean;
    }
> {
  const actor = await clinicActor();
  if (!actor) return { ok: false };

  const [rows, read, secretaryCount] = await Promise.all([
    prisma.clinicMessage.findMany({
      where: { doctorId: actor.doctorId },
      orderBy: { createdAt: "desc" },
      take: 80,
    }),
    prisma.clinicMessageRead.findUnique({
      where: { doctorId_userId: { doctorId: actor.doctorId, userId: actor.userId } },
    }),
    prisma.user.count({
      where: { linkedDoctorId: actor.doctorId, role: "secretary", isActive: true },
    }),
  ]);

  const messages = rows.reverse().map((row) => ({
    id: row.id,
    fromUserId: row.fromUserId,
    fromName: row.fromName,
    fromRole: row.fromRole,
    content: row.content,
    createdAt: row.createdAt,
  }));
  const readAt = read?.readAt.getTime() ?? 0;
  const unread = messages.filter(
    (message) => message.fromUserId !== actor.userId && message.createdAt.getTime() > readAt,
  ).length;

  return {
    ok: true,
    messages,
    unread,
    role: actor.role,
    userId: actor.userId,
    hasSecretary: secretaryCount > 0,
  };
}

export async function sendClinicChat(content: string): Promise<{ success: boolean }> {
  const actor = await clinicActor();
  const text = content.trim();
  if (!actor || !text || text.length > MAX_LENGTH) return { success: false };

  await prisma.clinicMessage.create({
    data: {
      doctorId: actor.doctorId,
      fromUserId: actor.userId,
      fromName: actor.name,
      fromRole: actor.role,
      content: text,
    },
  });

  revalidatePath("/[locale]/doctor", "layout");
  revalidatePath("/[locale]/secretary", "page");
  return { success: true };
}

export async function markClinicChatRead(): Promise<void> {
  const actor = await clinicActor();
  if (!actor) return;
  await prisma.clinicMessageRead.upsert({
    where: { doctorId_userId: { doctorId: actor.doctorId, userId: actor.userId } },
    create: { doctorId: actor.doctorId, userId: actor.userId, readAt: new Date() },
    update: { readAt: new Date() },
  });
}
