import crypto from "crypto";
import { signSessionValue } from "./sessionSecret";

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
const TICKET_MS = 5 * 60 * 1000;

export function createTotpSecret(): string {
  return base32Encode(crypto.randomBytes(20));
}

export function totpAuthUrl(secret: string, account: string): string {
  const label = encodeURIComponent(`Tabibee:${account}`);
  return `otpauth://totp/${label}?secret=${secret}&issuer=Tabibee&algorithm=SHA1&digits=6&period=30`;
}

export function verifyTotp(secret: string, code: string): boolean {
  const token = code.replace(/\s/g, "");
  if (!/^\d{6}$/.test(token)) return false;
  const key = base32Decode(secret);
  if (!key) return false;
  const counter = Math.floor(Date.now() / 30_000);
  for (let offset = -1; offset <= 1; offset += 1) {
    if (hotp(key, counter + offset) === token) return true;
  }
  return false;
}

export function signTotpTicket(userId: string): string {
  const exp = Date.now() + TICKET_MS;
  const body = `${userId}.${exp}`;
  const sig = signSessionValue(body);
  if (!sig) throw new Error("session_secret");
  return `${body}.${sig}`;
}

export function readTotpTicket(ticket: string): string | null {
  const parts = ticket.split(".");
  if (parts.length !== 3) return null;
  const [userId, expRaw, sig] = parts;
  if (!/^[A-Za-z0-9_-]{8,40}$/.test(userId) || !/^\d{13}$/.test(expRaw)) return null;
  const exp = Number(expRaw);
  if (exp < Date.now() || exp > Date.now() + TICKET_MS + 5_000) return null;
  const expected = signSessionValue(`${userId}.${expRaw}`);
  if (!expected || !sameText(expected, sig)) return null;
  return userId;
}

function hotp(key: Buffer, counter: number): string {
  const buf = Buffer.alloc(8);
  buf.writeBigUInt64BE(BigInt(counter));
  const hmac = crypto.createHmac("sha1", key).update(buf).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const bin = hmac.readUInt32BE(offset) & 0x7fffffff;
  return String(bin % 1_000_000).padStart(6, "0");
}

function base32Encode(bytes: Buffer): string {
  let bits = 0;
  let value = 0;
  let out = "";
  for (const byte of bytes) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      out += ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) out += ALPHABET[(value << (5 - bits)) & 31];
  return out;
}

function base32Decode(secret: string): Buffer | null {
  const clean = secret.toUpperCase().replace(/=+$/g, "").replace(/\s/g, "");
  if (!/^[A-Z2-7]+$/.test(clean)) return null;
  let bits = 0;
  let value = 0;
  const out: number[] = [];
  for (const char of clean) {
    const index = ALPHABET.indexOf(char);
    if (index < 0) return null;
    value = (value << 5) | index;
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  return Buffer.from(out);
}

function sameText(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  if (left.length === 0 || left.length !== right.length) return false;
  return crypto.timingSafeEqual(left, right);
}
