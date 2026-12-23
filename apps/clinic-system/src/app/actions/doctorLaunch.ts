"use server";

import crypto from "crypto";
import { cookies } from "next/headers";
import { revalidatePath, revalidateTag } from "next/cache";
import { isSystemRls, withSystemRls } from "@iraq-clinic/database";
import { prisma } from "@/lib/prisma";
import { isStrongPassword } from "@/lib/passwordPolicy";
import { hashPassword, getSession, createSession, setSessionCookie } from "@/lib/auth";
import { normalizeAccountEmail } from "@/lib/realEmail";
import { makePendingUsername } from "@/lib/usernamePolicy";
import { deleteDoctorCredentials, saveDoctorCredential } from "@/lib/doctorCredentials";
import { activateLaunchDoctor, appliedAfterLaunch, notifyDoctorLaunched, openVerifiedDoctor, platformHasLaunched, requestIdentityEmail } from "@/lib/doctorLaunch";

const INTAKE_COOKIE = "tb_doctor_intake";

async function requireAdmin() {
  const session = await getSession();
  if (!session || session.role !== "admin") return null;
  return session;
}

function intakeSecret(): string | null {
  const secret = process.env.SESSION_SECRET?.trim();
  if (secret && secret.length >= 32) return secret;
  if (process.env.NODE_ENV === "production") return null;
  return "clinicpro-dev-session-secret-do-not-use-in-production";
}

async function setIntakeCookie(doctorId: string) {
  const secret = intakeSecret();
  if (!secret) return false;
  const sig = crypto.createHmac("sha256", secret).update(doctorId).digest("base64url");
  const cookieStore = await cookies();
  cookieStore.set(INTAKE_COOKIE, `${doctorId}.${sig}`, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 2,
    secure: process.env.NODE_ENV === "production",
  });
  return true;
}

export async function readIntakeDoctorId(): Promise<string | null> {
  const secret = intakeSecret();
  if (!secret) return null;
  const cookieStore = await cookies();
  const raw = cookieStore.get(INTAKE_COOKIE)?.value ?? "";
  const dot = raw.lastIndexOf(".");
  if (dot <= 0) {
    // After launch a signed-in doctor uploads the ID and license from their own account.
    const session = await getSession();
    if (!session || session.role !== "doctor" || !(await platformHasLaunched())) return null;
    const own = await prisma.doctor.findUnique({ where: { userId: session.userId }, select: { id: true } });
    return own?.id ?? null;
  }
  const doctorId = raw.slice(0, dot);
  const sig = raw.slice(dot + 1);
  const expected = crypto.createHmac("sha256", secret).update(doctorId).digest("base64url");
  const actualBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expected);
  if (actualBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(actualBuf, expectedBuf)) return null;
  if (!/^[a-z0-9]{8,40}$/i.test(doctorId)) return null;
  return doctorId;
}

async function clearIntakeCookie() {
  const cookieStore = await cookies();
  cookieStore.delete(INTAKE_COOKIE);
}

export async function beginDoctorApplication(formData: FormData): Promise<{
  success: boolean;
  error?: string;
  redirectTo?: string;
}> {
  if (!isSystemRls()) return withSystemRls(() => beginDoctorApplication(formData));
  const nameAr = String(formData.get("nameAr") ?? "").trim();
  const name = String(formData.get("name") ?? "").trim() || nameAr;
  const password = String(formData.get("password") ?? "");
  const password2 = String(formData.get("password2") ?? "");
  const phone = String(formData.get("phone") ?? "").replace(/\D/g, "");
  const specialtyId = String(formData.get("specialtyId") ?? "");
  const address = String(formData.get("address") ?? "").trim();
  const lat = Number(formData.get("lat"));
  const lng = Number(formData.get("lng"));
  const feeRaw = String(formData.get("fee") ?? "").trim();
  const from = String(formData.get("from") ?? "");
  const to = String(formData.get("to") ?? "");

  if (nameAr.length < 3) return { success: false, error: "name_required" };
  if (!isStrongPassword(password)) return { success: false, error: "weak_password" };
  if (password !== password2) return { success: false, error: "password_mismatch" };
  if (phone.length < 7) return { success: false, error: "invalid_phone" };
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return { success: false, error: "map_required" };

  const checkedEmail = await normalizeAccountEmail(String(formData.get("email") ?? ""));
  if (checkedEmail.status === "error") return { success: false, error: checkedEmail.error };
  if (checkedEmail.status !== "ok") return { success: false, error: "email_required" };
  const email = checkedEmail.email;

  const specialty = await prisma.specialty.findUnique({ where: { id: specialtyId } });
  if (!specialty) return { success: false, error: "invalid_specialty" };

  const phoneTaken = await prisma.user.findFirst({ where: { OR: [{ phone }, { username: phone }] } });
  if (phoneTaken) return { success: false, error: "phone_taken" };
  const emailTaken = await prisma.user.findUnique({ where: { email } });
  if (emailTaken) return { success: false, error: "email_taken" };
  const doctorEmailTaken = await prisma.doctor.findUnique({ where: { email } });
  if (doctorEmailTaken) return { success: false, error: "email_taken" };

  const hashedPwd = await hashPassword(password);
  let created: { doctorId: string };
  try {
    created = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          username: makePendingUsername(),
          password: hashedPwd,
          name: nameAr,
          role: "doctor",
          isActive: true,
          phone,
          phoneVerified: false,
          email,
          emailVerified: false,
        },
      });
      const doctor = await tx.doctor.create({
        data: {
          name,
          nameAr,
          phone,
          email,
          specialtyId,
          clinicAddress: address || null,
          clinicLat: lat,
          clinicLng: lng,
          consultationFee: feeRaw && Number.isFinite(Number(feeRaw)) ? Number(feeRaw) : null,
          workingHoursStart: from || null,
          workingHoursEnd: to || null,
          isActive: false,
          intakeStatus: "awaiting_identity",
          userId: user.id,
        },
      });
      return { doctorId: doctor.id };
    });
  } catch {
    console.error("[doctor-launch] application create failed");
    return { success: false, error: "save_failed" };
  }
  const { backfillRegistrationNumbers } = await import("@/lib/doctorRegistration");
  await backfillRegistrationNumbers();

  const cookieSet = await setIntakeCookie(created.doctorId);
  if (!cookieSet) return { success: false, error: "save_failed" };

  const locale = String(formData.get("locale") ?? "ar") === "en" ? "en" : "ar";
  const user = await prisma.doctor.findUnique({
    where: { id: created.doctorId },
    select: { userId: true, nameAr: true, user: { select: { username: true, isActive: true } } },
  });
  if (!user?.userId || !user.user) return { success: false, error: "save_failed" };

  const { deliverEmailCode } = await import("@/app/actions/contactVerification");
  try { await deliverEmailCode(user.userId, locale); } catch { /* the verify page can resend */ }

  const token = await createSession(user.userId, user.user.username, user.nameAr, "doctor", user.user.isActive);
  await setSessionCookie(token);
  revalidatePath("/[locale]/admin/applications", "page");
  return { success: true, redirectTo: `/${locale}/verify-contact?sent=email` };
}

export async function submitDoctorIdentity(formData: FormData): Promise<{
  success: boolean;
  error?: string;
  launched?: boolean;
  email?: string;
}> {
  if (!isSystemRls()) return withSystemRls(() => submitDoctorIdentity(formData));
  const doctorId = await readIntakeDoctorId();
  if (!doctorId) return { success: false, error: "missing_application" };
  if (!(await platformHasLaunched())) return { success: false, error: "not_launched" };
  const session = await getSession();
  if (!session || session.role !== "doctor") return { success: false, error: "email_unverified" };
  const account = await prisma.user.findUnique({
    where: { id: session.userId },
    select: { emailVerified: true },
  });
  if (!account?.emailVerified) return { success: false, error: "email_unverified" };

  const nationalIdFront = formData.get("nationalIdFront");
  const nationalIdBack = formData.get("nationalIdBack");
  const licenseFront = formData.get("licenseFront");
  const licenseBack = formData.get("licenseBack");
  if (!(nationalIdFront instanceof File) || nationalIdFront.size <= 0) return { success: false, error: "national_id_front_required" };
  if (!(nationalIdBack instanceof File) || nationalIdBack.size <= 0) return { success: false, error: "national_id_back_required" };
  if (!(licenseFront instanceof File) || licenseFront.size <= 0) return { success: false, error: "license_front_required" };
  if (!(licenseBack instanceof File) || licenseBack.size <= 0) return { success: false, error: "license_back_required" };

  const doctor = await prisma.doctor.findUnique({
    where: { id: doctorId },
    select: { intakeStatus: true, email: true },
  });
  if (!doctor || doctor.intakeStatus !== "awaiting_identity") return { success: false, error: "missing_application" };

  try {
    await saveDoctorCredential(doctorId, "national-id-front", nationalIdFront);
    await saveDoctorCredential(doctorId, "national-id-back", nationalIdBack);
    await saveDoctorCredential(doctorId, "license-front", licenseFront);
    await saveDoctorCredential(doctorId, "license-back", licenseBack);
  } catch (err) {
    await deleteDoctorCredentials(doctorId);
    const code = err instanceof Error && (err.message === "file_type" || err.message === "file_size") ? err.message : "file_failed";
    return { success: false, error: code };
  }

  await prisma.doctor.update({
    where: { id: doctorId },
    data: { intakeStatus: "pending_review" },
  });
  await clearIntakeCookie();
  revalidatePath("/[locale]/admin/applications", "page");
  return { success: true, launched: await platformHasLaunched(), email: doctor.email ?? "" };
}

export async function reviewDoctorApplication(
  doctorId: string,
  decision: "approved" | "rejected"
): Promise<{ success: boolean; error?: string; mailed?: boolean }> {
  if (!(await requireAdmin())) return { success: false, error: "unauthorized" };
  const doctor = await prisma.doctor.findUnique({
    where: { id: doctorId },
    select: { intakeStatus: true },
  });
  if (!doctor || doctor.intakeStatus === "live" || (doctor.intakeStatus === "awaiting_identity" && decision === "approved")) {
    return { success: false, error: doctor?.intakeStatus === "awaiting_identity" ? "identity_missing" : "not_found" };
  }
  if (!doctor || (doctor.intakeStatus !== "pending_review" && doctor.intakeStatus !== "approved" && doctor.intakeStatus !== "rejected" && doctor.intakeStatus !== "awaiting_identity")) {
    return { success: false, error: "not_found" };
  }

  if (decision === "rejected") {
    await prisma.doctor.update({
      where: { id: doctorId },
      data: { intakeStatus: "rejected", isActive: false },
    });
    revalidatePath("/[locale]/admin/applications", "page");
    return { success: true };
  }

  const launched = await platformHasLaunched();
  if (!launched) {
    await prisma.doctor.update({
      where: { id: doctorId },
      data: { intakeStatus: "approved", isActive: true },
    });
    revalidateTag("doctors-list", "default");
    revalidatePath("/[locale]/admin/applications", "page");
    revalidatePath("/[locale]/admin/map", "page");
    return { success: true, mailed: false };
  }

  await prisma.doctor.update({
    where: { id: doctorId },
    data: { intakeStatus: "approved" },
  });
  // Applied after launch: no free days. Identity proven, so only the plan page opens.
  const result = (await appliedAfterLaunch(doctorId))
    ? await openVerifiedDoctor(doctorId)
    : await activateLaunchDoctor(doctorId, new Date());
  revalidatePath("/[locale]/admin/applications", "page");
  return { success: true, mailed: result === "mailed", error: result === "mail_failed" ? "mail_failed" : undefined };
}

export async function launchDoctorCohort(): Promise<{
  success: boolean;
  error?: string;
  opened: number;
  mailed: number;
  mailFailed: number;
}> {
  if (!(await requireAdmin())) return { success: false, error: "unauthorized", opened: 0, mailed: 0, mailFailed: 0 };

  const existing = await prisma.platformSettings.findUnique({
    where: { id: "default" },
    select: { doctorLaunchAt: true },
  });
  const now = existing?.doctorLaunchAt ?? new Date();
  if (!existing?.doctorLaunchAt) {
    await prisma.platformSettings.upsert({
      where: { id: "default" },
      update: { doctorLaunchAt: now },
      create: { id: "default", doctorLaunchAt: now },
    });
  }

  // Pre-registered doctors now have to prove identity: tell them to upload the ID and license.
  const waiting = await prisma.doctor.findMany({ where: { intakeStatus: "awaiting_identity" }, select: { id: true } });
  for (const doctor of waiting) {
    try { await requestIdentityEmail(doctor.id); } catch { /* mail failure must not stop the launch */ }
  }

  const ready = await prisma.doctor.findMany({
    where: { intakeStatus: "approved" },
    select: { id: true },
  });

  let mailed = 0;
  let mailFailed = 0;
  for (const doctor of ready) {
    const result = await activateLaunchDoctor(doctor.id, now);
    if (result === "mailed") mailed += 1;
    if (result === "mail_failed") mailFailed += 1;
  }

  revalidateTag("doctors-list", "default");
  revalidatePath("/[locale]/admin/applications", "page");
  revalidatePath("/[locale]", "page");
  return { success: true, opened: ready.length, mailed, mailFailed };
}

export async function resendLaunchEmail(doctorId: string): Promise<{ success: boolean; error?: string }> {
  if (!(await requireAdmin())) return { success: false, error: "unauthorized" };
  const doctor = await prisma.doctor.findUnique({
    where: { id: doctorId },
    select: { intakeStatus: true, launchNotifiedAt: true },
  });
  if (!doctor || doctor.intakeStatus !== "live") return { success: false, error: "not_found" };
  if (doctor.launchNotifiedAt) return { success: true };
  const sent = await notifyDoctorLaunched(doctorId);
  return sent ? { success: true } : { success: false, error: "mail_failed" };
}
