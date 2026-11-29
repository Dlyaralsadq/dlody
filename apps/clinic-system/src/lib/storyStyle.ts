import type { CSSProperties } from "react";

export type StoryStyle = {
  position: "top" | "center" | "bottom";
  textColor: string;
  captionBg: "none" | "dark" | "light" | "brand";
  size: "sm" | "md" | "lg";
  /** Index into STORY_GRADIENTS — only for text-only stories. */
  gradient?: number;
  /** Show a "book an appointment" button that opens the doctor's profile. */
  showBooking?: boolean;
};

export const DEFAULT_STORY_STYLE: StoryStyle = {
  position: "bottom",
  textColor: "#ffffff",
  captionBg: "none",
  size: "md",
  showBooking: false,
};

export const STORY_GRADIENTS = [
  "linear-gradient(160deg,#4f46e5 0%,#7c3aed 50%,#db2777 100%)",
  "linear-gradient(160deg,#0ea5e9 0%,#2563eb 55%,#1e1b4b 100%)",
  "linear-gradient(160deg,#10b981 0%,#0d9488 50%,#164e63 100%)",
  "linear-gradient(160deg,#f59e0b 0%,#ef4444 55%,#7f1d1d 100%)",
  "linear-gradient(160deg,#0f172a 0%,#1e293b 50%,#334155 100%)",
  "linear-gradient(160deg,#fda4af 0%,#f0abfc 50%,#a5b4fc 100%)",
];

export const STORY_TEXT_COLORS = ["#ffffff", "#0f172a", "#fde047", "#f472b6", "#5eead4", "#a5b4fc"];

export const STORY_TEXT_STORY_URL = "text";

export function parseStoryStyle(raw: string | null | undefined): StoryStyle {
  if (!raw) return DEFAULT_STORY_STYLE;
  try {
    return { ...DEFAULT_STORY_STYLE, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_STORY_STYLE;
  }
}

export function captionBoxStyle(s: StoryStyle): CSSProperties {
  const bg =
    s.captionBg === "dark" ? "rgba(0,0,0,.55)"
    : s.captionBg === "light" ? "rgba(255,255,255,.88)"
    : s.captionBg === "brand" ? "linear-gradient(135deg,#6366f1,#a855f7)"
    : "transparent";
  return {
    color: s.textColor,
    background: bg,
    padding: s.captionBg === "none" ? 0 : "0.5rem 0.9rem",
    borderRadius: 14,
    fontSize: s.size === "sm" ? 14 : s.size === "lg" ? 24 : 17,
    fontWeight: s.size === "lg" ? 800 : 600,
    textShadow: s.captionBg === "none" ? "0 2px 10px rgba(0,0,0,.55)" : undefined,
    lineHeight: 1.55,
  };
}
