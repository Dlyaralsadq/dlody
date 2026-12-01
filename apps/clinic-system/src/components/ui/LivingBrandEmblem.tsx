import { cn } from "@/lib/utils";

interface LivingBrandEmblemProps {
  /** Preset scale for hero, waiting screen backdrop, auth side-panel, mobile auth header, or section */
  variant?: "hero" | "waiting-bg" | "auth-panel" | "auth-mobile" | "section";
  className?: string;
}

const VARIANT_SIZES = {
  hero: {
    wrap: "w-64 h-64 sm:w-80 sm:h-80 lg:w-[370px] lg:h-[370px]",
    img: "w-56 h-56 sm:w-72 sm:h-72 lg:w-[335px] lg:h-[335px]",
    ecg: "w-[320px] sm:w-[420px] lg:w-[470px]",
    shadow: "w-32 sm:w-44 h-5",
  },
  "waiting-bg": {
    wrap: "w-[300px] h-[300px] sm:w-[420px] sm:h-[420px] lg:w-[520px] lg:h-[520px]",
    img: "w-[260px] h-[260px] sm:w-[360px] sm:h-[360px] lg:w-[450px] lg:h-[450px]",
    ecg: "w-[440px] sm:w-[700px] lg:w-[980px]",
    shadow: "w-44 sm:w-64 h-7",
  },
  "auth-panel": {
    wrap: "w-44 h-44 lg:w-52 lg:h-52",
    img: "w-40 h-40 lg:w-48 lg:h-48",
    ecg: "w-[260px] lg:w-[310px]",
    shadow: "w-28 h-4",
  },
  "auth-mobile": {
    wrap: "w-28 h-28 sm:w-32 sm:h-32",
    img: "w-24 h-24 sm:w-28 sm:h-28",
    ecg: "w-[210px]",
    shadow: "w-20 h-3.5",
  },
  section: {
    wrap: "w-28 h-28 sm:w-32 sm:h-32",
    img: "w-24 h-24 sm:w-28 sm:h-28",
    ecg: "w-[220px]",
    shadow: "w-20 h-3.5",
  },
};

/**
 * Frameless, seamlessly blended 3D brand sculpture with living motion:
 * - Organic breathing ambient sky/turquoise aura (no boxes, no borders, no circles)
 * - Continuous edge-faded ECG light pulse wave behind the sculpture
 * - Smooth 3D levitation + synchronized dynamic floor shadow
 * - Subtle luminous micro-particles
 */
export default function LivingBrandEmblem({
  variant = "hero",
  className,
}: LivingBrandEmblemProps) {
  const sz = VARIANT_SIZES[variant];

  return (
    <div
      className={cn(
        "group relative inline-flex items-center justify-center select-none",
        sz.wrap,
        className
      )}
    >
      {/* 1. Soft Breathing Ambient Aura — melts seamlessly into any light or dark canvas */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-[-28%] rounded-full blur-3xl emblem-aura-breathe"
        style={{
          background:
            "radial-gradient(circle at 50% 48%, rgba(14, 165, 233, 0.28) 0%, rgba(6, 182, 212, 0.14) 38%, transparent 66%)",
        }}
      />

      {/* 2. Edge-Faded Travelling ECG Pulse Wave in Open Space (Zero frame/edges) */}
      <svg
        aria-hidden
        viewBox="0 0 400 90"
        fill="none"
        className={cn(
          "pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 opacity-75",
          sz.ecg
        )}
      >
        <defs>
          <linearGradient id={`ecgFade-${variant}`} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#0284c7" stopOpacity="0" />
            <stop offset="22%" stopColor="#0ea5e9" stopOpacity="0.45" />
            <stop offset="50%" stopColor="#06b6d4" stopOpacity="0.85" />
            <stop offset="78%" stopColor="#0ea5e9" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#0284c7" stopOpacity="0" />
          </linearGradient>
        </defs>
        {/* Base faint harmonic trace */}
        <path
          d="M 0 48 L 118 48 L 136 48 L 148 28 L 162 68 L 178 14 L 194 74 L 208 36 L 220 48 L 400 48"
          stroke={`url(#ecgFade-${variant})`}
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity="0.35"
        />
        {/* Animated traveling luminous pulse */}
        <path
          d="M 0 48 L 118 48 L 136 48 L 148 28 L 162 68 L 178 14 L 194 74 L 208 36 L 220 48 L 400 48"
          stroke={`url(#ecgFade-${variant})`}
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="emblem-ecg-flow"
        />
      </svg>

      {/* 3. Gentle Ambient Luminous Micro-Motes */}
      <span
        aria-hidden
        className="pointer-events-none absolute top-[16%] end-[18%] h-2 w-2 rounded-full bg-cyan-400/70 blur-[1px] emblem-spark-1"
      />
      <span
        aria-hidden
        className="pointer-events-none absolute bottom-[22%] start-[16%] h-1.5 w-1.5 rounded-full bg-sky-500/65 blur-[0.5px] emblem-spark-2"
      />
      <span
        aria-hidden
        className="pointer-events-none absolute top-[28%] start-[22%] h-1.5 w-1.5 rounded-full bg-teal-400/60 blur-[0.5px] emblem-spark-3"
      />

      {/* 4. Dynamic Grounding Shadow (contracts subtly as the 3D sculpture levitates) */}
      <div
        aria-hidden
        className={cn(
          "pointer-events-none absolute -bottom-1 left-1/2 -translate-x-1/2 rounded-full blur-md emblem-floor-shadow",
          sz.shadow
        )}
        style={{
          background:
            "radial-gradient(ellipse at center, rgba(3, 105, 161, 0.28) 0%, rgba(14, 165, 233, 0.08) 60%, transparent 100%)",
        }}
      />

      {/* 5. The 3D Sculpture — 100% Frameless, Unboxed, Zero-Gravity Levitation */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/branding/logo-opt1-cutout.webp"
        alt="Tabibee"
        draggable={false}
        className={cn(
          "relative z-10 object-contain select-none emblem-sculpture-float transition-transform duration-500 group-hover:scale-[1.05]",
          sz.img
        )}
        style={{
          filter:
            "drop-shadow(0 18px 28px rgba(3, 105, 161, 0.22)) drop-shadow(0 4px 10px rgba(6, 182, 212, 0.14))",
        }}
      />
    </div>
  );
}
