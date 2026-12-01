import { cn } from "@/lib/utils";

interface AppLogoProps {
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  accent?: "staff" | "patient";
  className?: string;
}

const sizes = {
  xs: "h-7 w-7",
  sm: "h-9 w-9",
  md: "h-14 w-14",
  lg: "h-20 w-20",
  xl: "h-24 w-24",
};

/**
 * Frameless 3D Brand Mark — blends directly into any header, sidebar, or card
 * without a square frame or border.
 */
export default function AppLogo({ size = "md", className }: AppLogoProps) {
  return (
    <div
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center select-none",
        sizes[size],
        className
      )}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/branding/logo-opt1-cutout.webp"
        alt=""
        className="h-full w-full object-contain select-none transition-transform duration-300 hover:scale-105"
        style={{
          filter: "drop-shadow(0 6px 14px rgba(2, 132, 199, 0.22))",
        }}
        draggable={false}
      />
    </div>
  );
}
