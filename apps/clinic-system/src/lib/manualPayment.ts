import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { getUsdToIqdRate } from "@/lib/wayl";

export async function assertAdmin(): Promise<void> {
  const session = await getSession();
  if (!session || session.role !== "admin") throw new Error("unauthorized");
}

/**
 * Records a payment the admin collected by hand (cash, transfer) so it counts in the revenue
 * and shows as "manual" next to the Wayl online payments. Does nothing when no amount is given
 * (a free grant or a correction).
 */
export async function recordManualPayment(
  doctorId: string,
  plan: "basic" | "full",
  months: number,
  paidUsd?: number
): Promise<void> {
  if (!paidUsd || !Number.isFinite(paidUsd) || paidUsd <= 0) return;
  const now = new Date();
  await prisma.subscriptionOrder.create({
    data: {
      doctorId,
      plan,
      months: Math.max(1, Math.round(months)),
      amountIqd: Math.round(paidUsd * getUsdToIqdRate()),
      provider: "manual",
      status: "paid",
      paymentMethod: "manual",
      paidAt: now,
    },
  });
}
