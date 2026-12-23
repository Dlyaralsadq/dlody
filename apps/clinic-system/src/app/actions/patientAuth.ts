"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { isSystemRls, withSystemRls } from "@iraq-clinic/database";
import { prisma } from "@/lib/prisma";
import { isStrongPassword } from "@/lib/passwordPolicy";
import { hashPassword, login, setSessionCookie, getAppSession, getAuthenticatedRedirectPath, decodeSessionToken } from "@/lib/auth";
import { makePendingUsername } from "@/lib/usernamePolicy";
import { calcAge } from "@/lib/requirePatient";
import { saveAvatarFile } from "@/lib/postMediaUpload";
import { normalizeAccountEmail } from "@/lib/realEmail";
import { deliverEmailCode } from "@/app/actions/contactVerification";
import { allowRateLimit, clearRateLimit, clientIp, loginKeys } from "@/lib/loginGuard";
import { platformHasLaunched } from "@/lib/doctorLaunch";

function normalizePhone(phone: string): string {
  return phone.replace(/\D/g, "");
}

export async function getPatientProfile(userId: string) {
  return prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      username: true,
      phone: true,
      email: true,
      gender: true,
      dateOfBirth: true,
      bloodType: true,
      avatarUrl: true,
      nationalId: true,
      emergencyContact: true,
      emergencyPhone: true,
    },
  });
}

export async function updatePatientProfile(
  userId: string,
  data: {
    name: string;
    gender: string;
    dateOfBirth: string;
    bloodType: string;
    nationalId?: string;
    emergencyContact?: string;
    emergencyPhone?: string;
  }
): Promise<{ success: boolean; error?: string }> {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user || user.role !== "patient") return { success: false, error: "not_found" };

  await prisma.user.update({
    where: { id: userId },
    data: {
      name: data.name.trim(),
      gender: data.gender || null,
      dateOfBirth: data.dateOfBirth ? new Date(data.dateOfBirth) : null,
      bloodType: data.bloodType || null,
      nationalId: data.nationalId?.trim() || null,
      emergencyContact: data.emergencyContact?.trim() || null,
      emergencyPhone: data.emergencyPhone?.trim() || null,
    },
  });

  revalidatePath("/[locale]/patient/account", "page");
  return { success: true };
}

export async function uploadPatientAvatar(
  formData: FormData
): Promise<{ success: boolean; url?: string; error?: string }> {
  const session = await getAppSession();
  if (!session || session.role !== "patient") return { success: false, error: "unauthorized" };

  const file = formData.get("file");
  if (!file || !(file instanceof File)) return { success: false, error: "no_file" };

  try {
    const result = await saveAvatarFile(session.userId, file);
    if ("error" in result) return { success: false, error: result.error };

    await prisma.user.update({
      where: { id: session.userId },
      data: { avatarUrl: result.url },
    });

    revalidatePath("/[locale]/patient/account", "page");
    return { success: true, url: result.url };
  } catch (err) {
    console.error("[uploadPatientAvatar]", err);
    return { success: false, error: "upload_failed" };
  }
}

export async function registerPatientAction(formData: FormData) {
  if (!isSystemRls()) return withSystemRls(() => registerPatientAction(formData));
  const name = (formData.get("name") as string)?.trim();
  const phone = normalizePhone((formData.get("phone") as string) ?? "");
  const emailRaw = ((formData.get("email") as string) ?? "").trim().toLowerCase();
  const password = formData.get("password") as string;
  const gender = (formData.get("gender") as string) || null;
  const dateOfBirth = (formData.get("dateOfBirth") as string) || null;
  const bloodType = (formData.get("bloodType") as string) || null;
  const locale = (formData.get("locale") as string) ?? "ar";

  const checkedEmail = await normalizeAccountEmail(emailRaw);
  if (checkedEmail.status === "error") return { success: false, error: checkedEmail.error };
  const email = checkedEmail.status === "ok" ? checkedEmail.email : null;
  if (!email) return { success: false, error: "email_required" };

  if (!isStrongPassword(password)) return { success: false, error: "weak_password" };
  if (!name || name.length > 80 || phone.length < 10 || phone.length > 15) {
    return { success: false, error: "invalid_data" };
  }

  const existing = await prisma.user.findFirst({
    where: { OR: [{ username: phone }, { phone }] },
  });
  if (existing) {
    return { success: false, error: "phone_taken" };
  }

  if (email) {
    const emailTaken = await prisma.user.findUnique({ where: { email } });
    if (emailTaken) return { success: false, error: "email_taken" };
  }

  const hashed = await hashPassword(password);
  const created = await prisma.user.create({
    data: {
      username: makePendingUsername(),
      phone,
      phoneVerified: false,
      email,
      emailVerified: false,
      password: hashed,
      name,
      role: "patient",
      isActive: true,
      gender,
      dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : null,
      bloodType,
    },
  });

  // Try to deliver email code silently — but don't block login if it fails
  try { await deliverEmailCode(created.id, locale); } catch { /* ignore */ }
  const result = await login(email, password, 60 * 60 * 24 * 30);
  if (result.success && result.session) {
    await setSessionCookie(result.session, 60 * 60 * 24 * 30);
    revalidatePath(`/${locale}/patient`);
    const launched = await platformHasLaunched();
    return { success: true, redirectTo: launched ? `/${locale}/verify-contact?sent=email` : `/${locale}/launch-wait` };
  }

  return { success: false, error: "register_failed" };
}

const LOGIN_WINDOW_MS = 15 * 60 * 1000;

export async function patientLoginAction(formData: FormData) {
  const identifier =
    ((formData.get("identifier") as string) ?? (formData.get("phone") as string) ?? "").trim();
  const password = formData.get("password") as string;
  const locale = (formData.get("locale") as string) ?? "ar";

  const keys = loginKeys(await clientIp(), identifier);
  const open =
    (await allowRateLimit(keys.ipKey, 20, LOGIN_WINDOW_MS, false)) &&
    (await allowRateLimit(keys.accountKey, 8, LOGIN_WINDOW_MS, false));
  if (!open) return { success: false as const, error: "rate_limited" };

  const result = await login(identifier, password, 60 * 60 * 24 * 30);
  if (!result.success || result.role !== "patient" || !result.session) {
    await allowRateLimit(keys.ipKey, 20, LOGIN_WINDOW_MS, true);
    await allowRateLimit(keys.accountKey, 8, LOGIN_WINDOW_MS, true);
    const errCode =
      result.success && result.role !== "patient"
        ? "staff_account"
        : result.error === "email_unverified_for_username"
          ? "email_unverified_for_username"
          : result.error === "email_or_username_only"
            ? "email_or_username_only"
            : result.error === "rate_limited"
              ? "rate_limited"
              : "invalid_credentials";
    return {
      success: false as const,
      error: errCode,
    };
  }

  await clearRateLimit(keys.accountKey);

  const session = decodeSessionToken(result.session);
  if (!session) return { success: false as const, error: "invalid_credentials" };

  await setSessionCookie(result.session, 60 * 60 * 24 * 30);
  revalidatePath(`/${locale}/patient`);
  const dest = await getAuthenticatedRedirectPath(session, locale);
  const redirectTo = dest?.includes("/launch-wait")
    ? dest
    : dest?.includes("/verify-contact") || dest?.includes("/choose-username")
      ? dest
      : `/${locale}/patient/updates`;
  return { success: true as const, redirectTo };
}

export async function getPatientAppointments(phone: string, userId?: string) {
  void phone;
  const session = await getAppSession();
  if (!session || session.role !== "patient") return [];
  if (userId && userId !== session.userId) return [];
  return withSystemRls(async () => {
    const account = await prisma.user.findUnique({
      where: { id: session.userId },
      select: { phone: true },
    });
    const normalized = normalizePhone(account?.phone ?? "");
    const core = normalized.length >= 10 ? normalized.slice(-10) : normalized;
    const orFilters: Array<Record<string, unknown>> = [{ patient: { linkedUserId: session.userId } }];
    if (core.length >= 9) {
      orFilters.push({ patientPhone: { endsWith: core } });
      orFilters.push({ patient: { phone: { endsWith: core } } });
    }
    return prisma.appointment.findMany({
      where: {
        OR: orFilters,
        status: { not: "deleted" },
      },
      include: {
        doctor: { include: { specialty: true } },
        patient: true,
      },
      orderBy: { date: "desc" },
      take: 50,
    });
  });
}

export async function cancelPatientAppointment(appointmentId: string, phone: string) {
  void phone;
  const session = await getAppSession();
  if (!session || session.role !== "patient") return { success: false, error: "not_found" };
  return withSystemRls(async () => {
    const account = await prisma.user.findUnique({
      where: { id: session.userId },
      select: { phone: true },
    });
    const normalized = normalizePhone(account?.phone ?? "");
    const core = normalized.length >= 10 ? normalized.slice(-10) : normalized;
    const orMatch: Array<Record<string, unknown>> = [{ patient: { linkedUserId: session.userId } }];
    if (core.length >= 9) {
      orMatch.push({ patientPhone: { endsWith: core } });
      orMatch.push({ patient: { phone: { endsWith: core } } });
    }
    const apt = await prisma.appointment.findFirst({
      where: {
        id: appointmentId,
        OR: orMatch,
        status: { notIn: ["cancelled", "completed", "deleted"] },
      },
    });
    if (!apt) return { success: false, error: "not_found" };

    await prisma.appointment.update({
      where: { id: appointmentId },
      data: { status: "cancelled" },
    });

    const { notifyWaitlistOnSlotFreed } = await import("@/app/actions/smartPatientSuite");
    await notifyWaitlistOnSlotFreed(apt.doctorId, apt.date);

    revalidatePath("/[locale]/patient/account", "page");
    return { success: true };
  });
}

export { calcAge };
