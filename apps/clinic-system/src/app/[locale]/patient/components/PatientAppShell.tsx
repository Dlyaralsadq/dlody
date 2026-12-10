"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Search, MapPin, Bookmark, User } from "lucide-react";
import { cn } from "@/lib/utils";
import ThemeToggle from "@/components/ui/ThemeToggle";
import AppNavRow from "@/components/layout/AppNavRow";

const HIDE_PATHS = ["/login", "/register", "/book/"];

export default function PatientAppShell() {
  const pathname = usePathname();
  const locale = pathname.match(/^\/(ar|en)\/patient/)?.[1] ?? "ar";
  const ar = locale === "ar";

  const base = `/${locale}/patient`;
  const hidden = HIDE_PATHS.some((p) => pathname.includes(`${base}${p}`));
  if (hidden) return null;

  const tabs = [
    { href: `${base}/updates`, icon: Home, label: ar ? "الرئيسية" : "Home" },
    { href: `${base}/explore`, icon: Search, label: ar ? "استكشاف" : "Explore" },
    { href: `${base}`, icon: MapPin, label: ar ? "الخريطة" : "Map", exact: true },
    { href: `${base}/saved`, icon: Bookmark, label: ar ? "محفوظ" : "Saved" },
    { href: `${base}/account`, icon: User, label: ar ? "حسابي" : "Profile" },
  ];

  const isActive = (href: string, exact?: boolean) =>
    exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <>
      {/* Mobile: bottom tab bar. `lg:hidden` is a width-based fallback that always
          works; `mobile-only` additionally hides it on a real desktop even when its
          window is narrower than `lg`. */}
      {/* Floating bottom tab bar — raised 12 px above screen edge */}
      <nav
        className="mobile-only lg:hidden fixed z-[9999] backdrop-blur-xl"
        style={{
          bottom: "calc(0.75rem + env(safe-area-inset-bottom, 0px))",
          left: "0.75rem",
          right: "0.75rem",
          borderRadius: "1.25rem",
          border: "1px solid var(--border)",
          background: "color-mix(in srgb, var(--bg-surface) 94%, transparent)",
          boxShadow: "var(--shadow-lg)",
        }}
      >
        <div className="mx-auto flex max-w-lg items-stretch justify-around px-2 pt-2 pb-3">
          {tabs.map(({ href, icon: Icon, label, exact }) => {
            const active = isActive(href, exact);
            return (
              <Link
                key={href}
                href={href}
                className="flex flex-1 flex-col items-center gap-0.5 py-1.5 rounded-xl transition"
                style={{ color: active ? "var(--text-1)" : "var(--text-3)" }}
              >
                <Icon
                  size={22}
                  strokeWidth={active ? 2.5 : 1.8}
                  className={active ? "text-sky-400" : undefined}
                />
                <span className={cn("text-[10px] font-medium", active && "text-sky-300")}>
                  {label}
                </span>
              </Link>
            );
          })}
        </div>
      </nav>

      {/* Desktop: fixed side rail — modern app shell rather than a stretched-out mobile nav.
          `hidden lg:flex` is the safe width-based fallback; `force-desktop-flex` additionally
          shows it on a real desktop even when its window is narrower than `lg`. */}
      <aside
        className={cn(
          "hidden lg:flex force-desktop-flex fixed inset-y-0 z-[9999] w-[18rem] flex-col",
          ar ? "right-0" : "left-0"
        )}
        style={{
          background: "var(--bg-surface)",
          [ar ? "borderLeft" : "borderRight"]: "1px solid var(--border)",
        }}
      >
        <div className="flex items-center gap-3.5" style={{ borderBottom: "1px solid var(--border)", padding: "20px 18px" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/branding/logo-opt1-cutout.webp"
            alt=""
            className="h-9 w-9 shrink-0 object-contain select-none"
            style={{ filter: "drop-shadow(0 4px 10px rgba(2, 132, 199, 0.24))" }}
          />
          <div>
            <p className="text-sm font-bold tracking-tight" style={{ color: "var(--text-1)" }}>{ar ? "طبيبي" : "Tabibee"}</p>
            <p className="text-xs mt-0.5" style={{ color: "var(--text-3)" }}>{ar ? "بوابة المريض" : "Patient Portal"}</p>
          </div>
        </div>

        <nav className="flex flex-1 flex-col gap-2" style={{ padding: "16px 12px" }}>
          {tabs.map(({ href, icon, label, exact }) => (
            <AppNavRow
              key={href}
              href={href}
              icon={icon}
              label={label}
              active={isActive(href, exact)}
            />
          ))}
        </nav>

        <div style={{ borderTop: "1px solid var(--border)", padding: "14px 16px" }}>
          <ThemeToggle locale={locale} />
        </div>
      </aside>
    </>
  );
}
