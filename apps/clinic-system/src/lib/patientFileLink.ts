import crypto from "crypto";
import { signSessionValue } from "./sessionSecret";

/** Private patient files stay reachable only for a few minutes after the screen asks for them. */
export const PATIENT_FILE_LINK_TTL_MS = 5 * 60 * 1000;

export type PatientFileLink = { view: string; download: string };

function payload(docId: string, userId: string, exp: number, download: boolean): string {
  return `${docId}.${userId}.${exp}.${download ? "1" : "0"}`;
}

function sameText(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  if (left.length === 0 || left.length !== right.length) return false;
  return crypto.timingSafeEqual(left, right);
}

export function patientFileUrl(docId: string, userId: string, download: boolean): string | null {
  const exp = Date.now() + PATIENT_FILE_LINK_TTL_MS;
  const sig = signSessionValue(payload(docId, userId, exp, download));
  if (!sig) return null;
  const params = new URLSearchParams({ exp: String(exp), sig });
  if (download) params.set("download", "1");
  return `/api/patient-files/${encodeURIComponent(docId)}?${params.toString()}`;
}

export function patientFileLinksFor(docId: string, userId: string): PatientFileLink | null {
  const view = patientFileUrl(docId, userId, false);
  const download = patientFileUrl(docId, userId, true);
  if (!view || !download) return null;
  return { view, download };
}

export function patientFileLinkIsValid(
  docId: string,
  userId: string,
  expRaw: string | null,
  sig: string | null,
  download: boolean
): boolean {
  if (!expRaw || !sig || !/^\d{10,16}$/.test(expRaw)) return false;
  const exp = Number(expRaw);
  const now = Date.now();
  if (exp < now - 5_000) return false;
  if (exp > now + PATIENT_FILE_LINK_TTL_MS + 15_000) return false;
  const expected = signSessionValue(payload(docId, userId, exp, download));
  if (!expected) return false;
  return sameText(expected, sig);
}
