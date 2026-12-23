"use server";

import crypto from "crypto";
import { revalidatePath } from "next/cache";
import { isSystemRls, withSystemRls } from "@iraq-clinic/database";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import {
  sendVerificationCode,
  isEmailConfigured,
  isWhatsappConfigured,
} from "@/lib/notify";
import { checkRealEmail } from "@/lib/realEmail";
import { allowRateLimit, clientIp, rateKey } from "@/lib/loginGuard";

const CODE_TTL_MINUTES = 10;
const MAX_ATTEMPTS = 5;
const MAX_REQUESTS_PER_HOUR = 8;

function normalizeDigits(v: string): string {
  return v.replace(/\D/g, "");
}

function hashCode(code: string): string {
  return crypto.createHash("sha256").update(code).digest("hex");
}

function maskEmail(email: string): string {
  const [name, domain] = email.split("@");
  if (!domain) return "***";
  return `${name.slice(0, 1)}***@${domain}`;
}

export type ContactVerifyPurpose = "email" | "phone";

/** Create a 6-digit code and send it to the user's saved inbox. */
export async function deliverEmailCode(
  userId: string,
  locale: string = "ar"
): Promise<{
  success: boolean;
  error?: string;
  channel?: "email";
  destinationHint?: string;
  devCode?: string;
  devReason?: string;
}> {
  if (!isSystemRls()) return withSystemRls(() => deliverEmailCode(userId, locale));
  const ar = locale === "ar";
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, name: true, email: true },
  });
  const email = user?.email?.trim().toLowerCase() ?? "";
  if (!user || !email) return { success: false, error: "email_required" };

  const recentCount = await prisma.contactVerificationToken.count({
    where: {
      userId,
      purpose: "email",
      createdAt: { gte: new Date(Date.now() - 60 * 60 * 1000) },
    },
  });
  if (recentCount >= MAX_REQUESTS_PER_HOUR) return { success: false, error: "rate_limited" };
  const ipAllowed = await allowRateLimit(rateKey("emailcode", await clientIp()), 15, 60 * 60 * 1000, true);
  if (!ipAllowed) return { success: false, error: "rate_limited" };

  const code = crypto.randomInt(100000, 1000000).toString();
  const { delivered, channel } = await sendVerificationCode({
    purpose: "email",
    email,
    code,
    name: user.name,
    ar,
  });

  await prisma.contactVerificationToken.create({
    data: {
      userId,
      purpose: "email",
      codeHash: hashCode(code),
      destination: email,
      channel: channel ?? "email",
      expiresAt: new Date(Date.now() + CODE_TTL_MINUTES * 60 * 1000),
    },
  });

  const destinationHint = maskEmail(email);
  if (!delivered) {
    if (process.env.NODE_ENV === "production" || isEmailConfigured()) {
      return { success: false, error: "delivery_failed", destinationHint };
    }
    return {
      success: true,
      channel: "email",
      destinationHint,
      devCode: code,
      devReason: ar
        ? "لم يتم إعداد البريد بعد — استخدم هذا الرمز لتأكيد البريد على هذا الجهاز"
        : "Email is not configured yet — use this code on this machine",
    };
  }
  return { success: true, channel: "email", destinationHint };
}

export async function getContactVerificationStatus(userId?: string): Promise<{
  email: string | null;
  phone: string | null;
  username: string | null;
  emailVerified: boolean;
  phoneVerified: boolean;
} | null> {
  const session = await getSession();
  const id = userId ?? session?.userId;
  if (!id) return null;

  const user = await prisma.user.findUnique({
    where: { id },
    select: {
      email: true,
      phone: true,
      username: true,
      emailVerified: true,
      phoneVerified: true,
      doctor: { select: { email: true, phone: true } },
    },
  });
  if (!user) return null;

  const email = user.email ?? user.doctor?.email ?? null;
  const phone = user.phone ?? user.doctor?.phone ?? (user.username.match(/^\d{7,}$/) ? user.username : null);
  const cleanUsername =
    user.username && !user.username.startsWith("pending_") && !/^\d{7,}$/.test(user.username)
      ? user.username
      : null;

  return {
    email,
    phone,
    username: cleanUsername,
    emailVerified: user.emailVerified,
    phoneVerified: user.phoneVerified,
  };
}

/**
 * Request an OTP to verify email (sent to that inbox)
 * or phone (sent by WhatsApp to that number).
 */
export async function requestContactVerification(
  purpose: ContactVerifyPurpose,
  locale: string = "ar",
  /** Optional override when setting a new email/phone before verifying. */
  newValue?: string
): Promise<{
  success: boolean;
  error?: string;
  channel?: "email" | "sms" | "whatsapp";
  destinationHint?: string;
  devCode?: string;
  devReason?: string;
}> {
  if (!isSystemRls()) return withSystemRls(() => requestContactVerification(purpose, locale, newValue));
  const ar = locale === "ar";
  const session = await getSession();
  if (!session) return { success: false, error: "unauthorized" };

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    include: { doctor: { select: { email: true, phone: true, id: true } } },
  });
  if (!user) return { success: false, error: "unauthorized" };

  const recentCount = await prisma.contactVerificationToken.count({
    where: {
      userId: user.id,
      purpose,
      createdAt: { gte: new Date(Date.now() - 60 * 60 * 1000) },
    },
  });
  if (recentCount >= MAX_REQUESTS_PER_HOUR) {
    return { success: false, error: "rate_limited" };
  }

  let phone = user.phone ?? user.doctor?.phone ?? (user.username.match(/^\d{7,}$/) ? user.username : null);
  phone = phone ? normalizeDigits(phone) : null;

  if (purpose === "email") {
    const emailRaw = (newValue ?? user.email ?? user.doctor?.email ?? "").trim().toLowerCase();
    const checked = await checkRealEmail(emailRaw);
    if (checked.status !== "ok") {
      return {
        success: false,
        error: checked.status === "error" && checked.error !== "invalid_email" ? checked.error : "email_required",
      };
    }

    const email = checked.email;
    const taken = await prisma.user.findFirst({
      where: { email, NOT: { id: user.id } },
    });
    if (taken) return { success: false, error: "email_taken" };

    await prisma.user.update({
      where: { id: user.id },
      data: { email, emailVerified: false },
    });
    if (user.doctor) {
      await prisma.doctor.update({
        where: { id: user.doctor.id },
        data: { email },
      });
    }

    return deliverEmailCode(user.id, locale);
  }

  // purpose === "phone"
  const phoneRaw = normalizeDigits(newValue ?? phone ?? "");
  if (phoneRaw.length < 7) return { success: false, error: "phone_required" };

  const takenPhone = await prisma.user.findFirst({
    where: {
      OR: [{ phone: phoneRaw }, { username: phoneRaw }],
      NOT: { id: user.id },
    },
  });
  if (takenPhone) return { success: false, error: "phone_taken" };

  await prisma.user.update({
    where: { id: user.id },
    data: {
      phone: phoneRaw,
      phoneVerified: false,
    },
  });
  if (user.doctor) {
    await prisma.doctor.update({
      where: { id: user.doctor.id },
      data: { phone: phoneRaw },
    });
  }

  const code = crypto.randomInt(100000, 1000000).toString();
  const { delivered, channel } = await sendVerificationCode({
    purpose: "phone",
    phone: phoneRaw,
    code,
    name: user.name,
    ar,
  });

  await prisma.contactVerificationToken.create({
    data: {
      userId: user.id,
      purpose: "phone",
      codeHash: hashCode(code),
      destination: phoneRaw,
      channel: channel ?? "whatsapp",
      expiresAt: new Date(Date.now() + CODE_TTL_MINUTES * 60 * 1000),
    },
  });

  const hint = phoneRaw.length >= 4 ? `***${phoneRaw.slice(-4)}` : phoneRaw;
  if (!delivered) {
    if (process.env.NODE_ENV === "production" || isWhatsappConfigured()) {
      return { success: false, error: "delivery_failed" };
    }
    return {
      success: true,
      channel: "whatsapp",
      destinationHint: hint,
      devCode: code,
      devReason: ar
        ? "لم يتم إعداد واتساب بعد — استخدم هذا الرمز لتأكيد الرقم على هذا الجهاز"
        : "WhatsApp is not configured yet — use this code on this machine",
    };
  }
  return { success: true, channel: channel ?? "whatsapp", destinationHint: hint };
}

export async function confirmContactVerification(
  purpose: ContactVerifyPurpose,
  code: string,
  locale: string = "ar"
): Promise<{ success: boolean; error?: string; redirectTo?: string }> {
  if (!isSystemRls()) return withSystemRls(() => confirmContactVerification(purpose, code, locale));
  const session = await getSession();
  if (!session) return { success: false, error: "unauthorized" };

  const trimmed = code.replace(/\s/g, "");
  if (!/^\d{6}$/.test(trimmed)) return { success: false, error: "invalid_code" };

  const token = await prisma.contactVerificationToken.findFirst({
    where: {
      userId: session.userId,
      purpose,
      used: false,
      expiresAt: { gt: new Date() },
    },
    orderBy: { createdAt: "desc" },
  });
  if (!token) return { success: false, error: "invalid_code" };

  if (token.attempts >= MAX_ATTEMPTS) {
    return { success: false, error: "too_many_attempts" };
  }

  const ok = token.codeHash === hashCode(trimmed);
  if (!ok) {
    await prisma.contactVerificationToken.update({
      where: { id: token.id },
      data: { attempts: { increment: 1 } },
    });
    return { success: false, error: "invalid_code" };
  }

  await prisma.$transaction(async (tx) => {
    await tx.contactVerificationToken.update({
      where: { id: token.id },
      data: { used: true },
    });
    await tx.user.update({
      where: { id: session.userId },
      data:
        purpose === "email"
          ? { emailVerified: true, email: token.destination }
          : { phoneVerified: true, phone: token.destination },
    });
  });

  revalidatePath(`/${locale}`);
  revalidatePath(`/${locale}/verify-contact`);
  revalidatePath(`/${locale}/choose-username`);
  let dest = purpose === "email" ? `/${locale}/choose-username` : undefined;
  try {
    const { getAuthenticatedRedirectPath } = await import("@/lib/auth");
    dest = (await getAuthenticatedRedirectPath(session, locale)) ?? dest;
  } catch {
    // Email is already confirmed; the username page is the next step.
  }
  return { success: true, redirectTo: dest };
}
