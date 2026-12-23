"use server";

import { prisma } from "@/lib/prisma";
import { isStrongPassword } from "@/lib/passwordPolicy";
import { assertAdmin, recordManualPayment } from "@/lib/manualPayment";
import { revalidatePath, revalidateTag } from "next/cache";
import { hashPassword } from "@/lib/auth";
import { generateId } from "@/lib/utils";
import { normalizeAccountEmail } from "@/lib/realEmail";
import { makePendingUsername } from "@/lib/usernamePolicy";
import { deliverEmailCode } from "@/app/actions/contactVerification";
import { BASIC_PLAN_FREE, basicFreeUntil, stackFull } from "@/lib/planPhase";

async function countOrZero(query: Promise<number>) {
  try {
    return await query;
  } catch {
    return 0;
  }
}

export async function getAdminStats() {
  const [totalDoctors, activeDoctors, totalSpecialties, totalPatients, doctorsWithAccounts, registeredPatients, platformVisits] =
    await Promise.all([
      prisma.doctor.count(),
      prisma.doctor.count({ where: { isActive: true } }),
      prisma.specialty.count(),
      prisma.patient.count(),
      prisma.doctor.count({ where: { userId: { not: null } } }),
      prisma.user.count({ where: { role: "patient" } }),
      countOrZero(prisma.platformVisit.count()),
    ]);

  const { getSiteTrafficStats } = await import("@/lib/siteTraffic");
  const traffic = await getSiteTrafficStats();

  return {
    totalDoctors,
    activeDoctors,
    totalSpecialties,
    totalPatients,
    doctorsWithAccounts,
    registeredPatients,
    platformVisits,
    siteVisitsToday: traffic.visits.today,
    appInstalls: traffic.installs.total,
  };
}

export async function getDoctorsWithAccounts() {
  const { backfillRegistrationNumbers } = await import("@/lib/doctorRegistration");
  await backfillRegistrationNumbers();
  const doctors = await prisma.doctor.findMany({
    include: {
      specialty: true,
      user: { select: { id: true, username: true, isActive: true, createdAt: true } },
      _count: { select: { appointments: true, patients: true } },
    },
    orderBy: { registrationNumber: "asc" },
  });

  const views = await prisma.doctorPageView.groupBy({
    by: ["doctorId", "kind"],
    _count: { _all: true },
  }).catch(() => [] as { doctorId: string; kind: string; _count: { _all: number } }[]);

  const profileViews = new Map<string, number>();
  const clinicViews = new Map<string, number>();
  for (const row of views) {
    if (row.kind === "clinic") clinicViews.set(row.doctorId, row._count._all);
    else profileViews.set(row.doctorId, (profileViews.get(row.doctorId) ?? 0) + row._count._all);
  }

  return doctors.map((doctor) => ({
    ...doctor,
    profileViews: profileViews.get(doctor.id) ?? 0,
    clinicViews: clinicViews.get(doctor.id) ?? 0,
  }));
}

export async function createDoctorWithAccount(data: {
  name: string;
  nameAr: string;
  email?: string;
  phone?: string;
  specialtyId: string;
  licenseNumber?: string;
  qualification?: string;
  qualificationAr?: string;
  experienceYears?: number;
  consultationFee?: number;
  workingDays?: string;
  workingHoursStart?: string;
  workingHoursEnd?: string;
  username: string;
  password: string;
}) {
  const { username, password, email: rawEmail, ...doctorData } = data;
  if (!isStrongPassword(password)) return { success: false, error: "weak_password" };
  const checkedEmail = await normalizeAccountEmail(rawEmail);
  if (checkedEmail.status === "error") return { success: false, error: checkedEmail.error };
  const email = checkedEmail.status === "ok" ? checkedEmail.email : null;
  if (!email) return { success: false, error: "email_required" };

  const existingUser = await prisma.user.findUnique({ where: { username } });
  if (existingUser) {
    return { success: false, error: "username_taken" };
  }
  if (email) {
    const emailTaken = await prisma.user.findUnique({ where: { email } });
    if (emailTaken) return { success: false, error: "email_taken" };
  }

  const hashedPwd = await hashPassword(password);

  const user = await prisma.user.create({
    data: {
      username,
      password: hashedPwd,
      name: data.nameAr || data.name,
      role: "doctor",
      email,
      emailVerified: false,
      phone: data.phone?.replace(/\D/g, "") || null,
    },
  });

  await prisma.doctor.create({
    data: {
      ...doctorData,
      email,
      userId: user.id,
    },
  });
  const { backfillRegistrationNumbers } = await import("@/lib/doctorRegistration");
  await backfillRegistrationNumbers();
  await deliverEmailCode(user.id, "ar");

  revalidatePath("/[locale]/admin", "layout");
  return { success: true };
}

export async function updateDoctorAndAccount(
  doctorId: string,
  data: {
    name?: string;
    nameAr?: string;
    email?: string;
    phone?: string;
    specialtyId?: string;
    licenseNumber?: string;
    qualification?: string;
    experienceYears?: number;
    consultationFee?: number;
    workingDays?: string;
    workingHoursStart?: string;
    workingHoursEnd?: string;
    isActive?: boolean;
    logoUrl?: string;
    clinicLat?: number;
    clinicLng?: number;
    clinicAddress?: string;
  }
) {
  const next = { ...data };
  let emailUpdate: string | null | undefined;
  if (next.email !== undefined) {
    const checkedEmail = await normalizeAccountEmail(next.email);
    if (checkedEmail.status === "error") return { success: false, error: checkedEmail.error };
    emailUpdate = checkedEmail.status === "ok" ? checkedEmail.email : null;
    delete next.email;
    const doctor = await prisma.doctor.findUnique({ where: { id: doctorId }, select: { userId: true, email: true } });
    if (doctor?.userId && (doctor.email ?? "") !== (emailUpdate ?? "")) {
      if (emailUpdate) {
        const taken = await prisma.user.findFirst({
          where: { email: emailUpdate, NOT: { id: doctor.userId } },
        });
        if (taken) return { success: false, error: "email_taken" };
      }
      await prisma.user.update({
        where: { id: doctor.userId },
        data: { email: emailUpdate, emailVerified: false },
      });
    }
  }

  await prisma.doctor.update({
    where: { id: doctorId },
    data: { ...next, ...(emailUpdate !== undefined ? { email: emailUpdate } : {}) },
  });
  revalidatePath("/[locale]/admin", "layout");
  return { success: true };
}

export async function createAccountForDoctor(doctorId: string, username: string, password: string) {
  const doctor = await prisma.doctor.findUnique({ where: { id: doctorId }, include: { user: true } });
  if (!doctor) return { success: false, error: "doctor_not_found" };
  if (doctor.userId) return { success: false, error: "already_has_account" };
  if (!isStrongPassword(password)) return { success: false, error: "weak_password" };

  if (!doctor.email) return { success: false, error: "email_required" };
  const existingUser = await prisma.user.findUnique({ where: { username } });
  if (existingUser) return { success: false, error: "username_taken" };
  const emailTaken = await prisma.user.findUnique({ where: { email: doctor.email } });
  if (emailTaken) return { success: false, error: "email_taken" };

  const hashedPwd = await hashPassword(password);
  const user = await prisma.user.create({
    data: {
      username,
      password: hashedPwd,
      name: doctor.nameAr || doctor.name,
      role: "doctor",
      email: doctor.email,
      emailVerified: false,
      phone: doctor.phone,
    },
  });

  await prisma.doctor.update({ where: { id: doctorId }, data: { userId: user.id } });
  await deliverEmailCode(user.id, "ar");

  revalidatePath("/[locale]/admin", "layout");
  return { success: true };
}

export async function resetDoctorPassword(doctorId: string, newPassword: string) {
  const doctor = await prisma.doctor.findUnique({ where: { id: doctorId } });
  if (!doctor?.userId) return { success: false, error: "no_account" };
  if (!isStrongPassword(newPassword)) return { success: false, error: "weak_password" };

  const hashedPwd = await hashPassword(newPassword);
  await prisma.user.update({ where: { id: doctor.userId }, data: { password: hashedPwd } });

  return { success: true };
}

export async function toggleDoctorStatus(doctorId: string, isActive: boolean) {
  const doctor = await prisma.doctor.update({
    where: { id: doctorId },
    data: { isActive },
  });

  // Toggle doctor's own account
  if (doctor.userId) {
    await prisma.user.update({ where: { id: doctor.userId }, data: { isActive } });
  }

  // Toggle all secretaries linked to this doctor
  await prisma.user.updateMany({
    where: { linkedDoctorId: doctorId, role: "secretary" },
    data: { isActive },
  });

  revalidatePath("/[locale]/admin", "layout");
  return { success: true };
}

export async function deleteDoctorAndAccount(doctorId: string) {
  try {
    const doctor = await prisma.doctor.findUnique({ where: { id: doctorId } });
    if (!doctor) return { success: false, error: "not_found" };

    // One transaction: if any step fails nothing is deleted (no half-deleted doctor).
    // Appointment.doctorId has no cascade, so appointments must go first, otherwise
    // the delete is rejected by the database for any doctor that has bookings.
    await prisma.$transaction(async (tx) => {
      await tx.appointment.deleteMany({ where: { doctorId } });
      await tx.doctor.update({ where: { id: doctorId }, data: { userId: null } });
      if (doctor.userId) {
        await tx.user.delete({ where: { id: doctor.userId } });
      }
      await tx.doctor.delete({ where: { id: doctorId } });
    });

    revalidatePath("/[locale]/admin", "layout");
    return { success: true };
  } catch (err) {
    console.error("deleteDoctorAndAccount failed", err);
    return { success: false, error: "delete_failed" };
  }
}

export async function createSecretaryAccount(doctorId: string, emailRaw: string, password: string, name: string) {
  if (!isStrongPassword(password)) return { success: false, error: "weak_password" };
  const checked = await normalizeAccountEmail(emailRaw);
  if (checked.status === "error") return { success: false, error: checked.error };
  if (checked.status !== "ok") return { success: false, error: "email_required" };
  const existing = await prisma.user.findUnique({ where: { email: checked.email } });
  if (existing) return { success: false, error: "email_taken" };

  const hashedPwd = await hashPassword(password);
  const created = await prisma.user.create({
    data: {
      username: makePendingUsername(),
      password: hashedPwd,
      name,
      email: checked.email,
      emailVerified: false,
      role: "secretary",
      linkedDoctorId: doctorId,
    },
  });
  await deliverEmailCode(created.id, "ar");

  revalidatePath("/[locale]/admin", "layout");
  return { success: true };
}

export async function getSecretariesForDoctor(doctorId: string) {
  return prisma.user.findMany({
    where: { linkedDoctorId: doctorId, role: "secretary" },
    select: { id: true, username: true, name: true, isActive: true, createdAt: true },
  });
}

export async function activateDoctorSubscription(
  doctorId: string,
  months: number,
  plan: "basic" | "full" = "full",
  paidUsd?: number
) {
  await assertAdmin();
  await recordManualPayment(doctorId, plan, months, paidUsd);
  const now = new Date();
  const existing = await prisma.doctorSubscription.findUnique({
    where: { doctorId },
    select: { plan: true, expiresAt: true },
  });
  let nextPlan: string = plan;
  let expiresAt = new Date(now);
  expiresAt.setMonth(expiresAt.getMonth() + months);
  if (plan === "full") {
    ({ plan: nextPlan, expiresAt } = stackFull(existing, months, now));
  } else if (BASIC_PLAN_FREE) {
    nextPlan = "basic";
    expiresAt = basicFreeUntil();
  }

  await prisma.doctorSubscription.upsert({
    where: { doctorId },
    update: { expiresAt, plan: nextPlan, notified: false },
    create: { doctorId, expiresAt, plan: nextPlan, notified: false },
  });

  // Also make sure doctor is active
  await prisma.doctor.update({ where: { id: doctorId }, data: { isActive: true } });
  const doctor = await prisma.doctor.findUnique({ where: { id: doctorId } });
  if (doctor?.userId) {
    await prisma.user.update({ where: { id: doctor.userId }, data: { isActive: true } });
  }

  revalidateTag("subscriptions", "default");
  revalidatePath("/[locale]/admin", "layout");
  return { success: true };
}

export async function getDoctorFullDetails(doctorId: string) {
  const now = new Date();
  const { listDoctorCredentialKinds } = await import("@/lib/doctorCredentials");
  const [doctor, subscription, secretaries, appointmentsCount, profileViews, clinicViews, credentialKinds] = await Promise.all([
    prisma.doctor.findUnique({
      where: { id: doctorId },
      include: {
        specialty: true,
        user: { select: { id: true, username: true, isActive: true, createdAt: true } },
        _count: { select: { appointments: true, patients: true } },
      },
    }),
    prisma.doctorSubscription.findFirst({ where: { doctorId } }),
    prisma.user.findMany({
      where: { linkedDoctorId: doctorId, role: "secretary" },
      select: { id: true, username: true, name: true, isActive: true },
    }),
    prisma.appointment.count({ where: { doctorId } }),
    countOrZero(prisma.doctorPageView.count({ where: { doctorId, kind: "profile" } })),
    countOrZero(prisma.doctorPageView.count({ where: { doctorId, kind: "clinic" } })),
    listDoctorCredentialKinds(doctorId),
  ]);

  return {
    doctor,
    credentialKinds,
    subscription,
    isSubscribed: subscription ? subscription.expiresAt > now : false,
    secretaries,
    totalAppointments: appointmentsCount,
    profileViews,
    clinicViews,
  };
}
