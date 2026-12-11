import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Stethoscope } from "lucide-react";
import { getPublicDoctorById } from "@/lib/publicDoctors";
import { inferGovFromAddress } from "@/lib/iraq";
import { WORKING_DAYS_LABELS } from "@/lib/doctorDisplay";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getDoctorProfilePosts, getDoctorFollowerCount } from "@/app/actions/patientSocial";
import { getDoctorRatingStats } from "@/app/actions/doctorRatings";
import { getActiveStoryDoctorIds } from "@/app/actions/doctorStories";
import DoctorProfileClient from "@/app/[locale]/patient/doctor/[id]/DoctorProfileClient";
import ShareDoctorProfileButton from "@/components/doctor/ShareDoctorProfileButton";
import { recordDoctorPageView } from "@/lib/visits";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}): Promise<Metadata> {
  const { locale, id } = await params;
  const ar = locale === "ar";
  const doctor = await getPublicDoctorById(id);
  if (!doctor) {
    return { title: ar ? "طبيبي" : "Tabibee" };
  }
  const name = ar ? doctor.nameAr : doctor.name;
  const spec = ar ? doctor.specialty.nameAr : doctor.specialty.name;
  const bio = (ar ? doctor.bioAr ?? doctor.bio : doctor.bio ?? doctor.bioAr) ?? doctor.clinicAddress ?? "";
  const title = ar ? `${name} — ${spec} | طبيبي` : `${name} — ${spec} | Tabibee`;
  const description =
    bio || (ar ? `تابع منشورات ${name} واحجز موعدك أونلاين عبر منصة طبيبي` : `Follow ${name} and book online on Tabibee`);

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "profile",
    },
    twitter: {
      card: "summary",
      title,
      description,
    },
  };
}

export default async function PublicDoctorSharePage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string; id: string }>;
  searchParams: Promise<{ tab?: string }>;
}) {
  const { locale, id } = await params;
  const { tab } = await searchParams;
  const ar = locale === "ar";

  const session = await getSession();
  if (session?.role === "patient") {
    redirect(`/${locale}/patient/doctor/${id}${tab ? `?tab=${encodeURIComponent(tab)}` : ""}`);
  }

  const doctor = await getPublicDoctorById(id);
  if (!doctor) notFound();

  const [secretary, posts, followerCount, ratingStats, activeStoryIds, viewerDoctor] = await Promise.all([
    prisma.user.findFirst({
      where: { linkedDoctorId: doctor.id, role: "secretary", isActive: true },
      select: { name: true },
    }),
    getDoctorProfilePosts(doctor.id, session?.userId ?? ""),
    getDoctorFollowerCount(doctor.id),
    getDoctorRatingStats(doctor.id),
    getActiveStoryDoctorIds([doctor.id]),
    session?.role === "doctor"
      ? prisma.doctor.findUnique({ where: { userId: session.userId }, select: { id: true } })
      : Promise.resolve(null),
  ]);

  await recordDoctorPageView(doctor.id, tab === "info" ? "clinic" : "profile");

  const govInfo = inferGovFromAddress(doctor.clinicAddress ?? "");
  const displayLat = doctor.clinicLat ?? govInfo?.lat ?? 33.2;
  const displayLng = doctor.clinicLng ?? govInfo?.lng ?? 44.0;
  const hasExactLocation = doctor.clinicLat !== null && doctor.clinicLng !== null;
  const displayZoom = hasExactLocation ? 16 : 10;
  const days = doctor.workingDays ? WORKING_DAYS_LABELS[doctor.workingDays] : null;

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-hidden" style={{ background: "var(--bg-root)" }} dir={ar ? "rtl" : "ltr"}>
      <nav
        className="sticky top-0 z-20 flex items-center justify-between gap-3 px-4 py-3 backdrop-blur-xl"
        style={{ borderBottom: "1px solid var(--border)", background: "color-mix(in srgb, var(--bg-surface) 92%, transparent)" }}
      >
        <Link href={`/${locale}`} className="flex items-center gap-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/branding/logo-opt1-cutout.webp"
            alt=""
            className="h-8 w-8 shrink-0 object-contain select-none"
            style={{ filter: "drop-shadow(0 4px 10px rgba(2, 132, 199, 0.22))" }}
          />
          <span className="text-sm font-black tracking-tight" style={{ color: "var(--text-1)" }}>
            {ar ? "طبيبي" : "Tabibee"}
          </span>
        </Link>

        <div className="flex items-center gap-2">
          <ShareDoctorProfileButton
            doctorId={doctor.id}
            doctorName={ar ? doctor.nameAr : doctor.name}
            locale={locale}
            variant="icon"
          />
          {!session && (
            <Link
              href={`/${locale}/patient/login`}
              className="rounded-full bg-indigo-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-indigo-500 transition"
            >
              {ar ? "تسجيل الدخول" : "Sign in"}
            </Link>
          )}
        </div>
      </nav>

      <div className="mx-auto w-full min-w-0 max-w-lg pb-12">
        <DoctorProfileClient
          locale={locale}
          patientId={session?.userId ?? ""}
          viewerName={session?.name}
          ownDoctorId={viewerDoctor?.id}
          following={false}
          followerCount={followerCount}
          ratingStats={ratingStats}
          posts={posts}
          initialTab={tab === "info" ? "info" : "posts"}
          viewerMode="public"
          doctor={{
            id: doctor.id,
            name: doctor.name,
            nameAr: doctor.nameAr,
            specialtyAr: doctor.specialty.nameAr,
            specialtyEn: doctor.specialty.name,
            specialtyId: doctor.specialtyId,
            logoUrl: doctor.logoUrl,
            hasActiveStory: activeStoryIds.has(doctor.id),
            experienceYears: doctor.experienceYears,
            bio: doctor.bio,
            bioAr: doctor.bioAr,
            services: doctor.services,
            announcement: doctor.announcement,
            clinicAddress: doctor.clinicAddress,
            workingHoursStart: doctor.workingHoursStart,
            workingHoursEnd: doctor.workingHoursEnd,
            workingDays: doctor.workingDays,
            workingDaysLabel: days ? (ar ? days.ar : days.en) : null,
            consultationFee: doctor.consultationFee,
            showConsultationFee: doctor.showConsultationFee !== false,
            phone: doctor.phone,
            secretaryName: secretary?.name ?? null,
            displayLat,
            displayLng,
            displayZoom,
            hasExactLocation,
            googleMapsUrl: `https://www.google.com/maps?q=${displayLat},${displayLng}&z=${displayZoom}`,
          }}
        />
      </div>
    </div>
  );
}
