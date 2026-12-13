import { mkdir, writeFile } from "fs/promises";
import path from "path";
import crypto from "crypto";
import { sniffFile } from "@/lib/fileSignature";
import { readStoredObjectOrDisk, saveStoredObject } from "@/lib/storedObjects";

export const MAX_PATIENT_FILE_BYTES = 25 * 1024 * 1024; // 25 MB

const ALLOWED_MIME: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/pjpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/heic": "heic",
  "image/heif": "heif",
  "image/avif": "avif",
  "image/bmp": "bmp",
  "image/x-ms-bmp": "bmp",
  "image/tiff": "tiff",
  "application/pdf": "pdf",
  "application/x-pdf": "pdf",
};

const EXT_TO_MIME: Record<string, { mime: string; ext: string }> = {
  jpg: { mime: "image/jpeg", ext: "jpg" },
  jpeg: { mime: "image/jpeg", ext: "jpg" },
  png: { mime: "image/png", ext: "png" },
  webp: { mime: "image/webp", ext: "webp" },
  gif: { mime: "image/gif", ext: "gif" },
  heic: { mime: "image/heic", ext: "heic" },
  heif: { mime: "image/heif", ext: "heif" },
  avif: { mime: "image/avif", ext: "avif" },
  bmp: { mime: "image/bmp", ext: "bmp" },
  tif: { mime: "image/tiff", ext: "tiff" },
  tiff: { mime: "image/tiff", ext: "tiff" },
  pdf: { mime: "application/pdf", ext: "pdf" },
};

function resolveMimeAndExt(file: File): { mime: string; ext: string } | null {
  const rawType = (file.type || "").trim().toLowerCase();
  if (rawType && rawType !== "application/octet-stream" && ALLOWED_MIME[rawType]) {
    const normalizedMime =
      rawType === "image/jpg" || rawType === "image/pjpeg"
        ? "image/jpeg"
        : rawType === "application/x-pdf"
          ? "application/pdf"
          : rawType === "image/x-ms-bmp"
            ? "image/bmp"
            : rawType;
    return { mime: normalizedMime, ext: ALLOWED_MIME[rawType] };
  }

  const fileExt = file.name.split(".").pop()?.trim().toLowerCase() ?? "";
  if (fileExt && EXT_TO_MIME[fileExt]) {
    return EXT_TO_MIME[fileExt];
  }

  return null;
}

export function getPatientFilesDir(): string {
  const candidates = [
    path.join(process.cwd(), "data", "patient-files"),
    path.join(process.cwd(), "apps", "clinic-system", "data", "patient-files"),
  ];
  return candidates[0];
}

export async function savePatientFile(file: File): Promise<
  { storageKey: string; mimeType: string; sizeBytes: number; fileName: string } | { error: string }
> {
  if (!file || file.size === 0) return { error: "no_file" };
  if (file.size > MAX_PATIENT_FILE_BYTES) return { error: "file_too_large" };

  const resolved = resolveMimeAndExt(file);
  if (!resolved) return { error: "invalid_type" };

  const buffer = Buffer.from(await file.arrayBuffer());
  const sniffed = sniffFile(buffer);
  const expectedMime = resolved.mime === "image/heif" ? "image/heic" : resolved.mime;
  if (!sniffed || sniffed.mime !== expectedMime) return { error: "invalid_type" };
  const storageKey = `${crypto.randomBytes(16).toString("hex")}.${sniffed.ext}`;
  await saveStoredObject(`patient-files/${storageKey}`, sniffed.mime, buffer);
  try {
    const dir = getPatientFilesDir();
    await mkdir(dir, { recursive: true });
    await writeFile(path.join(dir, storageKey), buffer);
  } catch {
    // The database copy is the one that survives a deploy.
  }

  const fileName = path.basename(file.name).slice(0, 180) || `file.${sniffed.ext}`;
  return { storageKey, mimeType: sniffed.mime, sizeBytes: file.size, fileName };
}

export async function readPatientFile(storageKey: string): Promise<Buffer | null> {
  if (!/^[a-f0-9]{32}\.(jpg|jpeg|png|webp|gif|heic|heif|avif|bmp|tif|tiff|pdf)$/.test(storageKey)) {
    return null;
  }
  const file = await readStoredObjectOrDisk(
    `patient-files/${storageKey}`,
    path.join(getPatientFilesDir(), storageKey)
  );
  return file?.bytes ?? null;
}
