import { isSystemRls, withSystemRls } from "@iraq-clinic/database";
import { sniffFile } from "@/lib/fileSignature";
import { prisma } from "@/lib/prisma";

const ALLOWED = new Set(["image/jpeg", "image/png", "image/webp", "application/pdf"]);
const MAX_BYTES = 8 * 1024 * 1024;

export type CredentialKind =
  | "national-id-front"
  | "national-id-back"
  | "license-front"
  | "license-back"
  | "syndicate-front"
  | "syndicate-back"
  | "national-id"
  | "license";

const KINDS = new Set<CredentialKind>([
  "national-id-front",
  "national-id-back",
  "license-front",
  "license-back",
  "syndicate-front",
  "syndicate-back",
  "national-id",
  "license",
]);

export function credentialKey(doctorId: string, kind: CredentialKind): string {
  return `credentials/${doctorId}/${kind}`;
}

export function isCredentialKind(value: string): value is CredentialKind {
  return KINDS.has(value as CredentialKind);
}

/** Stored in the database under a key the public media route cannot address. */
export async function saveDoctorCredential(doctorId: string, kind: CredentialKind, file: File): Promise<void> {
  if (!isSystemRls()) return withSystemRls(() => saveDoctorCredential(doctorId, kind, file));
  if (!ALLOWED.has(file.type)) throw new Error("file_type");
  if (file.size <= 0 || file.size > MAX_BYTES) throw new Error("file_size");
  const bytes = Buffer.from(await file.arrayBuffer());
  const sniffed = sniffFile(bytes);
  if (!sniffed || !ALLOWED.has(sniffed.mime)) throw new Error("file_type");
  const key = credentialKey(doctorId, kind);
  const payload = Uint8Array.from(bytes);
  await prisma.storedObject.upsert({
    where: { key },
    create: { key, mimeType: sniffed.mime, bytes: payload },
    update: { mimeType: sniffed.mime, bytes: payload },
  });
}

export async function readDoctorCredential(
  doctorId: string,
  kind: CredentialKind
): Promise<{ mimeType: string; bytes: Buffer } | null> {
  const row = await prisma.storedObject.findUnique({ where: { key: credentialKey(doctorId, kind) } });
  if (!row) return null;
  if (!row.key.startsWith("credentials/")) return null;
  return { mimeType: row.mimeType, bytes: Buffer.from(row.bytes) };
}

export async function listDoctorCredentialKinds(doctorId: string): Promise<CredentialKind[]> {
  const prefix = `credentials/${doctorId}/`;
  const rows = await prisma.storedObject.findMany({
    where: { key: { startsWith: prefix } },
    select: { key: true },
  });
  return rows
    .map((row) => row.key.slice(prefix.length))
    .filter(isCredentialKind);
}

export async function deleteDoctorCredentials(doctorId: string): Promise<void> {
  await prisma.storedObject.deleteMany({
    where: {
      key: {
        in: [
          credentialKey(doctorId, "national-id-front"),
          credentialKey(doctorId, "national-id-back"),
          credentialKey(doctorId, "license-front"),
          credentialKey(doctorId, "license-back"),
          credentialKey(doctorId, "syndicate-front"),
          credentialKey(doctorId, "syndicate-back"),
          credentialKey(doctorId, "national-id"),
          credentialKey(doctorId, "license"),
        ],
      },
    },
  });
}
