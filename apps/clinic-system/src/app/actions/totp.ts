"use server";

import { withSystemRls } from "@iraq-clinic/database";
import QRCode from "qrcode";
import { getAppSession, verifyPassword } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createTotpSecret, totpAuthUrl, verifyTotp } from "@/lib/totp";

async function ownAccount() {
  const session = await getAppSession();
  if (!session || (session.role !== "admin" && session.role !== "doctor")) return null;
  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: { id: true, username: true, role: true, password: true, totpSecret: true, totpEnabled: true },
  });
  if (!user || user.role !== session.role) return null;
  return user;
}

export async function getTotpStatus(): Promise<{ enabled: boolean }> {
  const user = await ownAccount();
  return { enabled: Boolean(user?.totpEnabled) };
}

export async function beginTotp(currentPassword: string): Promise<
  { success: true; secret: string; qrDataUrl: string } | { success: false; error: string }
> {
  const user = await ownAccount();
  if (!user) return { success: false, error: "unauthorized" };
  if (!currentPassword || !(await verifyPassword(currentPassword, user.password))) {
    return { success: false, error: "bad_password" };
  }
  const secret = createTotpSecret();
  await prisma.user.update({
    where: { id: user.id },
    data: { totpSecret: secret, totpEnabled: false },
  });
  const qrDataUrl = await QRCode.toDataURL(totpAuthUrl(secret, user.username), { margin: 1, width: 220 });
  return { success: true, secret, qrDataUrl };
}

export async function confirmTotp(code: string): Promise<{ success: boolean; error?: string }> {
  const user = await ownAccount();
  if (!user?.totpSecret) return { success: false, error: "not_started" };
  if (!verifyTotp(user.totpSecret, code)) return { success: false, error: "bad_code" };
  await prisma.user.update({ where: { id: user.id }, data: { totpEnabled: true } });
  return { success: true };
}

export async function disableTotp(currentPassword: string, code: string): Promise<{ success: boolean; error?: string }> {
  const user = await ownAccount();
  if (!user) return { success: false, error: "unauthorized" };
  if (!currentPassword || !(await verifyPassword(currentPassword, user.password))) {
    return { success: false, error: "bad_password" };
  }
  if (!user.totpEnabled || !user.totpSecret || !verifyTotp(user.totpSecret, code)) {
    return { success: false, error: "bad_code" };
  }
  await withSystemRls(() =>
    prisma.user.update({
      where: { id: user.id },
      data: { totpSecret: null, totpEnabled: false },
    })
  );
  return { success: true };
}
