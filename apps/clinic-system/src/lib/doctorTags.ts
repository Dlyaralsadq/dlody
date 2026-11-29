import { prisma } from "@/lib/prisma";

export type TagRef = { id: string; name: string; nameAr: string };

const MAX_TAGS = 10;

export function parseTags(raw: string | null | undefined): TagRef[] {
  if (!raw) return [];
  try {
    const v = JSON.parse(raw);
    return Array.isArray(v) ? v.filter((t) => t && typeof t.id === "string") : [];
  } catch {
    return [];
  }
}

/** Validates ids against active doctors and returns the JSON snapshot to store. */
export async function buildTagSnapshot(ids: string[] | undefined, selfDoctorId: string) {
  const unique = [...new Set((ids ?? []).filter((id) => id && id !== selfDoctorId))].slice(0, MAX_TAGS);
  if (unique.length === 0) return { json: null as string | null, doctors: [] as { id: string; nameAr: string; userId: string | null }[] };
  const doctors = await prisma.doctor.findMany({
    where: { id: { in: unique }, isActive: true },
    select: { id: true, name: true, nameAr: true, userId: true },
  });
  const tags: TagRef[] = doctors.map((d) => ({ id: d.id, name: d.name, nameAr: d.nameAr }));
  return { json: tags.length ? JSON.stringify(tags) : null, doctors };
}

/** Tells newly tagged doctors they were mentioned. Failures never block publishing. */
export async function notifyTaggedDoctors(
  doctors: { id: string; userId: string | null }[],
  previous: TagRef[],
  authorNameAr: string,
  kind: "post" | "story"
) {
  const before = new Set(previous.map((t) => t.id));
  const fresh = doctors.filter((d) => d.userId && !before.has(d.id));
  if (fresh.length === 0) return;
  const what = kind === "post" ? "منشور" : "قصة";
  try {
    await prisma.message.createMany({
      data: fresh.map((d) => ({
        fromUserId: "system",
        toUserId: d.userId!,
        content: `قام د. ${authorNameAr} بالإشارة إليك في ${what}.`,
      })),
    });
  } catch (err) {
    console.error("[notifyTaggedDoctors]", err);
  }
}
