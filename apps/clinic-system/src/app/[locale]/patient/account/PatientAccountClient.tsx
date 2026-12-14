"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Calendar, Clock, MapPin, Phone, XCircle,
  Stethoscope, User, ShieldCheck, Palette, LogOut,
  CheckCircle2, ChevronRight, Search, FolderHeart,
  FlaskConical, Users, ShieldAlert,
} from "lucide-react";
import { format } from "date-fns";
import { ar as arLocale } from "date-fns/locale";

import { cancelPatientAppointment } from "@/app/actions/patientAuth";
import { logoutAction } from "@/app/actions/auth";
import PatientProfileForm from "./PatientProfileForm";
import PatientMedicalFilesPanel from "./PatientMedicalFilesPanel";
import LiveQueueRadarBanner from "@/components/patient/LiveQueueRadarBanner";
import PatientMedicationsSchedule from "@/components/patient/PatientMedicationsSchedule";
import PatientFamilyCarePanel from "@/components/patient/PatientFamilyCarePanel";
import PatientLabTrendsPanel from "@/components/patient/PatientLabTrendsPanel";
import PatientEmergencyCardPanel from "@/components/patient/PatientEmergencyCardPanel";
import ContactVerifyPanel from "@/components/ui/ContactVerifyPanel";
import AppNavRow, { listRowStyle, listTileStyle } from "@/components/layout/AppNavRow";
import ThemeToggle from "@/components/ui/ThemeToggle";
import type { DoctorMedicalFileDTO } from "@/lib/patientMedicalFiles";
import type { LiveQueueRadarItem } from "@/app/actions/smartPatientSuite";

/* ─── types ─── */
interface Apt {
  id: string;
  appointmentNumber: string;
  date: Date | string;
  status: string;
  reason: string | null;
  doctor: {
    id: string;
    nameAr: string;
    name: string;
    phone: string | null;
    clinicAddress: string | null;
    specialty: { nameAr: string; name: string };
  };
}

interface Profile {
  name: string;
  gender: string | null;
  dateOfBirth: string | null;
  bloodType: string | null;
  phone: string;
  avatarUrl: string | null;
  nationalId: string | null;
  emergencyContact: string | null;
  emergencyPhone: string | null;
  username?: string | null;
  email?: string | null;
}

/* ─── component ─── */
export default function PatientAccountClient({
  locale,
  userId,
  profile,
  appointments: initial,
  medicalFiles = [],
  liveRadar = [],
  familyMembers = [],
  labReadings = [],
  emergencyProfile = null,
  waitlistEntries = [],
  referrals = [],
  contactStatus,
  emailVerified,
}: {
  locale: string;
  userId: string;
  profile: Profile;
  appointments: Apt[];
  medicalFiles?: DoctorMedicalFileDTO[];
  liveRadar?: LiveQueueRadarItem[];
  familyMembers?: any[];
  labReadings?: any[];
  emergencyProfile?: any;
  waitlistEntries?: any[];
  referrals?: any[];
  contactStatus: { email?: string | null; phone?: string | null; username?: string | null; emailVerified: boolean; phoneVerified: boolean } | null;
  emailVerified: boolean;
}) {
  const ar = locale === "ar";
  const router = useRouter();
  type AccountTab = "records" | "appts" | "labs" | "family" | "emergency" | "info" | "settings";

  const [tab, setTab] = useState<AccountTab>(medicalFiles.length > 0 ? "records" : "appts");
  /** On a phone, one section fills the screen instead of stacking under the menu. */
  const [mobileSectionOpen, setMobileSectionOpen] = useState(false);
  const [appointments, setAppointments] = useState(initial);
  const [cancelling, setCancelling] = useState<string | null>(null);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const onWide = () => {
      if (mq.matches) setMobileSectionOpen(true);
    };
    onWide();
    mq.addEventListener("change", onWide);
    return () => mq.removeEventListener("change", onWide);
  }, []);

  const username = profile.username;
  const displayHandle =
    username && !username.startsWith("pending_") && !/^\d{7,}$/.test(username)
      ? `@${username}`
      : profile.email ?? "";

  const upcoming = appointments.filter(
    (a) => a.status !== "cancelled" && a.status !== "completed" && new Date(a.date) >= new Date()
  );
  const past = appointments.filter((a) => !upcoming.includes(a));

  const statusMeta = (s: string) =>
    ({
      scheduled: { label: ar ? "مجدول" : "Scheduled", cls: "bg-sky-500/15 text-sky-400" },
      confirmed:  { label: ar ? "مؤكد"   : "Confirmed", cls: "bg-emerald-500/15 text-emerald-400" },
      completed:  { label: ar ? "مكتمل"  : "Completed", cls: "bg-white/8 text-white/40" },
      cancelled:  { label: ar ? "ملغي"   : "Cancelled", cls: "bg-rose-500/15 text-rose-400" },
    }[s] ?? { label: s, cls: "bg-white/8 text-white/40" });

  async function handleCancel(id: string) {
    setCancelling(id);
    const r = await cancelPatientAppointment(id, profile.phone);
    if (r.success)
      setAppointments((prev) => prev.map((a) => (a.id === id ? { ...a, status: "cancelled" } : a)));
    setCancelling(null);
  }

  async function handleLogout() {
    await logoutAction();
    router.push(`/${locale}/patient`);
    router.refresh();
  }

  const initials = (profile.name[0] ?? "P").toUpperCase();

  const navItems = [
    {
      id: "records" as const,
      icon: FolderHeart,
      label: ar ? "ملفي الطبي" : "Records",
      badge: medicalFiles.length || undefined,
    },
    {
      id: "appts" as const,
      icon: Calendar,
      label: ar ? "مواعيدي" : "Appointments",
      badge: upcoming.length || undefined,
    },
    {
      id: "labs" as const,
      icon: FlaskConical,
      label: ar ? "تحاليلي" : "Labs",
      badge: labReadings.length || undefined,
    },
    {
      id: "family" as const,
      icon: Users,
      label: ar ? "عائلتي" : "Family",
      badge: familyMembers.length || undefined,
    },
    {
      id: "emergency" as const,
      icon: ShieldAlert,
      label: ar ? "طوارئ QR" : "Med-ID",
      badge: undefined,
    },
    { id: "info" as const, icon: User, label: ar ? "بياناتي" : "My info" },
    { id: "settings" as const, icon: ShieldCheck, label: ar ? "الإعدادات" : "Settings" },
  ];

  const activeNav = navItems.find((item) => item.id === tab);

  function openSection(id: AccountTab) {
    setTab(id);
    setMobileSectionOpen(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function backToMenu() {
    setMobileSectionOpen(false);
  }

  const showMobileHub = !mobileSectionOpen;
  const showMobileDetail = mobileSectionOpen;

  return (
    <div style={{ background: "var(--bg-root)" }} dir={ar ? "rtl" : "ltr"}>

      {/* ══ HERO (hub on phone; always on wide screens) ══ */}
      <div
        className={`px-5 lg:px-8 pt-6 pb-5 ${showMobileDetail ? "hidden lg:block" : ""}`}
        style={{ borderBottom: "1px solid var(--border)" }}
      >
        <div className="flex items-center gap-4 w-full">
          {/* Avatar */}
          <div className="relative shrink-0">
            <div className="h-16 w-16 rounded-2xl overflow-hidden bg-gradient-to-br from-indigo-600 to-cyan-600 flex items-center justify-center text-2xl font-black text-white">
              {profile.avatarUrl
                // eslint-disable-next-line @next/next/no-img-element
                ? <img src={profile.avatarUrl} alt="" className="h-full w-full object-cover" />
                : initials}
            </div>
            {emailVerified && (
              <span className="absolute -bottom-1 -end-1 rounded-full p-[3px] bg-emerald-500 ring-2 ring-[var(--bg-root)]">
                <CheckCircle2 size={9} className="text-white" />
              </span>
            )}
          </div>

          {/* Info */}
          <div className="flex-1 min-w-0">
            <p className="font-bold text-[17px] leading-tight truncate" style={{ color: "var(--text-1)" }}>
              {profile.name}
            </p>
            {displayHandle && (
              <p className="text-xs truncate mt-0.5" style={{ color: "var(--text-3)" }} dir="ltr">
                {displayHandle}
              </p>
            )}
            <div className="flex items-center gap-2 mt-2">
              <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-indigo-500/15 text-indigo-400">
                {ar ? "مريض" : "Patient"}
              </span>
              {appointments.length > 0 && (
                <span className="text-[11px]" style={{ color: "var(--text-3)" }}>
                  {appointments.length} {ar ? "موعد" : "appointments"}
                </span>
              )}
            </div>
          </div>

          {/* Logout */}
          <button
            onClick={handleLogout}
            className="shrink-0 p-2.5 rounded-xl transition-opacity hover:opacity-70"
            style={{ color: "var(--text-3)", border: "1px solid var(--border)" }}
            title={ar ? "تسجيل الخروج" : "Sign out"}
          >
            <LogOut size={16} />
          </button>
        </div>
      </div>

      {/* ══ Phone hub: pick a section without scrolling past a long menu ══ */}
      {showMobileHub && (
        <div className="lg:hidden px-5 pb-6 space-y-4" dir={ar ? "rtl" : "ltr"}>
          <LiveQueueRadarBanner
            locale={locale}
            initialRadar={liveRadar}
            waitlistEntries={waitlistEntries}
            referrals={referrals}
          />
          <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: "var(--text-3)" }}>
            {ar ? "حسابي" : "My account"}
          </p>
          <div className="grid grid-cols-2 gap-2.5">
            {navItems.map(({ id, icon, label, badge }) => (
              <button
                key={id}
                type="button"
                onClick={() => openSection(id)}
                className="flex flex-col items-start gap-3 rounded-2xl p-4 text-start transition-opacity active:opacity-80 min-h-[108px]"
                style={{ border: "1px solid var(--border)", background: "var(--bg-surface)" }}
              >
                <span
                  className="flex h-11 w-11 items-center justify-center rounded-xl"
                  style={{ background: "var(--bg-card-raised)", border: "1px solid var(--border)" }}
                >
                  {(() => {
                    const Icon = icon;
                    return <Icon className="h-5 w-5 text-indigo-400" strokeWidth={1.9} />;
                  })()}
                </span>
                <span className="text-[15px] font-bold leading-snug" style={{ color: "var(--text-1)" }}>
                  {label}
                </span>
                {badge && badge > 0 ? (
                  <span className="text-[11px] font-semibold text-indigo-400">
                    {badge} {ar ? "عنصر" : "items"}
                  </span>
                ) : null}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ══ SPLIT LAYOUT (dir always ltr so sidebar stays on the right visually) ══ */}
      <div
        className={`flex w-full flex-col lg:flex-row lg:items-start ${showMobileHub ? "hidden lg:flex" : ""}`}
        dir="ltr"
      >

        {/* ── Main content ── */}
        <main
          className={`order-2 min-w-0 flex-1 px-5 py-5 space-y-4 lg:order-1 lg:px-8 ${showMobileDetail ? "" : "hidden lg:block"}`}
          dir={ar ? "rtl" : "ltr"}
        >
          {showMobileDetail && activeNav && (
            <div
              className="lg:hidden sticky top-0 z-20 -mx-5 px-4 py-3 flex items-center gap-3 mb-1"
              style={{ background: "var(--bg-root)", borderBottom: "1px solid var(--border)" }}
            >
              <button
                type="button"
                onClick={backToMenu}
                className="flex items-center gap-1.5 rounded-xl px-2 py-2 text-sm font-semibold shrink-0"
                style={{ color: "var(--text-2)" }}
              >
                <ChevronRight size={18} className={ar ? "" : "rotate-180"} />
                {ar ? "رجوع" : "Back"}
              </button>
              <div className="min-w-0 flex-1 text-center">
                <p className="truncate text-sm font-bold" style={{ color: "var(--text-1)" }}>
                  {activeNav.label}
                </p>
              </div>
              <span className="w-[52px] shrink-0" aria-hidden />
            </div>
          )}

          <div className="hidden lg:block">
            <LiveQueueRadarBanner
              locale={locale}
              initialRadar={liveRadar}
              waitlistEntries={waitlistEntries}
              referrals={referrals}
            />
          </div>

          {/* TAB: ملفي الطبي + جدول الأدوية اليومي */}
          {tab === "records" && (
            <>
              <PatientMedicationsSchedule medicalFiles={medicalFiles} locale={locale} />
              <PatientMedicalFilesPanel initialFiles={medicalFiles} locale={locale} />
            </>
          )}

          {/* TAB: تحاليلي ومنحنى القراءات */}
          {tab === "labs" && (
            <PatientLabTrendsPanel locale={locale} userId={userId} initialReadings={labReadings} />
          )}

          {/* TAB: عائلتي */}
          {tab === "family" && (
            <PatientFamilyCarePanel locale={locale} userId={userId} initialMembers={familyMembers} />
          )}

          {/* TAB: بطاقة الطوارئ QR */}
          {tab === "emergency" && emergencyProfile && (
            <PatientEmergencyCardPanel locale={locale} userId={userId} initialData={emergencyProfile} />
          )}

          {/* TAB: مواعيدي */}
          {tab === "appts" && (
            <>
              {/* Book CTA */}
              <Link
                href={`/${locale}/patient`}
                className="flex items-center justify-between gap-3 rounded-2xl px-4 py-4 text-white"
                style={{ background: "linear-gradient(135deg,#4f46e5 0%,#0891b2 100%)" }}
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-xl bg-white/15">
                    <Search size={15} />
                  </div>
                  <div>
                    <p className="font-bold text-sm">{ar ? "ابحث عن طبيب" : "Find a doctor"}</p>
                    <p className="text-xs text-white/70 mt-0.5">{ar ? "احجز موعداً بسهولة" : "Book instantly"}</p>
                  </div>
                </div>
                <ChevronRight size={16} className={`opacity-70 ${ar ? "rotate-180" : ""}`} />
              </Link>

              <SectionLabel
                icon={<Calendar size={14} className="text-indigo-400" />}
                title={ar ? "المواعيد القادمة" : "Upcoming"}
                count={upcoming.length}
              />

              {upcoming.length === 0 ? (
                <EmptyState
                  icon={<Calendar size={28} style={{ color: "var(--text-3)", opacity: 0.3 }} />}
                  text={ar ? "لا توجد مواعيد قادمة" : "No upcoming appointments"}
                />
              ) : (
                <div className="flex flex-col gap-2">
                  {upcoming.map((apt) => {
                    const st = statusMeta(apt.status);
                    return (
                      <div key={apt.id} style={{ ...listRowStyle, display: "block" }}>
                        <div className="flex items-center gap-3">
                          <span style={listTileStyle}>
                            {(ar ? apt.doctor.nameAr : apt.doctor.name)[0]}
                          </span>
                          <div className="flex-1 min-w-0">
                            <p className="font-bold text-sm truncate" style={{ color: "var(--text-1)" }}>
                              {ar ? apt.doctor.nameAr : apt.doctor.name}
                            </p>
                            <p className="text-xs text-indigo-400 mt-0.5">
                              {ar ? apt.doctor.specialty.nameAr : apt.doctor.specialty.name}
                            </p>
                          </div>
                          <span className={`text-[10px] font-semibold px-2.5 py-1 rounded-full shrink-0 ${st.cls}`}>
                            {st.label}
                          </span>
                        </div>
                        <div className="px-4 py-3 space-y-1.5">
                          <InfoRow icon={<Clock size={11} />}>
                            {format(new Date(apt.date), "EEEE d MMM yyyy — HH:mm", ar ? { locale: arLocale } : undefined)}
                          </InfoRow>
                          {apt.doctor.clinicAddress && (
                            <InfoRow icon={<MapPin size={11} />}>{apt.doctor.clinicAddress}</InfoRow>
                          )}
                        </div>
                        <div className="flex items-center gap-4 px-4 py-3" style={{ borderTop: "1px solid var(--border)" }}>
                          {apt.doctor.phone && (
                            <a href={`tel:${apt.doctor.phone}`} className="flex items-center gap-1.5 text-xs font-medium text-cyan-400">
                              <Phone size={12} /> {ar ? "اتصل" : "Call"}
                            </a>
                          )}
                          <Link href={`/${locale}/patient/doctor/${apt.doctor.id}`} className="flex items-center gap-1.5 text-xs font-medium text-indigo-400">
                            <Stethoscope size={12} /> {ar ? "ملف الطبيب" : "Doctor"}
                          </Link>
                          <button
                            onClick={() => handleCancel(apt.id)}
                            disabled={cancelling === apt.id}
                            className="ms-auto flex items-center gap-1.5 text-xs font-medium text-rose-400 disabled:opacity-40"
                          >
                            <XCircle size={12} /> {ar ? "إلغاء" : "Cancel"}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {past.length > 0 && (
                <>
                  <SectionLabel
                    icon={<Stethoscope size={14} style={{ color: "var(--text-3)" }} />}
                    title={ar ? "السجل السابق" : "Past"}
                    muted
                  />
                  <div className="flex flex-col gap-2">
                    {past.slice(0, 15).map((apt) => {
                      const st = statusMeta(apt.status);
                      return (
                        <div key={apt.id} style={listRowStyle}>
                          <span style={listTileStyle}>{(ar ? apt.doctor.nameAr : apt.doctor.name)[0]}</span>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-[15px] font-semibold" style={{ color: "var(--text-1)" }}>
                              {ar ? apt.doctor.nameAr : apt.doctor.name}
                            </p>
                            <p className="text-xs" style={{ color: "var(--text-3)" }}>
                              {format(new Date(apt.date), "d MMM yyyy")}
                            </p>
                          </div>
                          <span className={`text-[10px] font-semibold px-2.5 py-1 rounded-full shrink-0 ${st.cls}`}>
                            {st.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </>
              )}
            </>
          )}

          {/* TAB: بياناتي */}
          {tab === "info" && (
            <PatientProfileForm locale={locale} userId={userId} initial={profile} />
          )}

          {/* TAB: الإعدادات */}
          {tab === "settings" && (
            <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
              <SettingsCard
                icon={<ShieldCheck size={17} className="text-emerald-400" />}
                title={ar ? "تأكيد الهوية" : "Verification"}
                subtitle={ar ? "تأكيد البريد الإلكتروني ورقم الهاتف" : "Confirm email & phone"}
              >
                <ContactVerifyPanel
                  locale={locale}
                  initialEmail={contactStatus?.email}
                  initialPhone={contactStatus?.phone}
                  initialUsername={
                    contactStatus?.username ??
                    (profile.username && !profile.username.startsWith("pending_") && !/^\d{7,}$/.test(profile.username)
                      ? profile.username
                      : null)
                  }
                  emailVerified={contactStatus?.emailVerified ?? false}
                  phoneVerified={contactStatus?.phoneVerified ?? false}
                />
              </SettingsCard>

              <div className="space-y-4">
              <SettingsCard
                icon={<Palette size={17} className="text-amber-400" />}
                title={ar ? "المظهر" : "Appearance"}
                subtitle={ar ? "وضع داكن أو فاتح" : "Dark or light mode"}
              >
                <ThemeToggle locale={locale} />
              </SettingsCard>

              <button
                onClick={handleLogout}
                className="w-full flex items-center justify-center gap-2.5 py-3.5 rounded-2xl text-sm font-semibold text-rose-400 transition-opacity hover:opacity-70"
                style={{ border: "1px solid rgba(239,68,68,.2)", background: "rgba(239,68,68,.06)" }}
              >
                <LogOut size={15} />
                {ar ? "تسجيل الخروج" : "Sign out"}
              </button>
              </div>
            </div>
          )}
        </main>

        {/* ── Sidebar: wide screens only; the phone uses the grid hub above. ── */}
        <aside
          className="order-1 hidden w-full shrink-0 flex-col gap-2 border-b lg:flex lg:sticky lg:top-0 lg:order-2 lg:h-[calc(100svh-7.5rem)] lg:w-[17.5rem] lg:overflow-y-auto lg:border-b-0 lg:border-s"
          style={{ borderColor: "var(--border)", padding: "12px" }}
          dir={ar ? "rtl" : "ltr"}
        >
          {navItems.map(({ id, icon, label, badge }) => (
            <AppNavRow
              key={id}
              icon={icon}
              label={label}
              badge={badge}
              active={tab === id}
              onClick={() => setTab(id)}
            />
          ))}
        </aside>
      </div>
    </div>
  );
}

/* ── helpers ── */
function SectionLabel({
  icon, title, count, muted,
}: {
  icon: React.ReactNode;
  title: string;
  count?: number;
  muted?: boolean;
}) {
  return (
    <div className="flex items-center gap-2">
      {icon}
      <h2 className="text-sm font-bold flex-1"
        style={{ color: muted ? "var(--text-3)" : "var(--text-2)" }}>
        {title}
      </h2>
      {count != null && count > 0 && (
        <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-indigo-500/15 text-indigo-400">
          {count}
        </span>
      )}
    </div>
  );
}

function InfoRow({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <p className="flex items-start gap-2 text-xs" style={{ color: "var(--text-3)" }}>
      <span className="mt-px shrink-0 opacity-60">{icon}</span>
      <span>{children}</span>
    </p>
  );
}

function EmptyState({ icon, text }: { icon: React.ReactNode; text: string }) {
  return (
    <div
      className="flex flex-col items-center justify-center gap-3 py-14 rounded-2xl"
      style={{ border: "1px dashed var(--border)" }}
    >
      {icon}
      <p className="text-sm" style={{ color: "var(--text-3)" }}>{text}</p>
    </div>
  );
}

function SettingsCard({
  icon, title, subtitle, children,
}: {
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl overflow-hidden" style={{ border: "1px solid var(--border)" }}>
      <div
        className="flex items-center gap-3 px-4 py-3.5"
        style={{ borderBottom: "1px solid var(--border)", background: "var(--bg-card-raised)" }}
      >
        <div className="p-2 rounded-xl" style={{ background: "var(--bg-root)" }}>{icon}</div>
        <div>
          <p className="text-sm font-bold" style={{ color: "var(--text-1)" }}>{title}</p>
          <p className="text-xs mt-0.5" style={{ color: "var(--text-3)" }}>{subtitle}</p>
        </div>
      </div>
      <div className="p-4">{children}</div>
    </div>
  );
}
