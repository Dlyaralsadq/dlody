"use client";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { LayoutDashboard, Users, Calendar, ClipboardList, ShieldCheck, Settings, Rss, HeadphonesIcon, CalendarDays, BarChart3, Globe, BadgeCheck, MapPin } from "lucide-react";
import AppNavRow from "@/components/layout/AppNavRow";
import { useTranslations } from "next-intl";
import { getSpecialtyIcon } from "@/lib/specialtyIcons";
import ScrollSpacer from "@/components/ui/ScrollSpacer";
import { SCROLL_CONTAINER } from "@/lib/scrollUi";

interface SidebarProps { locale: string; isOpen: boolean; onClose: () => void; role?: string; doctorSpecialty?: string; doctorLogoUrl?: string | null; recurringPatientsEnabled?: boolean; recurringCount?: number; supportUnread?: number; clinicEnabled?: boolean; }

export default function Sidebar({ locale, isOpen, onClose, role="admin", doctorSpecialty, doctorLogoUrl, recurringPatientsEnabled = true, recurringCount, supportUnread = 0, clinicEnabled = true }: SidebarProps) {
  const tn = useTranslations("nav");
  const ta = useTranslations("admin");
  const td = useTranslations("doctorPortal");
  const pathname = usePathname();
  const ar = locale === "ar";

  const adminNav = [
    {
      section: null as string | null,
      items: [
        { href: `/${locale}/admin`, icon: ShieldCheck, label: ta("title"), exact: true },
        { href: `/${locale}/admin/applications`, icon: BadgeCheck, label: ar ? "طلبات الأطباء" : "Doctor applications" },
        { href: `/${locale}/admin/map`, icon: MapPin, label: ar ? "خريطة الأطباء" : "Doctor map" },
        { href: `/${locale}/specialties`, icon: ClipboardList, label: tn("specialties") },
        { href: `/${locale}/admin/support`, icon: HeadphonesIcon, label: ar ? "دعم العملاء" : "Customer Support", badge: supportUnread || undefined },
        { href: `/${locale}/admin/account`, icon: Settings, label: ar ? "الحساب" : "Account" },
      ],
    },
  ];
  const doctorNav = [
    ...(!clinicEnabled ? [] : [{
      section: ar ? "العيادة" : "Clinic",
      items: [
        { href: `/${locale}/doctor`, icon: LayoutDashboard, label: ar ? "لوحة الطبيب" : "Dashboard", exact: true },
        { href: `/${locale}/secretary`, icon: ClipboardList, label: ar ? "الاستقبال" : "Reception" },
        { href: `/${locale}/doctor/patients`, icon: Users, label: td("myPatients") },
        { href: `/${locale}/doctor/appointments`, icon: Calendar, label: ar ? "سجل المواعيد" : "Archive" },
        { href: `/${locale}/clinic/calendar`, icon: CalendarDays, label: ar ? "تقويم العيادة" : "Calendar" },
        { href: `/${locale}/clinic/reports`, icon: BarChart3, label: ar ? "التقارير" : "Reports" },
        ...(recurringPatientsEnabled ? [{ href: `/${locale}/doctor/recurring`, icon: Users, label: recurringCount && recurringCount > 0 ? (ar ? `المرضى الدائمون (${recurringCount})` : `Recurring (${recurringCount})`) : (ar ? "المرضى الدائمون" : "Recurring") }] : []),
      ],
    }]),
    {
      section: ar ? "الحساب" : "Account",
      items: [
        { href: `/${locale}/doctor/feed`, icon: Globe, label: ar ? "المنصة" : "Platform" },
        { href: `/${locale}/doctor/posts`, icon: Rss, label: ar ? "المحتوى" : "Content" },
        { href: `/${locale}/doctor/settings`, icon: Settings, label: ar ? "الإعدادات" : "Settings" },
      ],
    },
  ];
  const secretaryNav = [
    {
      section: null as string | null,
      items: [
        { href: `/${locale}/secretary`, icon: ClipboardList, label: ar ? "الاستقبال" : "Reception", exact: true },
        { href: `/${locale}/clinic/calendar`, icon: CalendarDays, label: ar ? "تقويم العيادة" : "Calendar" },
        { href: `/${locale}/clinic/reports`, icon: BarChart3, label: ar ? "التقارير" : "Reports" },
      ],
    },
  ];

  // Inject supportUnread badge into admin nav
  if (role === "admin" && supportUnread > 0) {
    const supportItem = adminNav[0].items.find(i => i.href.includes("/support"));
    if (supportItem) (supportItem as any).badge = supportUnread;
  }

  const navItems = role==="doctor" ? doctorNav : role==="secretary" ? secretaryNav : adminNav;
  const isActive = (href: string, exact?: boolean) =>
    exact ? pathname===href : pathname===href || pathname.startsWith(href+"/");

  const specialtyEmoji = doctorSpecialty ? getSpecialtyIcon(doctorSpecialty) : "🩺";
  const roleColor = role==="doctor" ? "from-violet-600 to-indigo-600" : role==="secretary" ? "from-cyan-600 to-blue-700" : "from-indigo-600 to-blue-700";
  const showDoctorLogo = (role === "doctor" || role === "secretary") && doctorLogoUrl;

  return (
    <>
      {isOpen && <div className="mobile-only lg:hidden fixed inset-0 z-20 bg-black/60 backdrop-blur-sm" onClick={onClose} />}

      {/* `lg:static lg:translate-x-0` is a width-based fallback that always works even if
          device detection is unavailable; `desktop-static` additionally forces the same
          result on a real desktop even when its browser window is narrower than `lg`. */}
      <aside className={cn(
        "desktop-static fixed inset-y-0 z-30 flex w-[18rem] flex-col transition-transform duration-300 lg:static lg:translate-x-0",
        locale==="ar"
          ? cn("right-0", isOpen ? "translate-x-0" : "translate-x-full")
          : cn("left-0", isOpen ? "translate-x-0" : "-translate-x-full")
      )}
        style={{
          background: "linear-gradient(180deg, var(--bg-surface) 0%, var(--bg-root) 100%)",
          borderInlineEnd: "1px solid var(--border)",
          paddingBottom: role === "doctor" || role === "secretary" ? "5.75rem" : undefined,
        }}
      >

        {/* Logo */}
        <div className="flex items-center gap-3.5" style={{ borderBottom: "1px solid var(--border)", padding: "20px 18px" }}>
          {showDoctorLogo ? (
            <div className={cn("flex h-9 w-9 items-center justify-center rounded-xl text-white shadow-md text-base overflow-hidden", roleColor)}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={doctorLogoUrl!} alt="" className="h-full w-full object-cover" />
            </div>
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src="/branding/logo-opt1-cutout.webp"
              alt=""
              className="h-9 w-9 shrink-0 object-contain select-none"
              style={{ filter: "drop-shadow(0 4px 10px rgba(2, 132, 199, 0.24))" }}
            />
          )}
          <div>
            <p className="text-sm font-bold tracking-tight" style={{ color: "var(--text-1)" }}>{ar ? "طبيبي" : "Tabibee"}</p>
            <p className="text-xs mt-0.5" style={{ color: "var(--text-3)" }}>
              {role==="doctor" ? (ar ? "بوابة الطبيب" : "Doctor Portal")
                : role==="secretary" ? (ar ? "الاستقبال" : "Reception")
                : (ar ? "الإدارة" : "Admin")}
            </p>
          </div>
        </div>

        {/* Nav — one even list. Settings sit alone at the bottom. */}
        <nav className={`flex flex-1 flex-col gap-2 ${SCROLL_CONTAINER}`} style={{ padding: "16px 12px" }}>
          {navItems.flatMap((group) => group.items).filter((item) => !item.href.endsWith("/settings") && !item.href.endsWith("/account")).map(({ href, icon, label, exact, ...rest }) => {
            const badge = (rest as { badge?: number }).badge;
            return (
              <AppNavRow
                key={href}
                href={href}
                icon={icon}
                label={label}
                active={isActive(href, exact)}
                badge={badge}
                onClick={onClose}
              />
            );
          })}
          <ScrollSpacer variant="modal" />
        </nav>

        {navItems.flatMap((group) => group.items).filter((item) => item.href.endsWith("/settings") || item.href.endsWith("/account")).map(({ href, icon, label, exact }) => (
          <div key={href} style={{ borderTop: "1px solid var(--border)", padding: "12px" }}>
            <AppNavRow href={href} icon={icon} label={label} active={isActive(href, exact)} onClick={onClose} />
          </div>
        ))}
      </aside>
    </>
  );
}
