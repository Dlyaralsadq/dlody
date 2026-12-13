import { writeFile, mkdir } from "fs/promises";
import path from "path";
import { getPostsUploadDir, getStoriesUploadDir, getAvatarsUploadDir } from "@/lib/appPaths";
import { sniffFile, type SniffedFile } from "@/lib/fileSignature";
import { saveStoredObject } from "@/lib/storedObjects";

async function persistUpload(dir: string, filename: string, mimeType: string, buffer: Buffer, folder: "posts" | "stories" | "avatars") {
  await saveStoredObject(`uploads/${folder}/${filename}`, mimeType, buffer);
  try {
    await mkdir(dir, { recursive: true });
    await writeFile(path.join(dir, filename), buffer);
  } catch {
    // The database copy is the one that survives a deploy.
  }
}

const MAX_IMAGE = 5 * 1024 * 1024;
const MAX_VIDEO = 25 * 1024 * 1024;
const MAX_AVATAR = 3 * 1024 * 1024;

const IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);
const VIDEO_TYPES = new Set(["video/mp4", "video/webm", "video/quicktime"]);

const EXT_MIME: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
  mp4: "video/mp4",
  webm: "video/webm",
  mov: "video/quicktime",
};

function sniffedKind(buffer: Buffer, kind: "image" | "video"): SniffedFile | null {
  const sniffed = sniffFile(buffer);
  if (!sniffed) return null;
  if (kind === "image" && sniffed.mime.startsWith("image/") && sniffed.mime !== "image/heic" && sniffed.mime !== "image/avif" && sniffed.mime !== "image/bmp" && sniffed.mime !== "image/tiff") {
    return sniffed;
  }
  if (kind === "video" && sniffed.mime.startsWith("video/")) return sniffed;
  return null;
}

function inferMimeType(file: File): string | null {
  if (file.type && file.type !== "application/octet-stream") return file.type;
  const ext = file.name.split(".").pop()?.toLowerCase();
  return ext ? EXT_MIME[ext] ?? null : null;
}

export async function savePostMediaFile(
  userId: string,
  file: File
): Promise<{ url: string; mediaType: "image" | "video" } | { error: string }> {
  if (!file || file.size === 0) return { error: "no_file" };

  const mime = inferMimeType(file);
  const isImage = mime ? IMAGE_TYPES.has(mime) : /\.(jpe?g|png|webp|gif)$/i.test(file.name);
  const isVideo = mime ? VIDEO_TYPES.has(mime) : /\.(mp4|webm|mov)$/i.test(file.name);

  if (!isImage && !isVideo) return { error: "invalid_type" };

  const maxSize = isImage ? MAX_IMAGE : MAX_VIDEO;
  if (file.size > maxSize) return { error: "file_too_large" };

  const buffer = Buffer.from(await file.arrayBuffer());
  const sniffed = sniffedKind(buffer, isImage ? "image" : "video");
  if (!sniffed) return { error: "invalid_type" };
  const filename = `${userId}-${Date.now()}.${sniffed.ext}`;
  await persistUpload(getPostsUploadDir(), filename, sniffed.mime, buffer, "posts");

  return {
    url: `/uploads/posts/${filename}`,
    mediaType: isImage ? "image" : "video",
  };
}

export async function saveStoryMediaFile(
  userId: string,
  file: File
): Promise<{ url: string; mediaType: "image" | "video" } | { error: string }> {
  if (!file || file.size === 0) return { error: "no_file" };

  const mime = inferMimeType(file);
  const isImage = mime ? IMAGE_TYPES.has(mime) : /\.(jpe?g|png|webp|gif)$/i.test(file.name);
  const isVideo = mime ? VIDEO_TYPES.has(mime) : /\.(mp4|webm|mov)$/i.test(file.name);

  if (!isImage && !isVideo) return { error: "invalid_type" };

  const maxSize = isImage ? MAX_IMAGE : MAX_VIDEO;
  if (file.size > maxSize) return { error: "file_too_large" };

  const buffer = Buffer.from(await file.arrayBuffer());
  const sniffed = sniffedKind(buffer, isImage ? "image" : "video");
  if (!sniffed) return { error: "invalid_type" };
  const filename = `${userId}-${Date.now()}.${sniffed.ext}`;
  await persistUpload(getStoriesUploadDir(), filename, sniffed.mime, buffer, "stories");

  return {
    url: `/uploads/stories/${filename}`,
    mediaType: isImage ? "image" : "video",
  };
}

export async function saveAvatarFile(
  userId: string,
  file: File
): Promise<{ url: string } | { error: string }> {
  if (!file || file.size === 0) return { error: "no_file" };

  const mime = inferMimeType(file);
  const isImage = mime ? IMAGE_TYPES.has(mime) : /\.(jpe?g|png|webp|gif)$/i.test(file.name);
  if (!isImage) return { error: "invalid_type" };
  if (file.size > MAX_AVATAR) return { error: "file_too_large" };

  const buffer = Buffer.from(await file.arrayBuffer());
  const sniffed = sniffedKind(buffer, "image");
  if (!sniffed) return { error: "invalid_type" };
  const filename = `${userId}-${Date.now()}.${sniffed.ext}`;
  await persistUpload(getAvatarsUploadDir(), filename, sniffed.mime, buffer, "avatars");

  return { url: `/uploads/avatars/${filename}` };
}
