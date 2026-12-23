import crypto from "crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import bcrypt from "bcryptjs";
import { isSystemRls, rememberRls, withSystemRls } from "@iraq-clinic/database";
import { prisma } from "./prisma";
import { needsChosenUsername } from "./usernamePolicy";
import { intakeBlocksAccess, platformHasLaunched } from "./doctorLaunch";
import { sessionSecret } from "./sessionSecret";

export { signSessionValue } from "./sessionSecret";

export interface Session {
  userId: string;
  username: string;
  name: string;
  role: string;
  isActive: boolean;
}

const SESSION_COOKIE = "clinic_session";
const DEFAULT_SESSION_SECONDS = 60 * 60 * 24 * 7;

type SignedSession = Session & { exp: number };

function signSession(payload: SignedSession): string {
  const secret = sessionSecret();
  if (!secret) throw new Error("SESSION_SECRET must be at least 32 characters in production");
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = crypto.createHmac("sha256", secret).update(body).digest("base64url");
  return `${body}.${sig}`;
}

function decodeLegacySession(token: string): Session | null {
  try {
    const decoded = Buffer.from(token, "base64").toString("utf-8");
    const session = JSON.parse(decoded) as Session;
    if (!session.userId || !session.role) return null;
    return {
      userId: session.userId,
      username: session.username,
      name: session.name,
      role: session.role,
      isActive: session.isActive ?? true,
    };
  } catch {
    return null;
  }
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function createSession(
  userId: string,
  username: string,
  name: string,
  role: string,
  isActive: boolean,
  maxAgeSeconds = DEFAULT_SESSION_SECONDS
): Promise<string> {
  return signSession({
    userId,
    username,
    name,
    role,
    isActive,
    exp: Date.now() + maxAgeSeconds * 1000,
  });
}

export async function getSession(): Promise<Session | null> {
  const cookieStore = await cookies();
  const sessionCookie = cookieStore.get(SESSION_COOKIE);
  if (!sessionCookie) {
    rememberRls("", "public");
    return null;
  }
  const session = decodeSessionToken(sessionCookie.value);
  if (!session) {
    rememberRls("", "public");
    return null;
  }
  rememberRls(session.userId, session.role);
  return session;
}

export async function clearSession(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE);
}

/** Non-admin accounts open the clinic immediately — email verification is optional. */
export async function accountIsOpen(session: Session): Promise<boolean> {
  if (session.role === "admin") return true;
  // The cookie is signed, so the username does not need another database read on every page.
  return !needsChosenUsername(session.username);
}

/** Session that may use the clinic. Pending email or username returns null. */
export async function getAppSession(): Promise<Session | null> {
  const session = await getSession();
  if (!session) return null;
  if (!(await accountIsOpen(session))) return null;
  return session;
}

/** Returns redirect path for a valid session, or null if cookie is stale/invalid. */
export async function getAuthenticatedRedirectPath(session: Session, locale: string): Promise<string | null> {
  if (session.role === "admin") return `/${locale}/admin`;

  if (session.role === "doctor") {
    const doctor = await prisma.doctor.findUnique({
      where: { userId: session.userId },
      select: { id: true, intakeStatus: true, user: { select: { username: true, emailVerified: true } } },
    });
    if (!doctor?.id || !doctor.user) return null;
    if (!doctor.user.emailVerified) return `/${locale}/verify-contact`;
    if (needsChosenUsername(doctor.user.username)) return `/${locale}/choose-username`;
    if (intakeBlocksAccess(doctor.intakeStatus)) return `/${locale}/early-access`;
    return `/${locale}/doctor`;
  }

  if (session.role === "secretary") {
    const user = await prisma.user.findUnique({
      where: { id: session.userId },
      select: { username: true, linkedDoctorId: true },
    });
    if (!user) return null;
    if (needsChosenUsername(user.username)) return `/${locale}/choose-username`;
    if (!user.linkedDoctorId) return null;
    return `/${locale}/secretary`;
  }

  if (session.role === "patient") {
    const [user, launched] = await Promise.all([
      prisma.user.findUnique({
        where: { id: session.userId },
        select: { username: true, role: true, previewAccess: true, emailVerified: true },
      }),
      platformHasLaunched(),
    ]);
    if (!launched && !(user?.role === "patient" && user.previewAccess === true)) {
      return `/${locale}/launch-wait`;
    }
    if (!user) return null;
    if (!user.emailVerified) return `/${locale}/verify-contact`;
    if (needsChosenUsername(user.username)) return `/${locale}/choose-username`;
    return `/${locale}/patient/account`;
  }

  return null;
}

export async function requireAuth(locale: string = "ar"): Promise<Session> {
  const session = await getSession();
  if (!session) redirect(`/${locale}/login`);
  if (session.role === "doctor") {
    const dest = await getAuthenticatedRedirectPath(session, locale);
    if (dest && dest !== `/${locale}/doctor`) redirect(dest);
  }
  // Doctor/Secretary suspended — allow login but block system access
  if (!session.isActive && session.role !== "admin") {
    redirect(`/${locale}/suspended`);
  }
  if (!(await accountIsOpen(session))) {
    const dest = await getAuthenticatedRedirectPath(session, locale);
    redirect(dest ?? `/${locale}/verify-contact`);
  }
  return session;
}

function isEmailLike(v: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
}

/**
 * Sign-in accepts either:
 * 1. Email address (case-insensitive), or
 * 2. Chosen username (case-insensitive, optional leading @) — allowed for admin
 *    and for any user (doctor, patient, secretary) who has confirmed their email.
 */
export async function findUserByLoginIdentifier(identifierRaw: string) {
  if (!isSystemRls()) return withSystemRls(() => findUserByLoginIdentifier(identifierRaw));
  const identifier = identifierRaw.trim();
  if (!identifier) return null;

  if (isEmailLike(identifier)) {
    const email = identifier.toLowerCase();
    const byEmail = await prisma.user.findUnique({ where: { email } });
    if (byEmail) return byEmail;
    const doctor = await prisma.doctor.findUnique({
      where: { email },
      include: { user: true },
    });
    if (doctor?.user) return doctor.user;
    return null;
  }

  const cleanedUsername = identifier.replace(/^@/, "");
  if (!cleanedUsername || needsChosenUsername(cleanedUsername)) return null;

  const byUsername = await prisma.user.findFirst({
    where: { username: { equals: cleanedUsername, mode: "insensitive" } },
  });
  return byUsername ?? null;
}

/**
 * Login with email OR (after email confirmation) chosen username + password.
 * Raw phone numbers are rejected.
 */
export async function login(
  identifier: string,
  password: string,
  maxAgeSeconds = DEFAULT_SESSION_SECONDS
): Promise<{
  success: boolean; error?: string; session?: string; role?: string; totpEnabled?: boolean;
}> {
  if (!isSystemRls()) return withSystemRls(() => login(identifier, password, maxAgeSeconds));
  const raw = identifier.trim();
  if (!raw) return { success: false, error: "invalid_credentials" };

  const usingEmail = isEmailLike(raw);
  if (!usingEmail) {
    const cleaned = raw.replace(/^@/, "");
    if (/^\d{7,}$/.test(cleaned) || cleaned.startsWith("pending_")) {
      return { success: false, error: "email_or_username_only" };
    }
  }

  const user = await findUserByLoginIdentifier(raw);
  if (!user) return { success: false, error: "invalid_credentials" };

  // Non-admin users may sign in with their username ONLY after confirming their email
  if (!usingEmail && user.role !== "admin" && !user.emailVerified) {
    return { success: false, error: "email_unverified_for_username" };
  }

  const valid = await verifyPassword(password, user.password);
  if (!valid) return { success: false, error: "invalid_credentials" };

  const sessionToken = await createSession(user.id, user.username, user.name, user.role, user.isActive, maxAgeSeconds);
  return { success: true, session: sessionToken, role: user.role, totpEnabled: user.totpEnabled };
}

export function SESSION_COOKIE_NAME(): string {
  return SESSION_COOKIE;
}

/** Set session cookie — works on localhost, LAN IP, and HTTPS tunnel. */
export async function setSessionCookie(token: string, maxAge = 60 * 60 * 24 * 7) {
  const { headers } = await import("next/headers");
  const h = await headers();
  const proto = h.get("x-forwarded-proto") ?? "";
  const host = h.get("host") ?? "";
  const cookieStore = await cookies();

  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge,
    secure: process.env.NODE_ENV === "production" || proto === "https" || host.includes("trycloudflare.com"),
  });
}

export function decodeSessionToken(token: string): Session | null {
  const secret = sessionSecret();
  const dot = token.lastIndexOf(".");
  if (!secret || dot <= 0) {
    if (process.env.NODE_ENV === "production") return null;
    return decodeLegacySession(token);
  }

  const body = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  const expected = crypto.createHmac("sha256", secret).update(body).digest("base64url");
  const actualBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expected);
  if (actualBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(actualBuf, expectedBuf)) {
    return null;
  }

  try {
    const session = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as SignedSession;
    if (!session.userId || !session.role) return null;
    if (!session.exp || session.exp < Date.now()) return null;
    return {
      userId: session.userId,
      username: session.username,
      name: session.name,
      role: session.role,
      isActive: session.isActive ?? true,
    };
  } catch {
    return null;
  }
}
