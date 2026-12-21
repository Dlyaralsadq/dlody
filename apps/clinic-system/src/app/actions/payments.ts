"use server";

import { prisma } from "@/lib/prisma";
import { getAppSession } from "@/lib/auth";
import { intakeBlocksAccess } from "@/lib/doctorLaunch";
import { purchaseBlocked } from "@/lib/planPhase";
import { getCheckoutPricing } from "./subscription";
import {
  isWaylConfigured,
  getBasicPriceIqd,
  usdToIqd,
  getAppBaseUrl,
  createWaylPaymentLink,
  fetchWaylPaymentLink,
  isWaylLinkPaid,
  fulfillSubscriptionOrder,
} from "@/lib/wayl";

export type CheckoutTier = "basic_monthly" | "full_monthly" | "full_yearly";

export async function startSubscriptionCheckout(
  tier: CheckoutTier,
  locale: string
): Promise<{ success: true; checkoutUrl: string } | { success: false; error: string }> {
  const session = await getAppSession();
  if (!session || session.role !== "doctor") {
    return { success: false, error: "unauthorized" };
  }
  if (!isWaylConfigured()) {
    return { success: false, error: "not_configured" };
  }

  const doctor = await prisma.doctor.findFirst({
    where: { userId: session.userId },
    select: { id: true, nameAr: true, intakeStatus: true },
  });
  if (!doctor) {
    return { success: false, error: "doctor_not_found" };
  }
  // No plan can be bought until the doctor's identity and license are accepted.
  if (intakeBlocksAccess(doctor.intakeStatus)) {
    return { success: false, error: "identity_required" };
  }

  // A plan that is still running cannot be bought again; renew after it ends.
  const runningSub = await prisma.doctorSubscription.findUnique({
    where: { doctorId: doctor.id },
    select: { plan: true, expiresAt: true },
  });
  if (purchaseBlocked(runningSub, tier === "basic_monthly" ? "basic" : "full")) {
    return { success: false, error: "plan_active" };
  }

  const pricing = await getCheckoutPricing(doctor.id);
  const safeLocale = locale === "en" ? "en" : "ar";

  let plan: "basic" | "full";
  let months: number;
  let amountIqd: number;
  let label: string;

  if (tier === "basic_monthly") {
    plan = "basic";
    months = 1;
    amountIqd = getBasicPriceIqd();
    label = "طبيبي — الخطة الأساسية ($10 / شهر)";
  } else if (tier === "full_yearly") {
    plan = "full";
    months = 12;
    amountIqd = usdToIqd(pricing.yearlyPrice);
    label = `طبيبي — اشتراك العيادة الكامل ($${pricing.yearlyPrice} / سنة)`;
  } else {
    plan = "full";
    months = 1;
    amountIqd = usdToIqd(pricing.monthlyPrice);
    label = `طبيبي — اشتراك العيادة الكامل ($${pricing.monthlyPrice} / شهر)`;
  }

  const order = await prisma.subscriptionOrder.create({
    data: {
      doctorId: doctor.id,
      plan,
      months,
      amountIqd,
      provider: "wayl",
      status: "pending",
    },
  });

  const redirectionUrl = `${getAppBaseUrl()}/${safeLocale}/doctor/settings?tab=subscription&payment=return&ref=${encodeURIComponent(order.id)}`;

  const created = await createWaylPaymentLink({
    referenceId: order.id,
    amountIqd,
    label,
    redirectionUrl,
  });

  if (created.ok === false) {
    const errCode = created.error;
    await prisma.subscriptionOrder.update({
      where: { id: order.id },
      data: { status: "failed" },
    });
    return { success: false, error: errCode };
  }

  await prisma.subscriptionOrder.update({
    where: { id: order.id },
    data: {
      checkoutUrl: created.url,
      providerCode: created.code ?? null,
    },
  });

  return { success: true, checkoutUrl: created.url };
}

export async function verifyReturnedOrder(
  referenceId: string
): Promise<{ status: "paid" | "pending" | "failed"; plan?: string }> {
  const session = await getAppSession();
  if (!session || session.role !== "doctor") return { status: "failed" };

  const doctor = await prisma.doctor.findFirst({
    where: { userId: session.userId },
    select: { id: true },
  });
  if (!doctor) return { status: "failed" };

  const order = await prisma.subscriptionOrder.findUnique({ where: { id: referenceId } });
  if (!order || order.doctorId !== doctor.id) return { status: "failed" };
  if (order.status === "paid") return { status: "paid", plan: order.plan };
  if (order.status === "failed") return { status: "failed" };

  const link = await fetchWaylPaymentLink(referenceId);
  if (link.ok && isWaylLinkPaid(link.status) && (link.total ?? 0) >= order.amountIqd) {
    const res = await fulfillSubscriptionOrder(referenceId, link.paymentMethod);
    if (res.fulfilled) return { status: "paid", plan: res.plan };
  }

  if (
    link.status === "Cancelled" ||
    link.status === "Rejected" ||
    link.status === "Returned"
  ) {
    await prisma.subscriptionOrder.updateMany({
      where: { id: referenceId, status: "pending" },
      data: { status: "failed" },
    });
    return { status: "failed" };
  }

  return { status: "pending" };
}
