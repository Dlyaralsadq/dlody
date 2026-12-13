import type { NextRequest } from "next/server";
import { verifyPassword } from "@/lib/auth";
import { patientMayEnter } from "@/lib/doctorLaunch";
import { createMobileToken, ok, unauthorized, badRequest } from "@/lib/mobileAuth";
import { allowRateLimit, clearRateLimit, clientIp, loginKeys } from "@/lib/loginGuard";
import { isSystemRls, withSystemRls } from "@iraq-clinic/database";
import { prisma } from "@/lib/prisma";
import { verifyTotp } from "@/lib/totp";

const LOGIN_WINDOW_MS = 15 * 60 * 1000;

function isEmailLike(s: string) {
  return s.includes("@");
}

/** Mobile-specific resolver: allows email OR (email-verified) username for any role */
async function findUserForMobile(identifier: string) {
  const id = identifier.trim();
  if (!id) return null;

  if (isEmailLike(id)) {
    const email = id.toLowerCase();
    const byEmail = await prisma.user.findUnique({ where: { email } });
    if (byEmail) return { user: byEmail, usingEmail: true };
    const doctor = await prisma.doctor.findFirst({
      where: { email },
      select: { user: true },
    });
    return doctor?.user ? { user: doctor.user, usingEmail: true } : null;
  }

  const cleaned = id.replace(/^@/, "");
  if (!cleaned || /^\d{7,}$/.test(cleaned) || cleaned.startsWith("pending_")) return null;
  const user = await prisma.user.findFirst({
    where: { username: { equals: cleaned, mode: "insensitive" } },
  });
  return user ? { user, usingEmail: false } : null;
}

export async function POST(req: NextRequest) {
  if (!isSystemRls()) return withSystemRls(() => POST(req));
  try {
    const body = await req.json().catch(() => null);
    const identifier = typeof body?.identifier === "string" ? body.identifier : "";
    const password = typeof body?.password === "string" ? body.password : "";
    const code = typeof body?.code === "string" ? body.code : "";
    if (!identifier || !password || identifier.length > 120 || password.length > 200) {
      return badRequest("identifier and password required");
    }

    const keys = loginKeys(await clientIp(), identifier);
    const open =
      (await allowRateLimit(keys.ipKey, 20, LOGIN_WINDOW_MS, false)) &&
      (await allowRateLimit(keys.accountKey, 8, LOGIN_WINDOW_MS, false));
    if (!open) return Response.json({ error: "rate_limited" }, { status: 429 });

    const found = await findUserForMobile(identifier);
    if (!found) {
      await allowRateLimit(keys.ipKey, 20, LOGIN_WINDOW_MS, true);
      await allowRateLimit(keys.accountKey, 8, LOGIN_WINDOW_MS, true);
      return unauthorized("invalid_credentials");
    }
    const { user, usingEmail } = found;

    if (!usingEmail && user.role !== "admin" && !user.emailVerified) {
      await allowRateLimit(keys.ipKey, 20, LOGIN_WINDOW_MS, true);
      await allowRateLimit(keys.accountKey, 8, LOGIN_WINDOW_MS, true);
      return unauthorized("email_unverified_for_username");
    }

    const valid = await verifyPassword(password, user.password);
    if (valid && user.totpEnabled && (!user.totpSecret || !verifyTotp(user.totpSecret, code))) {
      await allowRateLimit(keys.ipKey, 20, LOGIN_WINDOW_MS, true);
      await allowRateLimit(keys.accountKey, 8, LOGIN_WINDOW_MS, true);
      return unauthorized(code ? "totp_invalid" : "totp_required");
    }
    if (!valid) {
      await allowRateLimit(keys.ipKey, 20, LOGIN_WINDOW_MS, true);
      await allowRateLimit(keys.accountKey, 8, LOGIN_WINDOW_MS, true);
      return unauthorized("invalid_credentials");
    }

    await clearRateLimit(keys.accountKey);

    if (!user.isActive && user.role !== "admin") {
      return unauthorized("suspended");
    }

    if (user.role === "patient" && !(await patientMayEnter(user.id))) {
      return unauthorized("launch_pending");
    }

    // For doctors, also fetch the linked doctor id
    let linkedDoctorId: string | null = null;
    if (user.role === "doctor") {
      const doctor = await prisma.doctor.findFirst({
        where: { userId: user.id },
        select: { id: true },
      });
      linkedDoctorId = doctor?.id ?? null;
    } else if (user.role === "secretary") {
      const anyUser = user as Record<string, unknown>;
      linkedDoctorId = (typeof anyUser["linkedDoctorId"] === "string" ? anyUser["linkedDoctorId"] : null);
    }

    const token = createMobileToken({
      userId:   user.id,
      username: user.username,
      name:     user.name,
      role:     user.role,
      isActive: user.isActive,
    });

    return ok({
      token,
      user: {
        id:             user.id,
        username:       user.username,
        name:           user.name,
        role:           user.role,
        isActive:       user.isActive,
        email:          user.email,
        phone:          user.phone,
        avatarUrl:      user.avatarUrl,
        linkedDoctorId,
      },
    });
  } catch (err) {
    console.error("[mobile/auth/login]", err);
    return Response.json({ error: "server_error" }, { status: 500 });
  }
}
