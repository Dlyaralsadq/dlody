import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, ArrowLeft, Globe } from "lucide-react";
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { getDoctorByUserId } from "@/app/actions/doctorPortal";
import { getActivePlan } from "@/lib/publicDoctors";
import { getPlatformPostsForDoctor } from "@/app/actions/patientSocial";
import { getPlatformStoryStrip, getActiveStoryDoctorIds } from "@/app/actions/doctorStories";
import PostCard from "../../patient/components/PostCard";
import DoctorStoriesRow from "../../patient/components/DoctorStoriesRow";
import StoryAvatarButton from "@/components/doctor/StoryAvatarButton";
import ShareDoctorProfileButton from "@/components/doctor/ShareDoctorProfileButton";

export default async function DoctorPlatformFeedPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ doctor?: string }>;
}) {
  const { locale } = await params;
  const { doctor: filterId } = await searchParams;
  const ar = locale === "ar";
  const session = await requireAuth(locale);
  if (session.role !== "doctor") redirect(`/${locale}/login`);

  const doctor = await getDoctorByUserId(session.userId);
  if (!doctor) redirect(`/${locale}/login`);

  const plan = await getActivePlan(doctor.id);
  if (!plan) redirect(`/${locale}/subscribe`);

  const profileBase = `/${locale}/doctor/feed?doctor=`;
  const [posts, storyDoctors, focused, focusedStories] = await Promise.all([
    getPlatformPostsForDoctor(filterId),
    filterId ? Promise.resolve([]) : getPlatformStoryStrip(),
    filterId
      ? prisma.doctor.findFirst({
          where: { id: filterId, isActive: true },
          select: { id: true, name: true, nameAr: true, bio: true, bioAr: true, logoUrl: true, specialtyId: true, specialty: { select: { name: true, nameAr: true } } },
        })
      : Promise.resolve(null),
    filterId ? getActiveStoryDoctorIds([filterId]) : Promise.resolve(new Set<string>()),
  ]);
  const Back = ar ? ArrowRight : ArrowLeft;

  return (
    <DashboardLayout locale={locale} userName={session.name} role="doctor" doctorSpecialty={doctor.specialty.name} doctorLogoUrl={doctor.logoUrl} recurringPatientsEnabled={doctor.recurringPatientsEnabled ?? true} clinicEnabled={plan === "full"}>
      <div className="-m-5 min-h-full overflow-x-hidden" style={{ background: "var(--bg-root)" }} dir={ar ? "rtl" : "ltr"}>
        <header className="sticky top-0 z-10 flex items-center gap-2 px-4 py-3 backdrop-blur-xl"
          style={{ borderBottom: "1px solid var(--border)", background: "color-mix(in srgb, var(--bg-root) 92%, transparent)" }}>
          {focused ? (
            <Link href={`/${locale}/doctor/feed`} className="flex h-8 w-8 items-center justify-center rounded-full transition hover:bg-white/5" style={{ color: "var(--text-2)" }}>
              <Back size={18} />
            </Link>
          ) : (
            <Globe size={17} className="text-indigo-400" />
          )}
          <h1 className="flex-1 truncate text-base font-bold tracking-tight" style={{ color: "var(--text-1)" }}>
            {focused ? (ar ? focused.nameAr : focused.name) : ar ? "المنصة" : "Platform"}
          </h1>
          {focused && (
            <ShareDoctorProfileButton
              doctorId={focused.id}
              doctorName={ar ? focused.nameAr : focused.name}
              locale={locale}
              variant="icon"
            />
          )}
        </header>

        <div className="mx-auto w-full min-w-0 max-w-lg">
          {focused && (
            <div className="flex items-center gap-3.5 px-4 py-5" style={{ borderBottom: "1px solid var(--border)" }}>
              <StoryAvatarButton
                doctor={{
                  id: focused.id,
                  name: focused.name,
                  nameAr: focused.nameAr,
                  logoUrl: focused.logoUrl,
                  specialtyId: focused.specialtyId,
                }}
                locale={locale}
                size="lg"
                hasStory={focusedStories.has(focused.id)}
                profileBase={profileBase}
              />
              <div className="min-w-0 flex-1">
                <p className="text-[15px] font-bold" style={{ color: "var(--text-1)" }}>{ar ? focused.nameAr : focused.name}</p>
                <p className="text-xs mt-0.5" style={{ color: "var(--text-3)" }}>{ar ? focused.specialty.nameAr : focused.specialty.name}</p>
                {(ar ? focused.bioAr : focused.bio) && (
                  <p className="text-[13px] mt-1.5 line-clamp-3" style={{ color: "var(--text-2)" }}>{ar ? focused.bioAr : focused.bio}</p>
                )}
              </div>
            </div>
          )}

          {!focused && <DoctorStoriesRow doctors={storyDoctors} locale={locale} profileBase={profileBase} />}

          {posts.length === 0 ? (
            <p className="px-4 py-20 text-center text-sm" style={{ color: "var(--text-3)" }}>
              {ar ? "لا منشورات بعد" : "No posts yet"}
            </p>
          ) : (
            posts.map((post) => (
              <PostCard key={post.id} post={post} locale={locale} patientId={session.userId} viewer="doctor" ownDoctorId={doctor.id} viewerName={session.name} profileBase={profileBase} />
            ))
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
