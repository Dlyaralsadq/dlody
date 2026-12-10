"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Volume2,
  VolumeX,
  Maximize2,
  Minimize2,
  Sun,
  Moon,
  FlaskConical,
  Users,
  Sparkles,
  BellRing,
} from "lucide-react";
import DoctorAvatar from "@/components/ui/DoctorAvatar";
import LivingBrandEmblem from "@/components/ui/LivingBrandEmblem";

interface Appointment {
  id: string;
  queueNumber: number | null;
  arrivalStatus: string;
  returnedFromTest?: boolean;
  holdReason?: string | null;
  patient: { name: string; nameAr: string | null };
  type: string;
}

interface RoomData {
  waiting: Appointment[];
  called?: Appointment | null;
  withDoctor?: Appointment | null;
  onHold?: Appointment[];
  done: Appointment[];
  pending: Appointment[];
  total: number;
}

let sharedAudioCtx: AudioContext | null = null;

function getUnlockedAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx || sharedAudioCtx.state === "closed") {
    sharedAudioCtx = new AudioCtx();
  }
  if (sharedAudioCtx.state === "suspended") {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

/**
 * Clear, loud, pleasant 3-chime hospital announcement tone with dynamics compression
 * so it projects clearly across clinic waiting rooms without harshness.
 */
function playHospitalChime() {
  try {
    const ctx = getUnlockedAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.setValueAtTime(-14, now);
    compressor.knee.setValueAtTime(18, now);
    compressor.ratio.setValueAtTime(4, now);
    compressor.attack.setValueAtTime(0.003, now);
    compressor.release.setValueAtTime(0.2, now);
    compressor.connect(ctx.destination);

    // Warm hospital triad: C5 -> E5 -> G5
    const notes = [
      { freq: 523.25, start: 0.0, dur: 0.42, peak: 0.48 },
      { freq: 659.25, start: 0.22, dur: 0.46, peak: 0.52 },
      { freq: 783.99, start: 0.46, dur: 0.78, peak: 0.56 },
    ];

    notes.forEach(({ freq, start, dur, peak }) => {
      const osc1 = ctx.createOscillator();
      const gain1 = ctx.createGain();
      osc1.type = "triangle";
      osc1.frequency.setValueAtTime(freq, now + start);
      gain1.gain.setValueAtTime(0.0001, now + start);
      gain1.gain.linearRampToValueAtTime(peak, now + start + 0.025);
      gain1.gain.exponentialRampToValueAtTime(0.0001, now + start + dur);
      osc1.connect(gain1);
      gain1.connect(compressor);
      osc1.start(now + start);
      osc1.stop(now + start + dur + 0.04);

      const osc2 = ctx.createOscillator();
      const gain2 = ctx.createGain();
      osc2.type = "sine";
      osc2.frequency.setValueAtTime(freq * 2, now + start);
      gain2.gain.setValueAtTime(0.0001, now + start);
      gain2.gain.linearRampToValueAtTime(peak * 0.22, now + start + 0.02);
      gain2.gain.exponentialRampToValueAtTime(0.0001, now + start + dur * 0.75);
      osc2.connect(gain2);
      gain2.connect(compressor);
      osc2.start(now + start);
      osc2.stop(now + start + dur);
    });
  } catch {
    /* audio blocked until first user interaction */
  }
}

function padQueue(n: number | null | undefined) {
  if (n == null) return "--";
  return n < 10 ? `0${n}` : String(n);
}

export default function WaitingRoomDisplay({
  roomData,
  doctor,
  locale,
}: {
  roomData: RoomData;
  doctor: any;
  locale: string;
  doctorId: string;
}) {
  const router = useRouter();
  const ar = locale === "ar";
  const [time, setTime] = useState<Date | null>(null);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [screenTheme, setScreenTheme] = useState<"light" | "dark">("dark");
  const audioUnlockedRef = useRef(false);

  // Sync initial theme from localStorage / document
  useEffect(() => {
    try {
      const saved = localStorage.getItem("waiting_screen_theme") as "light" | "dark" | null;
      if (saved === "light" || saved === "dark") {
        setScreenTheme(saved);
      } else {
        const docTheme = document.documentElement.getAttribute("data-theme");
        setScreenTheme(docTheme === "light" ? "light" : "dark");
      }
    } catch {
      /* ignore */
    }
  }, []);

  // Unlock Web Audio on first click/key anywhere on screen
  useEffect(() => {
    const unlock = () => {
      if (!audioUnlockedRef.current) {
        getUnlockedAudioContext();
        audioUnlockedRef.current = true;
      }
    };
    window.addEventListener("pointerdown", unlock, { passive: true });
    window.addEventListener("keydown", unlock, { passive: true });
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
  }, []);

  // Poll live queue every 2.5s
  useEffect(() => {
    const interval = setInterval(() => router.refresh(), 2500);
    return () => clearInterval(interval);
  }, [router]);

  // Live clock
  useEffect(() => {
    setTime(new Date());
    const tick = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(tick);
  }, []);

  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  const activeCalled = roomData.called;
  const activeWithDoc = roomData.withDoctor;
  const isCalling = Boolean(activeCalled);
  const currentActive = activeCalled ?? activeWithDoc ?? null;
  const onHold = roomData.onHold ?? [];
  const nextInLine = roomData.waiting[0] ?? null;

  // Ring immediately when a patient is in "called" state AND repeat every 5 seconds
  // until the patient enters the doctor's room (activeCalled clears).
  useEffect(() => {
    if (!activeCalled?.id || !soundEnabled) return;

    playHospitalChime();
    const repeatEvery5s = setInterval(() => {
      playHospitalChime();
    }, 5000);

    return () => clearInterval(repeatEvery5s);
  }, [activeCalled?.id, soundEnabled]);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  const toggleTheme = () => {
    const next = screenTheme === "light" ? "dark" : "light";
    setScreenTheme(next);
    try {
      localStorage.setItem("waiting_screen_theme", next);
    } catch {
      /* ignore */
    }
  };

  const timeStr = time
    ? time.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: true })
    : "--:--";
  const dateStr = time
    ? time.toLocaleDateString(ar ? "ar-IQ" : "en-US", {
        weekday: "long",
        month: "long",
        day: "numeric",
      })
    : "";

  const isLight = screenTheme === "light";

  /**
   * FULL-SCREEN COLOR TRANSFORMATION:
   * - When `isCalling` is TRUE (patient is being called to enter), the entire screen shifts
   *   into a vivid Emerald-Jade Call Alert atmosphere.
   * - As soon as the patient enters the doctor's room (`isCalling` becomes FALSE), the screen
   *   smoothly returns to its calm natural Obsidian-Midnight (Dark) or Pearl-Sky (Light) palette.
   */
  const canvasStyle = isCalling
    ? isLight
      ? {
          background:
            "radial-gradient(ellipse 72% 60% at 50% 42%, rgba(16, 185, 129, 0.30) 0%, rgba(209, 250, 229, 0.85) 52%, transparent 82%), linear-gradient(165deg, #c2f5df 0%, #e1fcef 48%, #bbf0d9 100%)",
        }
      : {
          background:
            "radial-gradient(ellipse 74% 62% at 50% 42%, rgba(16, 185, 129, 0.36) 0%, rgba(20, 184, 166, 0.16) 48%, transparent 78%), linear-gradient(165deg, #03221a 0%, #063b2d 48%, #04281f 100%)",
        }
    : isLight
      ? {
          background:
            "radial-gradient(ellipse 56% 48% at 50% 38%, rgba(56, 189, 248, 0.15) 0%, transparent 72%), linear-gradient(180deg, #f8fbff 0%, #eef5fc 52%, #f5f9ff 100%)",
        }
      : {
          background:
            "radial-gradient(ellipse 54% 46% at 50% 40%, rgba(14, 165, 233, 0.15) 0%, transparent 70%), linear-gradient(180deg, #070a12 0%, #0b1120 52%, #070a14 100%)",
        };

  const glassSurface = isCalling
    ? isLight
      ? "rgba(255, 255, 255, 0.80)"
      : "rgba(5, 42, 33, 0.72)"
    : isLight
      ? "rgba(255, 255, 255, 0.84)"
      : "rgba(14, 20, 35, 0.76)";

  const glassElevated = isCalling
    ? isLight
      ? "rgba(255, 255, 255, 0.94)"
      : "rgba(6, 52, 40, 0.86)"
    : isLight
      ? "rgba(255, 255, 255, 0.92)"
      : "rgba(16, 23, 40, 0.86)";

  const glassSubtle = isCalling
    ? isLight
      ? "rgba(16, 185, 129, 0.09)"
      : "rgba(16, 185, 129, 0.12)"
    : isLight
      ? "rgba(15, 23, 42, 0.035)"
      : "rgba(255, 255, 255, 0.05)";

  const borderCol = isCalling
    ? isLight
      ? "rgba(5, 150, 105, 0.30)"
      : "rgba(52, 211, 153, 0.35)"
    : isLight
      ? "rgba(15, 23, 42, 0.08)"
      : "rgba(255, 255, 255, 0.09)";

  const textPrimary = isLight ? "#0f172a" : "#f8fafc";
  const textSecondary = isCalling
    ? isLight
      ? "#065f46"
      : "#a7f3d0"
    : isLight
      ? "#475569"
      : "#94a3b8";

  return (
    <div
      className={`relative min-h-screen flex flex-col justify-between overflow-hidden select-none transition-all duration-700 ${
        isLight ? "" : "theme-fixed-dark"
      }`}
      style={{ ...canvasStyle, color: textPrimary }}
      dir={ar ? "rtl" : "ltr"}
    >
      {/* Pulsing Full-Perimeter Glow Ring During Active Call */}
      {isCalling && (
        <div
          aria-hidden
          className="pointer-events-none fixed inset-0 z-0 animate-pulse"
          style={{
            boxShadow: isLight
              ? "inset 0 0 90px rgba(16, 185, 129, 0.28)"
              : "inset 0 0 110px rgba(16, 185, 129, 0.34)",
          }}
        />
      )}

      {/* ════════════════════════════════════════════════════════════
          ANIMATED LIVING 3D LOGO IN THE BACKGROUND
          Levitating 3D heart/infinity + live travelling ECG wave + breathing aura
      ════════════════════════════════════════════════════════════ */}
      <div
        className="pointer-events-none fixed inset-0 z-0 flex items-center justify-center overflow-hidden transition-all duration-700"
        style={{
          opacity: currentActive ? (isLight ? 0.22 : 0.28) : 0.96,
          transform: currentActive ? "translateY(-4%)" : "translateY(-6%)",
          filter: isCalling ? "hue-rotate(-28deg) saturate(1.15)" : "none",
        }}
        aria-hidden
      >
        <LivingBrandEmblem variant="waiting-bg" />
      </div>

      {/* ════════════════════════════════════════════════════════════
          TIER 1 — FLOATING PANORAMIC TOP HEADER BAR
      ════════════════════════════════════════════════════════════ */}
      <header className="relative z-10 px-4 sm:px-8 pt-4 sm:pt-5">
        <div
          className="mx-auto max-w-[1680px] flex items-center justify-between gap-4 px-5 sm:px-7 h-18 sm:h-20 rounded-2xl backdrop-blur-2xl transition-all duration-700"
          style={{
            background: glassSurface,
            border: `1px solid ${borderCol}`,
            boxShadow: isLight
              ? "0 10px 30px rgba(15, 23, 42, 0.05)"
              : "0 12px 34px rgba(0, 0, 0, 0.35)",
          }}
        >
          {/* Doctor Identity */}
          <div className="flex items-center gap-3.5 min-w-0">
            <DoctorAvatar
              logoUrl={doctor.logoUrl}
              specialtyId={doctor.specialtyId ?? doctor.specialty?.id}
              size="lg"
              className="h-12 w-12 rounded-2xl shrink-0"
            />
            <div className="min-w-0">
              <h1
                className="text-base sm:text-xl font-black tracking-tight truncate"
                style={{ color: textPrimary }}
              >
                {ar ? doctor.nameAr : doctor.name}
              </h1>
              <p
                className={`text-xs sm:text-sm font-bold truncate ${
                  isCalling ? "text-emerald-500" : "text-sky-500"
                }`}
              >
                {ar ? doctor.specialty?.nameAr : doctor.specialty?.name}
              </p>
            </div>
          </div>

          {/* Center Brand Signature / Live Call Pill */}
          <div className="hidden lg:flex items-center gap-2.5">
            {isCalling ? (
              <div className="inline-flex items-center gap-2 rounded-full bg-emerald-500 px-4 py-1.5 text-white shadow-lg shadow-emerald-500/30 animate-pulse">
                <BellRing className="h-4 w-4" />
                <span className="text-xs font-black tracking-wide">
                  {ar ? "جاري نداء المراجع الآن" : "Calling Patient Now"}
                </span>
              </div>
            ) : (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/branding/logo-opt1-cutout.webp"
                  alt="Tabibee"
                  draggable={false}
                  className="h-9 w-9 object-contain"
                />
                <div className="flex flex-col">
                  <span className="text-sm font-black tracking-tight leading-none" style={{ color: textPrimary }}>
                    {ar ? "طبيبي" : "Tabibee"}
                  </span>
                  <span className="text-[10px] font-semibold text-sky-500 mt-0.5">
                    {ar ? "شاشة الانتظار الذكية" : "Smart Waiting Display"}
                  </span>
                </div>
              </>
            )}
          </div>

          {/* Active Clinic Delay Notice (if set today) */}
          {(() => {
            const sToday = new Date();
            sToday.setHours(0, 0, 0, 0);
            const activeDelay =
              doctor?.delayUpdatedAt && new Date(doctor.delayUpdatedAt) >= sToday
                ? (doctor.delayMinutes ?? 0)
                : 0;
            if (activeDelay <= 0) return null;
            return (
              <div className="hidden md:flex items-center gap-2 rounded-2xl border border-amber-500/40 bg-amber-500/15 px-4 py-2 text-xs font-bold text-amber-400">
                <BellRing className="h-4 w-4 animate-pulse shrink-0" />
                <span>
                  {ar
                    ? `تنويه من العيادة: تأخير طارئ بمقدار ${activeDelay} دقيقة${doctor?.delayNote ? ` (${doctor.delayNote})` : ""} — نعتذر عن التأخير`
                    : `Clinic Notice: +${activeDelay} min emergency delay${doctor?.delayNote ? ` (${doctor.delayNote})` : ""}`}
                </span>
              </div>
            );
          })()}

          {/* Live Clock & Display Controls */}
          <div className="flex items-center gap-3 sm:gap-4">
            <div className="text-end">
              <p
                className="text-xl sm:text-2xl font-black tabular-nums tracking-tight leading-none"
                style={{ color: textPrimary }}
                dir="ltr"
              >
                {timeStr}
              </p>
              <p className="text-[11px] font-semibold mt-1" style={{ color: textSecondary }}>
                {dateStr}
              </p>
            </div>

            <div
              className="flex items-center gap-1.5 ps-3"
              style={{ borderInlineStart: `1px solid ${borderCol}` }}
            >
              <button
                type="button"
                onClick={() => {
                  const next = !soundEnabled;
                  setSoundEnabled(next);
                  if (next) playHospitalChime();
                }}
                title={ar ? "صوت التنبيه" : "Alert Chime"}
                className="flex h-9 w-9 items-center justify-center rounded-xl transition hover:scale-105"
                style={{
                  background: soundEnabled ? "rgba(16, 185, 129, 0.16)" : glassSubtle,
                  color: soundEnabled ? "#10b981" : textSecondary,
                  border: `1px solid ${soundEnabled ? "rgba(16, 185, 129, 0.35)" : borderCol}`,
                }}
              >
                {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
              </button>

              <button
                type="button"
                onClick={toggleTheme}
                title={ar ? "تبديل الثيم" : "Switch Theme"}
                className="flex h-9 w-9 items-center justify-center rounded-xl transition hover:scale-105"
                style={{
                  background: glassSubtle,
                  color: textPrimary,
                  border: `1px solid ${borderCol}`,
                }}
              >
                {isLight ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4 text-amber-300" />}
              </button>

              <button
                type="button"
                onClick={toggleFullscreen}
                title={ar ? "ملء الشاشة" : "Fullscreen"}
                className="hidden sm:flex h-9 w-9 items-center justify-center rounded-xl transition hover:scale-105"
                style={{
                  background: glassSubtle,
                  color: textPrimary,
                  border: `1px solid ${borderCol}`,
                }}
              >
                {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* ════════════════════════════════════════════════════════════
          TIER 2 — CENTER PANORAMIC STAGE (Current Call / Active Consultation)
      ════════════════════════════════════════════════════════════ */}
      <main className="relative z-10 flex-1 flex items-center justify-center px-4 sm:px-8 py-5">
        {currentActive ? (
          <div
            className="w-full max-w-5xl rounded-[2.25rem] backdrop-blur-xl px-6 py-7 sm:px-10 sm:py-9 transition-all duration-700"
            style={{
              background: glassElevated,
              border: isCalling
                ? "2px solid #10b981"
                : `1px solid ${borderCol}`,
              boxShadow: isCalling
                ? "0 28px 72px rgba(16, 185, 129, 0.30)"
                : isLight
                  ? "0 20px 50px rgba(15, 23, 42, 0.08)"
                  : "0 24px 60px rgba(0, 0, 0, 0.45)",
            }}
          >
            <div className="flex flex-col md:flex-row items-center justify-between gap-6 md:gap-10">
              {/* Queue Ticket Number Medallion */}
              <div className="flex flex-col items-center justify-center shrink-0">
                <span
                  className="text-[11px] font-extrabold uppercase tracking-wider mb-2"
                  style={{ color: isCalling ? "#10b981" : textSecondary }}
                >
                  {isCalling
                    ? ar ? "رقم النداء" : "Calling Ticket"
                    : ar ? "الدور الحالي" : "Current Ticket"}
                </span>
                <div
                  dir="ltr"
                  className={`flex h-28 min-w-[7.5rem] sm:h-34 sm:min-w-[9rem] px-5 items-center justify-center rounded-3xl text-5xl sm:text-7xl font-black tabular-nums leading-none transition-all duration-700 ${
                    isCalling ? "animate-pulse" : ""
                  }`}
                  style={{
                    background: isCalling
                      ? "linear-gradient(135deg, #059669 0%, #10b981 55%, #14b8a6 100%)"
                      : isLight
                        ? "rgba(2, 132, 199, 0.10)"
                        : "rgba(14, 165, 233, 0.16)",
                    color: isCalling ? "#ffffff" : "#0ea5e9",
                    boxShadow: isCalling
                      ? "0 18px 40px rgba(16, 185, 129, 0.40)"
                      : "none",
                  }}
                >
                  {padQueue(currentActive.queueNumber)}
                </div>
              </div>

              {/* Vertical Divider on Desktop */}
              <div
                className="hidden md:block w-px self-stretch my-2"
                style={{ background: borderCol }}
              />

              {/* Patient Name & Status */}
              <div className="flex-1 min-w-0 text-center md:text-start">
                <div
                  className="inline-flex items-center gap-2 rounded-full px-4 py-1.5 mb-3 transition-colors duration-700"
                  style={{
                    background: isCalling
                      ? "rgba(16, 185, 129, 0.18)"
                      : "rgba(14, 165, 233, 0.14)",
                  }}
                >
                  <span className="relative flex h-2.5 w-2.5">
                    {isCalling && (
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-80" />
                    )}
                    <span
                      className={`relative inline-flex rounded-full h-2.5 w-2.5 ${
                        isCalling ? "bg-emerald-500" : "bg-sky-500"
                      }`}
                    />
                  </span>
                  <span
                    className={`text-xs sm:text-sm font-extrabold ${
                      isCalling ? "text-emerald-500" : "text-sky-500"
                    }`}
                  >
                    {isCalling
                      ? ar
                        ? "نداء الآن — تفضّل بالدخول إلى حجرة الطبيب"
                        : "Now Calling — Please Enter Doctor's Room"
                      : ar
                        ? "المراجع الحالي داخل حجرة الطبيب"
                        : "Currently Inside Doctor's Room"}
                  </span>
                </div>

                <h2
                  className="text-3xl sm:text-5xl font-black tracking-tight leading-tight break-words"
                  style={{ color: textPrimary }}
                >
                  {currentActive.patient.name}
                </h2>
                {currentActive.holdReason && currentActive.arrivalStatus !== "on_hold" && (
                  <p className="mt-2 text-base sm:text-lg font-extrabold text-cyan-500">
                    {ar ? `رؤية الفحص · ${currentActive.holdReason}` : `Exam result · ${currentActive.holdReason}`}
                  </p>
                )}

                {currentActive.patient.nameAr &&
                  currentActive.patient.nameAr !== currentActive.patient.name && (
                    <p
                      className="text-lg sm:text-xl font-bold mt-1"
                      style={{ color: textSecondary }}
                    >
                      {currentActive.patient.nameAr}
                    </p>
                  )}
              </div>

              {/* Up-Next Mini Preview Pod */}
              {nextInLine && (
                <div
                  className="shrink-0 rounded-2xl px-5 py-4 text-center md:text-start min-w-[180px]"
                  style={{
                    background: glassSubtle,
                    border: `1px solid ${borderCol}`,
                  }}
                >
                  <p className="text-[11px] font-bold mb-1" style={{ color: textSecondary }}>
                    {ar ? "المستعد التالي" : "Up Next"}
                  </p>
                  <p
                    className={`text-lg font-black tabular-nums ${
                      isCalling ? "text-emerald-500" : "text-sky-500"
                    }`}
                    dir="ltr"
                  >
                    #{padQueue(nextInLine.queueNumber)}
                  </p>
                  <p
                    className="text-sm font-bold truncate max-w-[180px] mt-0.5"
                    style={{ color: textPrimary }}
                  >
                    {nextInLine.patient.name}
                  </p>
                </div>
              )}
            </div>
          </div>
        ) : (
          /* Open Airy Idle Stage — Lets the Living Animated Background Logo Take Spotlight */
          <div className="flex flex-col items-center justify-end text-center pt-56 sm:pt-72">
            <div
              className="rounded-3xl backdrop-blur-xl px-8 py-5 max-w-xl"
              style={{
                background: glassSurface,
                border: `1px solid ${borderCol}`,
              }}
            >
              <p className="inline-flex items-center gap-1.5 text-xs font-extrabold text-sky-500 mb-1">
                <Sparkles className="h-3.5 w-3.5" />
                {ar ? "العيادة جاهزة لاستقبالكم" : "Clinic Ready to Welcome You"}
              </p>
              <p className="text-sm sm:text-base font-semibold" style={{ color: textPrimary }}>
                {ar
                  ? "سيظهر رقم الدور واسم المراجع هنا مع تنبيه صوتي وتغيّر لون الشاشة فور النداء"
                  : "Ticket number and name will appear here with a chime and visual alert when called"}
              </p>
            </div>
          </div>
        )}
      </main>

      {/* ════════════════════════════════════════════════════════════
          TIER 3 — BOTTOM HORIZONTAL QUEUE RIBBON / DOCK
      ════════════════════════════════════════════════════════════ */}
      <section className="relative z-10 px-4 sm:px-8 pb-4 sm:pb-6">
        <div
          className="mx-auto max-w-[1680px] rounded-3xl backdrop-blur-2xl px-5 sm:px-7 py-4 sm:py-5 transition-all duration-700"
          style={{
            background: glassSurface,
            border: `1px solid ${borderCol}`,
            boxShadow: isLight
              ? "0 12px 32px rgba(15, 23, 42, 0.05)"
              : "0 16px 40px rgba(0, 0, 0, 0.38)",
          }}
        >
          {/* Dock Header + On-Hold External Test Strip */}
          <div className="flex flex-wrap items-center justify-between gap-3 mb-3.5">
            <div className="flex items-center gap-2.5">
              <Users className={`h-4 w-4 ${isCalling ? "text-emerald-500" : "text-sky-500"}`} />
              <h3 className="text-sm sm:text-base font-black" style={{ color: textPrimary }}>
                {ar ? "طابور الانتظار القادم" : "Upcoming Waiting Queue"}
              </h3>
              <span
                className="rounded-full px-2.5 py-0.5 text-xs font-extrabold tabular-nums"
                style={{
                  background: isCalling
                    ? "rgba(16, 185, 129, 0.16)"
                    : "rgba(14, 165, 233, 0.15)",
                  color: isCalling ? "#10b981" : "#0ea5e9",
                }}
              >
                {roomData.waiting.length}
              </span>
            </div>

            {/* External Lab / X-Ray Priority Kept Pills */}
            {onHold.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-amber-500">
                  <FlaskConical className="h-3.5 w-3.5" />
                  {ar ? "في الفحص الخارجي:" : "In External Test:"}
                </span>
                {onHold.map((apt) => (
                  <span
                    key={apt.id}
                    className="inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1 text-xs font-bold"
                    style={{
                      background: "rgba(48, 176, 248, 0.12)",
                      border: "1px solid rgba(48, 176, 248, 0.26)",
                      color: textPrimary,
                    }}
                  >
                    <strong className="text-amber-500 tabular-nums" dir="ltr">
                      #{padQueue(apt.queueNumber)}
                    </strong>
                    {apt.patient.name}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Horizontal Queue Cards Grid */}
          {roomData.waiting.length === 0 ? (
            <div
              className="rounded-2xl py-5 text-center text-sm font-semibold"
              style={{ background: glassSubtle, color: textSecondary }}
            >
              {ar
                ? "لا يوجد مراجعون في الانتظار حالياً — نتمنى للجميع دوام الصحة والعافية"
                : "No patients currently waiting — wishing everyone good health"}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-6 gap-3">
              {roomData.waiting.slice(0, 12).map((apt, idx) => {
                const isNext = idx === 0;
                const isReturning = Boolean(apt.returnedFromTest);
                const examReview = Boolean(apt.holdReason) && apt.arrivalStatus !== "on_hold";
                return (
                  <div
                    key={apt.id}
                    className="flex items-center gap-3 rounded-2xl px-3.5 py-3 transition"
                    style={{
                      background: examReview
                        ? "rgba(34, 211, 238, 0.14)"
                        : isReturning
                        ? "rgba(16, 185, 129, 0.13)"
                        : isNext
                          ? isLight
                            ? "rgba(2, 132, 199, 0.08)"
                            : "rgba(14, 165, 233, 0.14)"
                          : glassSubtle,
                      border: examReview
                        ? "1px solid rgba(34, 211, 238, 0.45)"
                        : isReturning
                        ? "1px solid rgba(16, 185, 129, 0.36)"
                        : isNext
                          ? "1px solid rgba(14, 165, 233, 0.36)"
                          : `1px solid ${borderCol}`,
                    }}
                  >
                    <span
                      dir="ltr"
                      className="flex h-10 min-w-[2.6rem] px-2 shrink-0 items-center justify-center rounded-xl text-sm font-black tabular-nums"
                      style={{
                        background: isReturning
                          ? "linear-gradient(135deg, #059669, #10b981)"
                          : isNext
                            ? "linear-gradient(135deg, #0284c7, #06b6d4)"
                            : isLight
                              ? "rgba(15, 23, 42, 0.06)"
                              : "rgba(255, 255, 255, 0.07)",
                        color: isReturning || isNext ? "#ffffff" : textPrimary,
                      }}
                    >
                      {padQueue(apt.queueNumber)}
                    </span>

                    <div className="min-w-0 flex-1">
                      <p
                        className="text-sm font-extrabold truncate"
                        style={{ color: textPrimary }}
                      >
                        {apt.patient.name}
                      </p>
                      <p
                        className={`text-[10px] font-bold truncate ${
                          examReview
                            ? "text-cyan-500"
                            : isReturning
                            ? "text-emerald-500"
                            : isNext
                              ? "text-sky-500"
                              : ""
                        }`}
                        style={!examReview && !isReturning && !isNext ? { color: textSecondary } : undefined}
                      >
                        {examReview
                          ? ar
                            ? `رؤية الفحص · ${apt.holdReason}`
                            : `Exam result · ${apt.holdReason}`
                          : isReturning
                          ? ar
                            ? "أولوية بعد الفحص"
                            : "Priority After Test"
                          : isNext
                            ? ar
                              ? "الدور التالي"
                              : "Up Next"
                            : ar
                              ? `بالانتظار (${idx + 1})`
                              : `Waiting (${idx + 1})`}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
