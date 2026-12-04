import { redirect } from "next/navigation";
import { requireAuth } from "@/lib/auth";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { getAdminInbox, getUnreadCount } from "@/app/actions/messages";
import { fetchMapDoctorPins } from "@/app/actions/patientMap";
import { getPublicSpecialties } from "@/lib/publicDoctors";
import { getGovernorate, getDistrict } from "@/lib/iraq";
import MapWrapper from "../../patient/MapWrapper";
import FilterBar from "../../patient/FilterBar";
import type { FocusArea } from "../../patient/PatientMapView";

export default async function AdminMapPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ specialty?: string; gov?: string; district?: string; q?: string }>;
}) {
  const { locale } = await params;
  const session = await requireAuth(locale);
  if (session.role !== "admin") redirect(`/${locale}/doctor`);

  const { specialty, gov, district, q } = await searchParams;
  const ar = locale === "ar";
  const [specialties, doctors, messages, unreadCount] = await Promise.all([
    getPublicSpecialties(),
    fetchMapDoctorPins({
      specialty: specialty ?? "",
      gov: gov ?? "",
      district: district ?? "",
      q: q ?? "",
    }),
    getAdminInbox(session.userId),
    getUnreadCount(session.userId),
  ]);

  let focusArea: FocusArea | null = null;
  if (district && gov) {
    const area = getDistrict(gov, district);
    const governorate = getGovernorate(gov);
    if (area && governorate) {
      focusArea = {
        lat: area.lat,
        lng: area.lng,
        zoom: 12,
        radiusKm: area.radiusKm,
        label: ar ? area.ar : area.en,
        govId: gov,
        districtId: district,
        matchNames: [area.ar, area.en],
        searchQueries: [area.ar, area.en],
      };
    }
  } else if (gov) {
    const governorate = getGovernorate(gov);
    if (governorate) {
      focusArea = {
        lat: governorate.lat,
        lng: governorate.lng,
        zoom: 9,
        radiusKm: 50,
        label: ar ? governorate.ar : governorate.en,
        govId: gov,
        matchNames: [governorate.ar, governorate.en],
        searchQueries: [governorate.ar, governorate.en],
      };
    }
  }

  return (
    <DashboardLayout
      locale={locale}
      userName={session.name}
      role="admin"
      userId={session.userId}
      messages={messages as never}
      unreadCount={unreadCount}
      supportUnread={unreadCount}
    >
      <div className="flex h-[calc(100vh-8.5rem)] min-h-[560px] flex-col gap-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-xl font-black text-app-1">{ar ? "خريطة الأطباء" : "Doctor map"}</h1>
            <p className="mt-1 text-sm text-app-2">
              {ar
                ? "الأطباء المقبولة هويتهم يظهرون هنا. الأيام المجانية لا تُحتسب قبل الإطلاق."
                : "Doctors with verified identity appear here. Free days are not counted before launch."}
            </p>
          </div>
          <p className="rounded-2xl border border-sky-500/30 bg-sky-500/10 px-4 py-2 text-sm font-bold text-sky-300">
            {ar ? `${doctors.length} طبيب على الخريطة` : `${doctors.length} doctors on the map`}
          </p>
        </div>
        <FilterBar
          specialties={specialties}
          locale={locale}
          basePath={`/${locale}/admin/map`}
          initial={{ specialty: specialty ?? "", gov: gov ?? "", district: district ?? "", q: q ?? "" }}
        />
        <div className="relative min-h-0 flex-1 overflow-hidden rounded-2xl border border-white/10">
          <MapWrapper
            doctors={doctors}
            locale={locale}
            focusArea={focusArea}
            mapFilters={{ specialty, gov, district, q }}
            hasFilter
          />
        </div>
      </div>
    </DashboardLayout>
  );
}
