"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath, revalidateTag } from "next/cache";
import { getAppSession } from "@/lib/auth";
import { sendMessage, getAdminUserId } from "./messages";

const DEFAULT_MONTHLY = 50;
const DEFAULT_YEARLY = 500;

function normalizeUsd(value: number, fallback: number): number {
  if (!Number.isFinite(value) || value < 0) return fallback;
  // Auto-convert legacy IQD values (>= 1,000) to USD at 1,500 IQD/USD
  if (value >= 1000) return Math.max(1, Math.round(value / 1500));
  return Math.round(value);
}

export type SubscriptionPricing = {
  monthlyPrice: number;
  yearlyPrice: number;
};

export async function getSubscriptionPricing(): Promise<SubscriptionPricing> {
  const row = await prisma.platformSettings.findUnique({ where: { id: "default" } });
  if (!row) {
    const created = await prisma.platformSettings.create({
      data: { id: "default", monthlyPrice: DEFAULT_MONTHLY, yearlyPrice: DEFAULT_YEARLY },
    });
    return { monthlyPrice: created.monthlyPrice, yearlyPrice: created.yearlyPrice };
  }
  return {
    monthlyPrice: normalizeUsd(row.monthlyPrice, DEFAULT_MONTHLY),
    yearlyPrice: normalizeUsd(row.yearlyPrice, DEFAULT_YEARLY),
  };
}

export async function updateSubscriptionPricing(
  monthlyPrice: number,
  yearlyPrice: number
): Promise<{ success: boolean; error?: string }> {
  const session = await getAppSession();
  if (!session || session.role !== "admin") return { success: false, error: "unauthorized" };

  const monthly = Math.round(Number(monthlyPrice));
  const yearly = Math.round(Number(yearlyPrice));
  if (!Number.isFinite(monthly) || !Number.isFinite(yearly) || monthly < 0 || yearly < 0) {
    return { success: false, error: "invalid" };
  }

  await prisma.platformSettings.upsert({
    where: { id: "default" },
    update: { monthlyPrice: monthly, yearlyPrice: yearly },
    create: { id: "default", monthlyPrice: monthly, yearlyPrice: yearly },
  });

  revalidatePath("/[locale]/subscribe", "page");
  revalidatePath("/[locale]/doctor/settings", "page");
  revalidatePath("/[locale]/admin", "page");
  return { success: true };
}

export async function setDoctorSubscription(
  doctorId: string,
  expiresAt: Date,
  plan: "basic" | "full" = "full"
) {
  await prisma.doctorSubscription.upsert({
    where: { doctorId },
    update: { expiresAt, plan, notified: false },
    create: { doctorId, expiresAt, plan, notified: false },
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
    select: { nameAr: true, phone: true },
  });
  const adminId = await getAdminUserId();
  if (!doctor || !adminId) return { success: false, error: "unavailable" };

  const pricing = await getSubscriptionPricing();
  const labels: Record<PlanRequest, string> = {
    upgrade_monthly: `الترقية إلى الخطة الكاملة — شهري ($${pricing.monthlyPrice})`,
    upgrade_yearly: `الترقية إلى الخطة الكاملة — سنوي ($${pricing.yearlyPrice})`,
    renew_basic: "تجديد الخطة الأساسية ($10)",
    renew_full: `تجديد الخطة الكاملة ($${pricing.monthlyPrice}/شهر)`,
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
