"use client";

import type { CSSProperties } from "react";
import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/** Shared row surface. Inline padding survives the global padding reset. */
export const listRowStyle: CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: 12,
  width: "100%",
  padding: "12px 14px",
  borderRadius: 16,
  border: "1px solid var(--border)",
  background: "var(--bg-surface)",
  textAlign: "start",
};

export const listTileStyle: CSSProperties = {
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  width: 40,
  height: 40,
  borderRadius: 12,
  flexShrink: 0,
  background: "var(--bg-card-raised)",
  border: "1px solid var(--border)",
  color: "var(--text-2)",
  fontWeight: 700,
};

type Props = {
  icon: LucideIcon;
  label: string;
  active?: boolean;
  badge?: number;
  href?: string;
  onClick?: () => void;
};

/** One sidebar choice: a roomy row, icon tile, and a solid pill when it is current. */
export default function AppNavRow({ icon: Icon, label, active = false, badge, href, onClick }: Props) {
  const className = cn(
    "flex w-full items-center gap-3 rounded-2xl px-3 py-3 text-start transition-colors min-h-[60px]",
    !active && "hover:bg-[var(--bg-hover)]"
  );
  const style = active
    ? {
        background: "linear-gradient(180deg, #38bdf8 0%, #0284c7 100%)",
        color: "#fff",
        boxShadow: "0 10px 22px rgba(2, 132, 199, 0.28)",
        padding: "12px 14px",
      }
    : { color: "var(--text-2)", padding: "12px 14px" };

  const inner = (
    <>
      <span
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
        style={
          active
            ? { background: "rgba(255,255,255,0.18)", color: "#fff", borderRadius: "12px" }
            : {
                background: "var(--bg-card-raised)",
                border: "1px solid var(--border)",
                color: "var(--text-3)",
                borderRadius: "12px",
              }
        }
      >
        <Icon className="h-[18px] w-[18px]" strokeWidth={active ? 2.25 : 1.9} />
      </span>
      <span className="min-w-0 flex-1 text-[15px] font-semibold leading-snug">{label}</span>
      {badge && badge > 0 ? (
        <span
          className={cn(
            "flex h-6 min-w-6 items-center justify-center rounded-full px-1.5 text-xs font-bold",
            active ? "bg-white/25 text-white" : "bg-rose-500 text-white"
          )}
        >
          {badge > 9 ? "9+" : badge}
        </span>
      ) : null}
    </>
  );

  if (href) {
    return (
      <Link href={href} onClick={onClick} className={className} style={style}>
        {inner}
      </Link>
    );
  }

  return (
    <button type="button" onClick={onClick} className={className} style={style}>
      {inner}
    </button>
  );
}
