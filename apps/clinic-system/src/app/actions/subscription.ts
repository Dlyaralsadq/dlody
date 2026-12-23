"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath, revalidateTag } from "next/cache";
import { getAppSession } from "@/lib/auth";
import { BASIC_PLAN_FREE, basicFreeUntil, purchaseBlocked, stackFull } from "@/lib/planPhase";
import { assertAdmin, recordManualPayment } from "@/lib/manualPayment";
import { sendMessage, getAdminUserId } from "./messages";

const DEFAULT_MONTHLY = 50;
const DEFAULT_YEARLY = 500;
const DEFAULT_FOUNDER_MONTHLY = 30;
const DEFAULT_FOUNDER_YEARLY = 300;

function normalizeUsd(value: number, fallback: number): number {
  if (!Number.isFinite(value) || value < 0) return fallback;
  // Auto-convert legacy IQD values (>= 1,000) to USD at 1,500 IQD/USD
  if (value >= 1000) return Math.max(1, Math.round(value / 1500));
  return Math.round(value);
}

export type SubscriptionPricing = {
  monthlyPrice: number;
  yearlyPrice: number;
  founderMonthlyPrice: number;
  founderYearlyPrice: number;
};

export type CheckoutPricing = {
  monthlyPrice: number;
  yearlyPrice: number;
  regularMonthlyPrice: number;
  regularYearlyPrice: number;
  founder: boolean;
};

function readPricing(row: {
  monthlyPrice: number;
  yearlyPrice: number;
  founderMonthlyPrice?: number | null;
  founderYearlyPrice?: number | null;
}): SubscriptionPricing {
  return {
    monthlyPrice: normalizeUsd(row.monthlyPrice, DEFAULT_MONTHLY),
    yearlyPrice: normalizeUsd(row.yearlyPrice, DEFAULT_YEARLY),
    founderMonthlyPrice: normalizeUsd(row.founderMonthlyPrice ?? DEFAULT_FOUNDER_MONTHLY, DEFAULT_FOUNDER_MONTHLY),
    founderYearlyPrice: normalizeUsd(row.founderYearlyPrice ?? DEFAULT_FOUNDER_YEARLY, DEFAULT_FOUNDER_YEARLY),
  };
}

export async function getSubscriptionPricing(): Promise<SubscriptionPricing> {
  const row = await prisma.platformSettings.findUnique({ where: { id: "default" } });
  if (!row) {
    const created = await prisma.platformSettings.create({
      data: {
        id: "default",
        monthlyPrice: DEFAULT_MONTHLY,
        yearlyPrice: DEFAULT_YEARLY,
        founderMonthlyPrice: DEFAULT_FOUNDER_MONTHLY,
        founderYearlyPrice: DEFAULT_FOUNDER_YEARLY,
      },
    });
    return readPricing(created);
  }
  return readPricing(row);
}

export async function getCheckoutPricing(doctorId?: string | null): Promise<CheckoutPricing> {
  const pricing = await getSubscriptionPricing();
  if (!doctorId) {
    return {
      monthlyPrice: pricing.monthlyPrice,
      yearlyPrice: pricing.yearlyPrice,
      regularMonthlyPrice: pricing.monthlyPrice,
      regularYearlyPrice: pricing.yearlyPrice,
      founder: false,
    };
  }
  const { isFoundingDoctor } = await import("@/lib/doctorRegistration");
  const doctor = await prisma.doctor.findUnique({
    where: { id: doctorId },
    select: { registrationNumber: true, createdAt: true },
  });
  // Founding prices belong to the first 100 doctors who pre-registered, before launch.
  const settings = await prisma.platformSettings.findUnique({
    where: { id: "default" },
    select: { doctorLaunchAt: true },
  });
  const preRegistered = !settings?.doctorLaunchAt || (!!doctor && doctor.createdAt <= settings.doctorLaunchAt);
  const founder = preRegistered && isFoundingDoctor(doctor?.registrationNumber);
  return {
    monthlyPrice: founder ? pricing.founderMonthlyPrice : pricing.monthlyPrice,
    yearlyPrice: founder ? pricing.founderYearlyPrice : pricing.yearlyPrice,
    regularMonthlyPrice: pricing.monthlyPrice,
    regularYearlyPrice: pricing.yearlyPrice,
    founder,
  };
}

export async function updateSubscriptionPricing(input: {
  monthlyPrice: number;
  yearlyPrice: number;
  founderMonthlyPrice: number;
  founderYearlyPrice: number;
}): Promise<{ success: boolean; error?: string }> {
  const session = await getAppSession();
  if (!session || session.role !== "admin") return { success: false, error: "unauthorized" };

  const monthly = Math.round(Number(input.monthlyPrice));
  const yearly = Math.round(Number(input.yearlyPrice));
  const founderMonthly = Math.round(Number(input.founderMonthlyPrice));
  const founderYearly = Math.round(Number(input.founderYearlyPrice));
  const values = [monthly, yearly, founderMonthly, founderYearly];
  if (values.some((value) => !Number.isFinite(value) || value < 0)) {
    return { success: false, error: "invalid" };
  }

  await prisma.platformSettings.upsert({
    where: { id: "default" },
    update: {
      monthlyPrice: monthly,
      yearlyPrice: yearly,
      founderMonthlyPrice: founderMonthly,
      founderYearlyPrice: founderYearly,
    },
    create: {
      id: "default",
      monthlyPrice: monthly,
      yearlyPrice: yearly,
      founderMonthlyPrice: founderMonthly,
      founderYearlyPrice: founderYearly,
    },
  });

  revalidatePath("/[locale]/subscribe", "page");
  revalidatePath("/[locale]/doctor/settings", "page");
  revalidatePath("/[locale]/admin", "page");
  return { success: true };
}

export async function setDoctorSubscription(
  doctorId: string,
  expiresAt: Date,
  plan: "basic" | "full" = "full",
  paidUsd?: number
) {
  await assertAdmin();
  await recordManualPayment(
    doctorId,
    plan,
    (expiresAt.getTime() - Date.now()) / (30 * 24 * 60 * 60 * 1000),
    paidUsd
  );
  let nextPlan: string = plan;
  let nextExpiry = expiresAt;
  if (plan === "full" && BASIC_PLAN_FREE) {
    const months = Math.max(1, Math.round((expiresAt.getTime() - Date.now()) / (30 * 24 * 60 * 60 * 1000)));
    const existing = await prisma.doctorSubscription.findUnique({
      where: { doctorId },
      select: { plan: true, expiresAt: true },
    });
    ({ plan: nextPlan, expiresAt: nextExpiry } = stackFull(existing, months, new Date()));
    nextExpiry = basicFreeUntil();
    if (!nextPlan.startsWith("fx:")) nextPlan = `fx:${expiresAt.getTime()}`;
  } else if (plan === "basic" && BASIC_PLAN_FREE) {
    nextPlan = "basic";
    nextExpiry = basicFreeUntil();
  }
  await prisma.doctorSubscription.upsert({
    where: { doctorId },
    update: { expiresAt: nextExpiry, plan: nextPlan, notified: false },
    create: { doctorId, expiresAt: nextExpiry, plan: nextPlan, notified: false },
  });
  revalidateTag("subscriptions", "default");
  revalidatePath("/[locale]/admin", "layout");
  return { success: true };
}

export type PlanRequest = "upgrade_monthly" | "upgrade_yearly" | "renew_basic" | "renew_full" | "downgrade_basic";

export async function requestPlanChange(
  request: PlanRequest,
  note?: string
): Promise<{ success: boolean; error?: string }> {
  const session = await getAppSession();
  if (!session || session.role !== "doctor") return { success: false, error: "unauthorized" };

  const doctor = await prisma.doctor.findFirst({
    where: { userId: session.userId },
    select: { id: true, nameAr: true, phone: true },
  });
  const adminId = await getAdminUserId();
  if (!doctor || !adminId) return { success: false, error: "unavailable" };

  if (BASIC_PLAN_FREE && (request === "renew_basic" || request === "downgrade_basic")) {
    return { success: false, error: "plan_active" };
  }

  if (request !== "downgrade_basic") {
    const running = await prisma.doctorSubscription.findUnique({
      where: { doctorId: doctor.id },
      select: { plan: true, expiresAt: true },
    });
    if (purchaseBlocked(running, request === "renew_basic" ? "basic" : "full")) {
      return { success: false, error: "plan_active" };
    }
  }

  const pricing = await getCheckoutPricing(doctor.id);
  const founderNote = pricing.founder ? " — خصم أوائل الأطباء في كل تجديد" : "";
  const labels: Record<PlanRequest, string> = {
    upgrade_monthly: `الترقية إلى الخطة الكاملة — شهري ($${pricing.monthlyPrice}${founderNote})`,
    upgrade_yearly: `الترقية إلى الخطة الكاملة — سنوي ($${pricing.yearlyPrice}${founderNote})`,
    renew_basic: "تجديد الخطة الأساسية ($10)",
    renew_full: `تجديد الخطة الكاملة ($${pricing.monthlyPrice}/شهر${founderNote})`,
    downgrade_basic: "التحويل إلى الخطة الأساسية ($10)",
  };
  const extra = note?.trim().slice(0, 300);
  const msg =
    `طلب اشتراك من د. ${doctor.nameAr}: ${labels[request]}` +
    (doctor.phone ? `\nالهاتف: ${doctor.phone}` : "") +
    (extra ? `\nملاحظة: ${extra}` : "");

  await sendMessage(session.userId, adminId, msg);
  return { success: true };
}

export async function getDoctorSubscriptions() {
  return prisma.doctorSubscription.findMany({
    orderBy: { expiresAt: "asc" },
    select: { doctorId: true, expiresAt: true, plan: true },
  });
}

export async function checkAndSendSubscriptionReminders() {
  const now = new Date();
  const twoDaysFromNow = new Date(now.getTime() + 2 * 24 * 60 * 60 * 1000);

  const expiring = await prisma.doctorSubscription.findMany({
    where: {
      expiresAt: { lte: twoDaysFromNow, gte: now },
      notified: false,
    },
  });

  const adminId = await getAdminUserId();

  for (const sub of expiring) {
    const doctor = await prisma.doctor.findUnique({
      where: { id: sub.doctorId },
      include: { user: true },
    });

    if (doctor?.user?.id) {
      const daysLeft = Math.ceil((sub.expiresAt.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
      const msg = `تنبيه: ينتهي اشتراكك في النظام خلال ${daysLeft} يوم${daysLeft === 1 ? "" : ""}. يرجى التواصل مع مدير النظام لتجديد الاشتراك.`;
      await sendMessage("system", doctor.user.id, msg);

      // Notify admin too
      if (adminId) {
        await sendMessage("system", adminId, `تنبيه: اشتراك د. ${doctor.nameAr} ينتهي خلال ${daysLeft} يوم.`);
      }

      await prisma.doctorSubscription.update({
        where: { id: sub.id },
        data: { notified: true },
      });
    }
  }
  return { checked: expiring.length };
}
