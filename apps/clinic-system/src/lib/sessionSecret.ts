import crypto from "crypto";

/** Dev-only fallback so local login keeps working before SESSION_SECRET is set. */
const DEV_SESSION_SECRET = "clinicpro-dev-session-secret-do-not-use-in-production";

export function sessionSecret(): string | null {
  const secret = process.env.SESSION_SECRET?.trim();
  if (secret && secret.length >= 32) return secret;
  if (process.env.NODE_ENV === "production") return null;
  return DEV_SESSION_SECRET;
}

/** HMAC for short-lived values that must use the same secret as the session cookie. */
export function signSessionValue(value: string): string | null {
  const secret = sessionSecret();
  if (!secret) return null;
  return crypto.createHmac("sha256", secret).update(value).digest("base64url");
}
