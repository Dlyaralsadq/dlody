"use server";

import {
  login,
  setSessionCookie,
  clearSession,
  createSession,
  decodeSessionToken,
  getAuthenticatedRedirectPath,
} from "@/lib/auth";
import { allowRateLimit, clearRateLimit, clientIp, loginKeys } from "@/lib/loginGuard";
import { prisma } from "@/lib/prisma";
import { readTotpTicket, signTotpTicket, verifyTotp } from "@/lib/totp";
import { withSystemRls } from "@iraq-clinic/database";

const LOGIN_WINDOW_MS = 15 * 60 * 1000;

export async function loginAction(formData: FormData) {
  const username = (formData.get("username") as string) ?? "";
  const password = (formData.get("password") as string) ?? "";
  const locale = ((formData.get("locale") as string) || "ar").trim();
  const ticket = String(formData.get("ticket") ?? "");
  const code = String(formData.get("code") ?? "");

  if (username.length > 120 || password.length > 200) {
    return { success: false as const, error: "invalid_credentials" };
  }

  if (ticket) {
    const userId = readTotpTicket(ticket);
    const keys = loginKeys(await clientIp(), userId ?? "totp");
    const open =
      (await allowRateLimit(keys.ipKey, 20, LOGIN_WINDOW_MS, false)) &&
      (await allowRateLimit(keys.accountKey, 8, LOGIN_WINDOW_MS, false));
    if (!open) return { success: false as const, error: "rate_limited" };
    const user = userId
      ? await withSystemRls(() =>
          prisma.user.findUnique({
            where: { id: userId },
            select: { id: true, username: true, name: true, role: true, isActive: true, totpSecret: true, totpEnabled: true },
          })
        )
      : null;
    if (!user?.totpEnabled || !user.totpSecret || !verifyTotp(user.totpSecret, code)) {
      await allowRateLimit(keys.ipKey, 20, LOGIN_WINDOW_MS, true);
      await allowRateLimit(keys.accountKey, 8, LOGIN_WINDOW_MS, true);
      return { success: false as const, error: "totp_invalid" };
    }
    if (!user.isActive && user.role !== "admin") {
      return { success: false as const, error: "suspended" };
    }
    const session = await createSession(user.id, user.username, user.name, user.role, user.isActive);
    const decoded = decodeSessionToken(session);
    if (!decoded) return { success: false as const, error: "invalid_credentials" };
    const dest = await withSystemRls(() => getAuthenticatedRedirectPath(decoded, locale));
    if (!dest) return { success: false as const, error: "account_incomplete" };
    await setSessionCookie(session);
    return { success: true as const, redirectTo: dest };
  }

  const keys = loginKeys(await clientIp(), username);
  const open =
    (await allowRateLimit(keys.ipKey, 20, LOGIN_WINDOW_MS, false)) &&
    (await allowRateLimit(keys.accountKey, 8, LOGIN_WINDOW_MS, false));
  if (!open) return { success: false as const, error: "rate_limited" };

  const result = await login(username, password);

  if (!result.success || !result.session) {
    await allowRateLimit(keys.ipKey, 20, LOGIN_WINDOW_MS, true);
    await allowRateLimit(keys.accountKey, 8, LOGIN_WINDOW_MS, true);
    return { success: false as const, error: result.error ?? "invalid_credentials" };
  }

  await clearRateLimit(keys.accountKey);

  const session = decodeSessionToken(result.session);
  if (!session) {
    return { success: false as const, error: "invalid_credentials" };
  }

  if (!session.isActive && session.role !== "admin") {
    return { success: false as const, error: "suspended" };
  }

  const dest = await withSystemRls(() => getAuthenticatedRedirectPath(session, locale));
  if (!dest) {
    await clearSession();
    return { success: false as const, error: "account_incomplete" };
  }

  const secondStep = await withSystemRls(() =>
    prisma.user.findUnique({ where: { id: session.userId }, select: { totpEnabled: true } })
  );
  if (secondStep?.totpEnabled) {
    return { success: false as const, error: "totp_required", ticket: signTotpTicket(session.userId) };
  }

  await setSessionCookie(result.session);
  return { success: true as const, redirectTo: dest };
}

export async function logoutAction() {
  await clearSession();
}
