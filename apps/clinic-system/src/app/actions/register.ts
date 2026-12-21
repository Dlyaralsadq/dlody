"use server";

import { isSystemRls, withSystemRls } from "@iraq-clinic/database";
import { prisma } from "@/lib/prisma";
import { isStrongPassword } from "@/lib/passwordPolicy";
import { hashPassword, login, setSessionCookie, getSession, getAuthenticatedRedirectPath, createSession } from "@/lib/auth";
import { normalizeAccountEmail } from "@/lib/realEmail";
import { deliverEmailCode } from "@/app/actions/contactVerification";
import { isValidChosenUsername, makePendingUsername, needsChosenUsername } from "@/lib/usernamePolicy";

function generatePatientNumber(): string {
  return `DR-${Date.now().toString().slice(-6)}`;
}

export async function registerDoctor(data: {
  nameAr: string;
  name: string;
  password: string;
  phone: string;
  email?: string;
  specialtyId: string;
  clinicAddress?: string;
  clinicLat?: number;
  clinicLng?: number;
  consultationFee?: number;
  workingHoursStart?: string;
  workingHoursEnd?: string;
  locale?: string;
}): Promise<{ success: boolean; error?: string; redirectTo?: string }> {
  // Closed: every doctor must apply through beginDoctorApplication so the identity and
  // license check comes first. This old path opened the clinic with no verification.
  if (process.env.ALLOW_UNVERIFIED_DOCTOR_SIGNUP !== "1") {
    return { success: false, error: "identity_required" };
  }
  if (!isSystemRls()) return withSystemRls(() => registerDoctor(data));
  const checkedEmail = await normalizeAccountEmail(data.email);
  if (checkedEmail.status === "error") return { success: false, error: checkedEmail.error };
  const email = checkedEmail.status === "ok" ? checkedEmail.email : null;
  if (!email) return { success: false, error: "email_required" };

  const phone = data.phone.replace(/\D/g, "");
  if (phone.length < 7) return { success: false, error: "invalid_phone" };

  const phoneTaken = await prisma.user.findFirst({
    where: { OR: [{ phone }, { username: phone }] },
  });
  if (phoneTaken) return { success: false, error: "phone_taken" };

  if (email) {
    const emailTaken = await prisma.user.findUnique({ where: { email } });
    if (emailTaken) return { success: false, error: "email_taken" };
    const doctorEmailTaken = await prisma.doctor.findUnique({ where: { email } });
    if (doctorEmailTaken) return { success: false, error: "email_taken" };
  }

  // Check specialty exists
  const specialty = await prisma.specialty.findUnique({
    where: { id: data.specialtyId },
  });
  if (!specialty) return { success: false, error: "invalid_specialty" };

  if (!isStrongPassword(data.password)) {
    return { success: false, error: "weak_password" };
  }
  if ((data.nameAr || "").trim().length > 80 || (data.name || "").trim().length > 80) {
    return { success: false, error: "invalid_data" };
  }
  const hashedPwd = await hashPassword(data.password);

  // Create user + doctor in transaction
  const created = await prisma.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        username: makePendingUsername(),
        password: hashedPwd,
        name: data.nameAr || data.name,
        role: "doctor",
        isActive: true,
        phone,
        phoneVerified: false,
        email,
        emailVerified: false,
      },
    });

    await tx.doctor.create({
      data: {
        name: data.name || data.nameAr,
        nameAr: data.nameAr,
        phone,
        email,
        specialtyId: data.specialtyId,
        clinicAddress: data.clinicAddress,
        clinicLat: data.clinicLat,
        clinicLng: data.clinicLng,
        consultationFee: data.consultationFee,
        workingHoursStart: data.workingHoursStart,
        workingHoursEnd: data.workingHoursEnd,
        isActive: true,
        userId: user.id,
      },
    });
    return user;
  });
  const { backfillRegistrationNumbers } = await import("@/lib/doctorRegistration");
  await backfillRegistrationNumbers();

  const locale = data.locale || "ar";
  // Try to deliver email code silently — but don't block login if it fails
  try { await deliverEmailCode(created.id, locale); } catch { /* ignore */ }
  const session = await login(email, data.password);
  if (session.success && session.session) {
    await setSessionCookie(session.session);
    return { success: true, redirectTo: `/${locale}/subscribe` };
  }

  return { success: false, error: "register_failed" };
}

/** Chosen after the inbox confirms the code. Enables sign-in by username OR email. */
export async function claimUsername(
  usernameRaw: string,
  locale: string = "ar"
): Promise<{ success: boolean; error?: string; redirectTo?: string }> {
  const session = await getSession();
  if (!session) return { success: false, error: "unauthorized" };

  const user = await prisma.user.findUnique({ where: { id: session.userId } });
  if (!user) return { success: false, error: "unauthorized" };
  if (user.role === "admin") return { success: false, error: "unauthorized" };
  if (!user.emailVerified) return { success: false, error: "email_unverified" };
  if (!needsChosenUsername(user.username)) return { success: false, error: "username_set" };

  const username = usernameRaw.trim().replace(/^@/, "");
  if (!isValidChosenUsername(username)) return { success: false, error: "invalid_username" };

  const taken = await withSystemRls(() =>
    prisma.user.findFirst({
      where: { username: { equals: username, mode: "insensitive" }, NOT: { id: user.id } },
      select: { id: true },
    })
  );
  if (taken) return { success: false, error: "username_taken" };

  await prisma.user.update({ where: { id: user.id }, data: { username } });
  const token = await createSession(user.id, username, user.name, user.role, user.isActive);
  await setSessionCookie(token);
  const redirectTo = await getAuthenticatedRedirectPath(
    { userId: user.id, username, name: user.name, role: user.role, isActive: user.isActive },
    locale
  );
  return { success: true, redirectTo: redirectTo ?? `/${locale}` };
}

/** Allows any email-verified doctor, patient, or secretary to set or update their login username. */
export async function updateAccountUsername(
  usernameRaw: string,
  locale: string = "ar"
): Promise<{ success: boolean; username?: string; error?: string }> {
  const session = await getSession();
  if (!session) return { success: false, error: "unauthorized" };

  const user = await prisma.user.findUnique({ where: { id: session.userId } });
  if (!user || user.role === "admin") return { success: false, error: "unauthorized" };
  if (!user.emailVerified) return { success: false, error: "email_unverified" };

  const username = usernameRaw.trim().replace(/^@/, "");
  if (!isValidChosenUsername(username)) return { success: false, error: "invalid_username" };

  const taken = await withSystemRls(() =>
    prisma.user.findFirst({
      where: { username: { equals: username, mode: "insensitive" }, NOT: { id: user.id } },
      select: { id: true },
    })
  );
  if (taken) return { success: false, error: "username_taken" };

  await prisma.user.update({ where: { id: user.id }, data: { username } });
  const maxAge = user.role === "patient" ? 60 * 60 * 24 * 30 : 60 * 60 * 24 * 7;
  const token = await createSession(user.id, username, user.name, user.role, user.isActive, maxAge);
  await setSessionCookie(token, maxAge);
  return { success: true, username };
}
