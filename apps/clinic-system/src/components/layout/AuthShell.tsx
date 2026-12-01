import Link from "next/link";
import LivingBrandEmblem from "@/components/ui/LivingBrandEmblem";
import ThemeToggle from "@/components/ui/ThemeToggle";
import { cn } from "@/lib/utils";
import { Shield, Clock, MapPin, Stethoscope, User, CalendarDays } from "lucide-react";

interface AuthShellProps {
  locale: string;
  accent?: "staff" | "patient";
  title: string;
  subtitle?: string;
  cardTitle?: string;
  cardSubtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  backHref?: string;
  backLabel?: string;
  wide?: boolean;
  className?: string;
}

const STAFF_FEATURES = [
  { icon: CalendarDays, ar: "إدارة المواعيد والطابور الذكي بمرونة", en: "Smart appointments & live queue" },
  { icon: Stethoscope, ar: "ملفات المرضى والتحاليل والأشعة رقمياً", en: "Digital patient records, labs & scans" },
  { icon: Shield,       ar: "بيانات مشفّرة ومحمية بأعلى المعايير",  en: "Enterprise-grade data privacy" },
];

const PATIENT_FEATURES = [
  { icon: MapPin,       ar: "اكتشف أقرب الأطباء المعتمدين على الخريطة", en: "Discover nearby verified doctors on map" },
  { icon: CalendarDays, ar: "احجز موعدك في ثوانٍ مع تأكيد فوري",        en: "Instant confirmed booking in seconds" },
  { icon: Clock,        ar: "متابعة رقم دورك وتنبيهات لحظية",           en: "Live queue tracking & smart reminders" },
];

export default function AuthShell({
  locale,
  accent = "staff",
  title,
  subtitle,
  cardTitle,
  cardSubtitle,
  children,
  footer,
  backHref,
  backLabel,
  wide = false,
  className,
}: AuthShellProps) {
  const ar = locale === "ar";
  const isPatient = accent === "patient";
  const features = isPatient ? PATIENT_FEATURES : STAFF_FEATURES;
  const accentColor = isPatient ? "#0891b2" : "#0284c7";

  return (
    <div
      className={cn("auth-page min-h-screen flex", className)}
      dir={ar ? "rtl" : "ltr"}
    >
      {/* ── Left / Right Flagship Branding Panel (md+) ── */}
      <div className="auth-brand-panel hidden md:flex md:w-[43%] lg:w-[46%] flex-col justify-between p-10 relative overflow-hidden">
        {/* Ambient organic light blooms — zero boxes/rings */}
        <div className="absolute inset-0 pointer-events-none" aria-hidden>
          <div
            className="absolute -top-24 -start-20 w-96 h-96 rounded-full blur-[120px]"
            style={{ background: "rgba(14, 165, 233, 0.20)" }}
          />
          <div
            className="absolute bottom-0 end-0 w-80 h-80 rounded-full blur-[110px]"
            style={{ background: "rgba(6, 182, 212, 0.14)" }}
          />
        </div>

        {/* Top: Wordmark */}
        <div className="relative flex items-center justify-between gap-3">
          <Link href={`/${locale}`} className="flex items-center gap-3 group">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/branding/logo-opt1-cutout.webp"
              alt="Tabibee"
              draggable={false}
              className="h-10 w-10 object-contain select-none transition-transform duration-300 group-hover:scale-105"
              style={{ filter: "drop-shadow(0 6px 14px rgba(2, 132, 199, 0.24))" }}
            />
            <div>
              <p className="text-lg font-black tracking-tight text-app-1 leading-none">
                {ar ? "طبيبي" : "Tabibee"}
              </p>
              <p className="text-xs text-app-3 mt-1">
                {ar ? "منصة طبية رقمية — العراق" : "Digital Medical Platform — Iraq"}
              </p>
            </div>
          </Link>
        </div>

        {/* Center: Frameless Living 3D Sculpture + Headline + Features */}
        <div className="relative space-y-6 my-auto py-6">
          <div className="flex justify-center md:justify-start">
            <LivingBrandEmblem variant="auth-panel" />
          </div>

          <div>
            <h2 className="text-3xl font-black text-app-1 leading-snug tracking-tight">
              {isPatient
                ? ar ? "صحتك بأيدٍ أمينة" : "Your health, in safe hands"
                : ar ? "إدارة عيادتك بذكاء واحتراف" : "Manage your clinic smarter"}
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-app-2 max-w-md">
              {isPatient
                ? ar
                  ? "احجز مع نخبة الأطباء المعتمدين في العراق، تابع دورك مباشرة، واحتفظ بملفك الطبي الرقمي."
                  : "Book with verified doctors across Iraq, track your live queue, and keep your digital medical record."
                : ar
                  ? "منظومة سحابية متكاملة لإدارة المواعيد والطابور وملفات المرضى والتقارير في مكان واحد."
                  : "An integrated cloud OS for appointments, smart queues, patient records, and analytics."}
            </p>
          </div>

          <ul className="space-y-3.5">
            {features.map(({ icon: Icon, ar: labelAr, en: labelEn }) => (
              <li key={labelEn} className="flex items-center gap-3">
                <span
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
                  style={{
                    background: `color-mix(in srgb, ${accentColor} 12%, transparent)`,
                    border: `1px solid color-mix(in srgb, ${accentColor} 24%, transparent)`,
                  }}
                >
                  <Icon size={16} style={{ color: accentColor }} />
                </span>
                <span className="text-sm font-semibold text-app-2">
                  {ar ? labelAr : labelEn}
                </span>
              </li>
            ))}
          </ul>
        </div>

        {/* Bottom: Trust Badge */}
        <div
          className="relative flex items-center gap-3 rounded-2xl px-4 py-3"
          style={{
            background: "var(--bg-card-raised)",
            border: "1px solid var(--border)",
          }}
        >
          <User size={15} style={{ color: accentColor }} />
          <p className="text-xs font-medium text-app-2">
            {isPatient
              ? ar ? "آلاف المرضى يثقون بمنصة طبيبي يومياً" : "Thousands of patients trust Tabibee daily"
              : ar ? "أطباء وعيادات معتمدة في جميع محافظات العراق الـ ١٨" : "Verified clinics across all 18 Iraqi governorates"}
          </p>
        </div>
      </div>

      {/* ── Form Panel ── */}
      <div className="flex flex-1 flex-col items-center p-5 sm:p-8 relative min-h-screen md:min-h-0 overflow-y-auto">
        {/* Top bar: Back button + Theme Toggle */}
        <div className="flex w-full items-center justify-between gap-3 mb-4">
          {backHref ? (
            <Link
              href={backHref}
              className="inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-all hover:scale-[1.02] active:scale-95"
              style={{
                border: "1px solid var(--border)",
                background: "color-mix(in srgb, var(--bg-surface) 92%, transparent)",
                color: "var(--text-2)",
                backdropFilter: "blur(12px)",
              }}
            >
              <span className="rtl:rotate-180 text-base leading-none">←</span>
              {backLabel ?? (ar ? "العودة" : "Back")}
            </Link>
          ) : (
            <div />
          )}

          <ThemeToggle locale={locale} />
        </div>

        {/* Vertically-centered content block */}
        <div className="flex flex-1 w-full items-center justify-center py-2">
          <div className={cn("relative w-full animate-fade-up", wide ? "max-w-lg" : "max-w-[430px]")}>
            {/* Frameless Living 3D Logo — visible on mobile only */}
            <div className="text-center mb-7 md:hidden flex flex-col items-center">
              <LivingBrandEmblem variant="auth-mobile" />
              <h1 className="mt-2 text-2xl sm:text-3xl font-black tracking-tight text-app-1">
                {title}
              </h1>
              {subtitle && (
                <p className="mt-1.5 text-sm text-app-2 text-center w-full leading-relaxed">
                  {subtitle}
                </p>
              )}
            </div>

            {/* Title — visible on desktop alongside branding panel */}
            <div className="hidden md:block text-center mb-7">
              <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-app-1">
                {title}
              </h1>
              {subtitle && (
                <p className="mt-1.5 text-sm text-app-2 text-center w-full leading-relaxed">
                  {subtitle}
                </p>
              )}
            </div>

            {/* Card */}
            <div className="auth-card">
              {(cardTitle || cardSubtitle) && (
                <div className="mb-6 text-center">
                  {cardTitle && (
                    <h2 className="text-base font-bold text-app-1">{cardTitle}</h2>
                  )}
                  {cardSubtitle && (
                    <p className="text-sm text-app-3 mt-1">{cardSubtitle}</p>
                  )}
                </div>
              )}
              {children}
            </div>

            {footer && <div className="mt-6">{footer}</div>}
          </div>
        </div>

        {/* Copyright */}
        <p className="mt-auto pt-6 text-center text-xs text-app-3 opacity-70">
          &copy; 2026 {ar ? "طبيبي" : "Tabibee"} ·{" "}
          {ar ? "جميع الحقوق محفوظة" : "All rights reserved"}
        </p>
      </div>
    </div>
  );
}
