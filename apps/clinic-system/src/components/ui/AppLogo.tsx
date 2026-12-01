import { cn } from "@/lib/utils";

interface AppLogoProps {
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  accent?: "staff" | "patient";
  className?: string;
}

const sizes = {
  xs: "h-7 w-7 rounded-lg",
  sm: "h-9 w-9 rounded-xl",
  md: "h-14 w-14 rounded-2xl",
  lg: "h-20 w-20 rounded-[1.4rem]",
  xl: "h-24 w-24 rounded-[1.7rem]",
};

export default function AppLogo({ size = "md", accent = "staff", className }: AppLogoProps) {
  const glow =
    accent === "patient"
      ? "shadow-[0_8px_28px_rgba(34,211,238,0.32)] ring-1 ring-cyan-400/30"
      : "shadow-[0_8px_28px_rgba(14,165,233,0.34)] ring-1 ring-sky-400/30";

  return (
    <div
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center overflow-hidden bg-[#00061c]",
        sizes[size],
        glow,
        className
      )}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/branding/logo-icon.webp"
        alt=""
        className="h-full w-full object-cover select-none"
        draggable={false}
      />
    </div>
  );
}
