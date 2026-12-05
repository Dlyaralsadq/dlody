import { prisma } from "@/lib/prisma";

export const FOUNDER_DOCTOR_LIMIT = 100;

export function isFoundingDoctor(registrationNumber: number | null | undefined): boolean {
  return typeof registrationNumber === "number" && registrationNumber >= 1 && registrationNumber <= FOUNDER_DOCTOR_LIMIT;
}

/** Gives every doctor a permanent signup number, oldest registration first. */
export async function backfillRegistrationNumbers(): Promise<void> {
  const missing = await prisma.doctor.count({ where: { registrationNumber: null } });
  if (missing === 0) return;

  await prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(814220)`;
    const rows = await tx.doctor.findMany({
      where: { registrationNumber: null },
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      select: { id: true },
    });
    const max = await tx.doctor.aggregate({ _max: { registrationNumber: true } });
    let next = (max._max.registrationNumber ?? 0) + 1;
    for (const row of rows) {
      await tx.doctor.update({
        where: { id: row.id },
        data: { registrationNumber: next },
      });
      next += 1;
    }
  });
}
