import { cache } from "react";
import { revalidatePath, revalidateTag } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getAppBaseUrl } from "@/lib/wayl";
import { sendTransactionalEmail } from "@/lib/notify";
import { BASIC_PLAN_FREE, basicFreeUntil, currentPlan, FIRST_FULL_MONTH_DAYS as PLAN_FIRST_FULL_MONTH_DAYS, fullEndsAt } from "@/lib/planPhase";

export const LAUNCH_FREE_DAYS = 90;
export const FIRST_FULL_MONTH_DAYS = 30;

const CLOSED = new Set(["awaiting_identity", "pending_review", "approved", "rejected"]);

export function intakeBlocksAccess(status: string | null | undefined): boolean {
  return !!status && CLOSED.has(status);
}

export const doctorIntakeForUser = cache(async (userId: string): Promise<string | null> => {
  const doctor = await prisma.doctor.findUnique({
    where: { userId },
    select: { intakeStatus: true },
  });
  return doctor?.intakeStatus ?? null;
});

export const platformHasLaunched = cache(async (): Promise<boolean> => {
  const row = await prisma.platformSettings.findUnique({
    where: { id: "default" },
    select: { doctorLaunchAt: true },
  });
  return !!row?.doctorLaunchAt;
});

/** Public launch, or the single patient account opened for pre-launch editing. */
export async function patientMayEnter(userId: string): Promise<boolean> {
  if (await platformHasLaunched()) return true;
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { role: true, previewAccess: true },
  });
  return user?.role === "patient" && user.previewAccess === true;
}

function launchHtml(name: string, loginUrl: string): string {
  return `<div dir="rtl" style="font-family:Segoe UI,Tahoma,sans-serif;background:#f4f7fb;padding:32px 16px;color:#0f172a">
  <div style="max-width:520px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:16px;padding:32px">
    <p style="margin:0 0 8px;font-size:13px;letter-spacing:.08em;color:#0284c7">طبيبي</p>
    <h1 style="margin:0 0 12px;font-size:22px">عيادتك ظهرت على الخريطة</h1>
    <p style="margin:0 0 12px;line-height:1.7">د. ${escapeHtml(name)}،</p>
    <p style="margin:0 0 12px;line-height:1.7">عيادتك ظاهرة للمرضى. لك 30 يوماً مجاناً لإدارة العيادة كاملة. بعد انتهائها ينتهي الاشتراك ويُطلب التجديد والدفع.</p>
    <p style="margin:0 0 20px;line-height:1.7">ادخل بالبريد وكلمة المرور اللذين اخترتهما عند التسجيل.</p>
    <a href="${loginUrl}" style="display:inline-block;background:#0284c7;color:#ffffff;text-decoration:none;border-radius:10px;padding:12px 18px;font-weight:700">دخول العيادة</a>
    <p style="margin:24px 0 0;font-size:12px;color:#64748b">tabibee.com</p>
  </div>
</div>`;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export async function notifyDoctorLaunched(doctorId: string): Promise<boolean> {
  const doctor = await prisma.doctor.findUnique({
    where: { id: doctorId },
    select: { nameAr: true, email: true, launchNotifiedAt: true },
  });
  if (!doctor?.email || doctor.launchNotifiedAt) return !!doctor?.launchNotifiedAt;
  const loginUrl = `${getAppBaseUrl()}/ar/login`;
  const sent = await sendTransactionalEmail(
    doctor.email,
    "عيادتك على خريطة طبيبي",
    launchHtml(doctor.nameAr, loginUrl)
  );
  if (!sent) return false;
  await prisma.doctor.update({
    where: { id: doctorId },
    data: { launchNotifiedAt: new Date() },
  });
  return true;
}

function verifiedHtml(name: string, subscribeUrl: string): string {
  return `<div dir="rtl" style="font-family:Segoe UI,Tahoma,sans-serif;background:#f4f7fb;padding:32px 16px;color:#0f172a">
  <div style="max-width:520px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:16px;padding:32px">
    <p style="margin:0 0 8px;font-size:13px;letter-spacing:.08em;color:#0284c7">طبيبي</p>
    <h1 style="margin:0 0 12px;font-size:22px">تم التحقق من هويتك</h1>
    <p style="margin:0 0 12px;line-height:1.7">د. ${escapeHtml(name)}،</p>
    <p style="margin:0 0 20px;line-height:1.7">قبلنا هويتك وهوية النقابة. لك 30 يوماً مجاناً لإدارة العيادة كاملة. بعد انتهائها ينتهي الاشتراك ويُطلب التجديد والدفع.</p>
    <a href="${subscribeUrl}" style="display:inline-block;background:#0284c7;color:#ffffff;text-decoration:none;border-radius:10px;padding:12px 18px;font-weight:700">دخول العيادة</a>
    <p style="margin:24px 0 0;font-size:12px;color:#64748b">tabibee.com</p>
  </div>
</div>`;
}

/** Launch day: asks a pre-registered doctor to upload the ID and license. */
export async function requestIdentityEmail(doctorId: string): Promise<boolean> {
  const doctor = await prisma.doctor.findUnique({
    where: { id: doctorId },
    select: { nameAr: true, email: true },
  });
  if (!doctor?.email) return false;
  const url = `${getAppBaseUrl()}/ar/early-access`;
  const html = `<div dir="rtl" style="font-family:Segoe UI,Tahoma,sans-serif;background:#f4f7fb;padding:32px 16px;color:#0f172a">
  <div style="max-width:520px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:16px;padding:32px">
    <p style="margin:0 0 8px;font-size:13px;letter-spacing:.08em;color:#0284c7">طبيبي</p>
    <h1 style="margin:0 0 12px;font-size:22px">أكمل التحقق من هويتك</h1>
    <p style="margin:0 0 12px;line-height:1.7">د. ${escapeHtml(doctor.nameAr)}،</p>
    <p style="margin:0 0 20px;line-height:1.7">سجّل الدخول وارفع صورة الهوية الموحدة وهوية النقابة. بعد قبولها تظهر عيادتك للمرضى.</p>
    <a href="${url}" style="display:inline-block;background:#0284c7;color:#ffffff;text-decoration:none;border-radius:10px;padding:12px 18px;font-weight:700">رفع الهوية وهوية النقابة</a>
  </div>
</div>`;
  return sendTransactionalEmail(doctor.email, "ارفع هويتك وهوية النقابة في طبيبي", html);
}

/** True when this doctor applied after the platform opened (no pre-launch free days). */
export async function appliedAfterLaunch(doctorId: string): Promise<boolean> {
  const [doctor, settings] = await Promise.all([
    prisma.doctor.findUnique({ where: { id: doctorId }, select: { createdAt: true } }),
    prisma.platformSettings.findUnique({ where: { id: "default" }, select: { doctorLaunchAt: true } }),
  ]);
  if (!doctor || !settings?.doctorLaunchAt) return false;
  return doctor.createdAt.getTime() > settings.doctorLaunchAt.getTime();
}

function remainingFullEnd(plan: string, expiresAt: Date, now: Date): number | null {
  if (expiresAt.getTime() <= now.getTime()) return null;
  if (currentPlan(plan, expiresAt, now) !== "full") return null;
  return fullEndsAt(plan, expiresAt) ?? expiresAt.getTime();
}

/** Keep map/posts open with no end date, without cutting remaining full-clinic days. */
export async function keepFreeBasic(doctorId: string, now: Date = new Date()): Promise<void> {
  if (!BASIC_PLAN_FREE) return;
  const until = basicFreeUntil();
  const existing = await prisma.doctorSubscription.findUnique({
    where: { doctorId },
    select: { plan: true, expiresAt: true },
  });
  const fullEnd = existing ? remainingFullEnd(existing.plan, existing.expiresAt, now) : null;
  const plan = fullEnd ? `fx:${fullEnd}` : "basic";
  await prisma.doctorSubscription.upsert({
    where: { doctorId },
    update: { expiresAt: until, plan, notified: false },
    create: { doctorId, expiresAt: until, plan: "basic", notified: false },
  });
  revalidateTag("subscriptions", "default");
}

/** First 30 days of the full clinic. After that the subscription ends until the doctor renews. */
export async function grantWelcomePlan(doctorId: string, from: Date): Promise<void> {
  const welcomeEnd = from.getTime() + PLAN_FIRST_FULL_MONTH_DAYS * 24 * 60 * 60 * 1000;
  const existing = await prisma.doctorSubscription.findUnique({
    where: { doctorId },
    select: { plan: true, expiresAt: true },
  });
  const keptFull = existing ? remainingFullEnd(existing.plan, existing.expiresAt, from) : null;
  const fullEnd = Math.max(welcomeEnd, keptFull ?? 0);
  const expiresAt = new Date(fullEnd);
  await prisma.doctorSubscription.upsert({
    where: { doctorId },
    update: { expiresAt, plan: "full", notified: false },
    create: { doctorId, expiresAt, plan: "full", notified: false },
  });
  revalidateTag("subscriptions", "default");
}

/** Live doctors keep free basic; a missing or expired row also gets the first free full month. */
export async function ensureLiveDoctorPlans(now: Date = new Date()): Promise<number> {
  if (!BASIC_PLAN_FREE) return 0;
  const doctors = await prisma.doctor.findMany({
    where: { isActive: true, OR: [{ intakeStatus: null }, { intakeStatus: "live" }] },
    select: { id: true },
  });
  const subs = await prisma.doctorSubscription.findMany({
    where: { doctorId: { in: doctors.map((doctor) => doctor.id) } },
    select: { doctorId: true, expiresAt: true },
  });
  const expiry = new Map(subs.map((sub) => [sub.doctorId, sub.expiresAt]));
  let updated = 0;
  for (const doctor of doctors) {
    const expiresAt = expiry.get(doctor.id);
    if (!expiresAt || expiresAt.getTime() <= now.getTime()) {
      await grantWelcomePlan(doctor.id, now);
    } else {
      await keepFreeBasic(doctor.id, now);
    }
    updated += 1;
  }
  return updated;
}

/**
 * A doctor who passed the identity check.
 * The clinic opens with 30 free days of full management. After that the doctor renews and pays.
 */
export async function openVerifiedDoctor(doctorId: string): Promise<"mailed" | "mail_failed" | "skipped"> {
  const doctor = await prisma.doctor.findUnique({
    where: { id: doctorId },
    select: { id: true, nameAr: true, email: true, intakeStatus: true, userId: true },
  });
  if (!doctor || doctor.intakeStatus === "rejected" || doctor.intakeStatus === "pending_review" || doctor.intakeStatus === "awaiting_identity") {
    return "skipped";
  }
  await prisma.doctor.update({ where: { id: doctorId }, data: { isActive: true, intakeStatus: "live" } });
  if (doctor.userId) {
    await prisma.user.update({ where: { id: doctor.userId }, data: { isActive: true } });
  }
  await grantWelcomePlan(doctorId, new Date());
  revalidateTag("doctors-list", "default");
  revalidatePath("/[locale]/admin", "layout");
  if (!doctor.email) return "mail_failed";
  const sent = await sendTransactionalEmail(
    doctor.email,
    "تم التحقق من هويتك في طبيبي",
    verifiedHtml(doctor.nameAr, `${getAppBaseUrl()}/ar/doctor`)
  );
  if (!sent) return "mail_failed";
  await prisma.doctor.update({ where: { id: doctorId }, data: { launchNotifiedAt: new Date() } });
  return "mailed";
}

/** Opens an approved doctor: map listing, 90-day basic plan, then the launch email. */
export async function activateLaunchDoctor(doctorId: string, from: Date): Promise<"mailed" | "mail_failed" | "skipped"> {
  const doctor = await prisma.doctor.findUnique({
    where: { id: doctorId },
    select: { id: true, intakeStatus: true, userId: true },
  });
  if (!doctor || doctor.intakeStatus === "rejected" || doctor.intakeStatus === "pending_review") {
    return "skipped";
  }
  await prisma.doctor.update({
    where: { id: doctorId },
    data: { isActive: true, intakeStatus: "live" },
  });
  if (doctor.userId) {
    await prisma.user.update({ where: { id: doctor.userId }, data: { isActive: true } });
  }
  await grantWelcomePlan(doctorId, from);
  revalidateTag("subscriptions", "default");
  revalidateTag("doctors-list", "default");
  revalidatePath("/[locale]/admin", "layout");
  const mailed = await notifyDoctorLaunched(doctorId);
  return mailed ? "mailed" : "mail_failed";
}
