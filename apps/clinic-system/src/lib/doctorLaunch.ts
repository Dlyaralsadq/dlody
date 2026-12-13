import { cache } from "react";
import { revalidatePath, revalidateTag } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getAppBaseUrl } from "@/lib/wayl";
import { sendTransactionalEmail } from "@/lib/notify";

export const LAUNCH_FREE_DAYS = 90;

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
    <p style="margin:0 0 12px;line-height:1.7">انطلقت المنصة. موقع عيادتك ظاهر للمرضى لمدة ${LAUNCH_FREE_DAYS} يوماً ضمن الخطة الأساسية، بلا رسوم.</p>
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

/** Opens an approved doctor: map listing, 90-day basic plan, then the launch email. */
export async function activateLaunchDoctor(doctorId: string, from: Date): Promise<"mailed" | "mail_failed" | "skipped"> {
  const doctor = await prisma.doctor.findUnique({
    where: { id: doctorId },
    select: { id: true, intakeStatus: true, userId: true },
  });
  if (!doctor || doctor.intakeStatus === "rejected" || doctor.intakeStatus === "pending_review") {
    return "skipped";
  }
  const expires = new Date(from.getTime() + LAUNCH_FREE_DAYS * 24 * 60 * 60 * 1000);
  await prisma.doctor.update({
    where: { id: doctorId },
    data: { isActive: true, intakeStatus: "live" },
  });
  if (doctor.userId) {
    await prisma.user.update({ where: { id: doctor.userId }, data: { isActive: true } });
  }
  await prisma.doctorSubscription.upsert({
    where: { doctorId },
    update: { expiresAt: expires, plan: "basic", notified: false },
    create: { doctorId, expiresAt: expires, plan: "basic", notified: false },
  });
  revalidateTag("subscriptions", "default");
  revalidateTag("doctors-list", "default");
  revalidatePath("/[locale]/admin", "layout");
  const mailed = await notifyDoctorLaunched(doctorId);
  return mailed ? "mailed" : "mail_failed";
}
