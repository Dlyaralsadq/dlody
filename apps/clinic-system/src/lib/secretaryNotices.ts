import { prisma } from "@/lib/prisma";
import { getAppSession } from "@/lib/auth";

/** Records a change only when the signed-in user is that clinic's secretary. */
export async function recordSecretaryNotice(doctorId: string, summary: string) {
  try {
    const text = summary.trim();
    if (!doctorId || !text) return;
    const session = await getAppSession();
    if (!session || session.role !== "secretary") return;
    const user = await prisma.user.findUnique({
      where: { id: session.userId },
      select: { name: true, linkedDoctorId: true },
    });
    if (!user || user.linkedDoctorId !== doctorId) return;
    await prisma.secretaryNotice.create({
      data: { doctorId, actorName: user.name?.trim() || "السكرتير", summary: text },
    });
  } catch (err) {
    console.error("[secretaryNotice]", err);
  }
}

export async function getSecretaryNotices(doctorId: string) {
  const since = new Date(Date.now() - 18 * 60 * 60 * 1000);
  return prisma.secretaryNotice.findMany({
    where: { doctorId, createdAt: { gte: since } },
    orderBy: { createdAt: "desc" },
    take: 30,
  });
}

export function formatNoticeWhen(date: Date) {
  return new Intl.DateTimeFormat("ar-IQ", {
    hour: "numeric",
    minute: "2-digit",
    day: "numeric",
    month: "short",
  }).format(date);
}
