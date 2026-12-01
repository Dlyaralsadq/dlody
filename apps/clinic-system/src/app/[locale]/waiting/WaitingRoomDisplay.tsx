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
} from "lucide-react";
import DoctorAvatar from "@/components/ui/DoctorAvatar";

interface Appointment {
  id: string;
  queueNumber: number | null;
  arrivalStatus: string;
  returnedFromTest?: boolean;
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

    // Classic warm hospital triad: C5 -> E5 -> G5 (with subtle octave shimmer)
    const notes = [
      { freq: 523.25, start: 0.0, dur: 0.42, peak: 0.48 },
      { freq: 659.25, start: 0.22, dur: 0.46, peak: 0.52 },
      { freq: 783.99, start: 0.46, dur: 0.78, peak: 0.56 },
    ];

    notes.forEach(({ freq, start, dur, peak }) => {
      // Fundamental tone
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

      // Soft upper harmonic for speaker clarity on TVs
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
  const [screenTheme, setScreenTheme] = useState<"light" | "dark">("light");
  const audioUnlockedRef = useRef(false);

  // Sync initial theme from document / localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem("waiting_screen_theme") as "light" | "dark" | null;
      if (saved === "light" || saved === "dark") {
        setScreenTheme(saved);
      } else {
        const docTheme = document.documentElement.getAttribute("data-theme");
        setScreenTheme(docTheme === "dark" ? "dark" : "light");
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
  const onHold = roomData.onHold ?? [];
  const nextInLine = roomData.waiting[0] ?? null;

  // Ring immediately when a patient is in "called" state AND repeat every 5 seconds
  // until the patient enters the doctor's room (activeCalled becomes null/undefined).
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

  // Clean, minimalist, global design tokens
  const bgCanvas = isLight ? "#eef5fc" : "#070c18";
  const surface = isLight ? "rgba(255, 255, 255, 0.88)" : "rgba(13, 20, 38, 0.84)";
  const surfaceSubtle = isLight ? "#f5f9ff" : "rgba(255, 255, 255, 0.035)";
  const borderCol = isLight ? "rgba(2, 105, 180, 0.11)" : "rgba(148, 163, 184, 0.10)";
  const textPrimary = isLight ? "#0f172a" : "#f8fafc";
  const textSecondary = isLight ? "#475569" : "#94a3b8";
  const textMuted = isLight ? "#64748b" : "#64748b";
  const cardShadow = isLight
    ? "0 12px 36px rgba(2, 84, 160, 0.06), 0 1px 3px rgba(15, 23, 42, 0.03)"
    : "0 16px 44px rgba(0, 0, 0, 0.35)";

  return (
    <div
      className={`relative min-h-screen flex flex-col overflow-hidden select-none transition-colors duration-300 ${
        isLight ? "" : "theme-fixed-dark"
      }`}
      style={{ background: bgCanvas, color: textPrimary }}
      dir={ar ? "rtl" : "ltr"}
    >
      {/* ════════════════════════════════════════════════════════════
          SUBTLE HARMONIOUS BACKGROUND WATERMARK & AMBIENT LIGHT
      ════════════════════════════════════════════════════════════ */}
      <div
        className="fixed inset-0 pointer-events-none z-0 flex items-center justify-center overflow-hidden"
        aria-hidden
      >
        <div
          className="absolute -top-40 left-1/2 -translate-x-1/2 w-[900px] h-[420px] rounded-full blur-[130px]"
          style={{
            background: isLight
              ? "radial-gradient(circle, rgba(14, 165, 233, 0.14) 0%, transparent 72%)"
              : "radial-gradient(circle, rgba(14, 165, 233, 0.12) 0%, transparent 72%)",
          }}
        />
        {/* Frameless 3D Brand Emblem Integrated Quietly into the Screen Backdrop */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/branding/logo-opt1-cutout.webp"
          alt=""
          draggable={false}
          className="w-[46vmin] h-[46vmin] max-w-[440px] max-h-[440px] object-contain"
          style={{
            opacity: isLight ? 0.06 : 0.055,
          }}
        />
      </div>

      {/* ════════════════════════════════════════════════════════════
          MINIMALIST TOP BAR
      ════════════════════════════════════════════════════════════ */}
      <header
        className="relative z-10 flex items-center justify-between gap-4 px-6 sm:px-10 h-20 backdrop-blur-xl"
        style={{
          background: isLight ? "rgba(255, 255, 255, 0.82)" : "rgba(9, 15, 30, 0.78)",
          borderBottom: `1px solid ${borderCol}`,
        }}
      >
        {/* Clinic / Doctor Identity */}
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
            <p className="text-xs sm:text-sm font-semibold text-sky-600 truncate">
              {ar ? doctor.specialty?.nameAr : doctor.specialty?.name}
            </p>
          </div>
        </div>

        {/* Center Minimal Brand Signature */}
        <div className="hidden lg:flex items-center gap-2.5 opacity-90">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/branding/logo-opt1-cutout.webp"
            alt="Tabibee"
            draggable={false}
            className="h-8 w-8 object-contain"
          />
          <span className="text-sm font-black tracking-tight" style={{ color: textPrimary }}>
            {ar ? "طبيبي" : "Tabibee"}
          </span>
        </div>

        {/* Clock & Clean Controls */}
        <div className="flex items-center gap-4">
          <div className="text-end">
            <p
              className="text-xl sm:text-2xl font-black tabular-nums tracking-tight leading-none"
              style={{ color: textPrimary }}
              dir="ltr"
            >
              {timeStr}
            </p>
            <p className="text-[11px] font-medium mt-1" style={{ color: textSecondary }}>
              {dateStr}
            </p>
          </div>

          <div
            className="hidden sm:flex items-center gap-1.5 ps-3"
            style={{ borderInlineStart: `1px solid ${borderCol}` }}
          >
            <button
              type="button"
              onClick={() => {
                const next = !soundEnabled;
                setSoundEnabled(next);
                if (next) playHospitalChime();
              }}
              title={ar ? "صوت النداء" : "Call Sound"}
              className="flex h-9 w-9 items-center justify-center rounded-xl transition"
              style={{
                background: soundEnabled ? "rgba(2, 132, 199, 0.12)" : surfaceSubtle,
                color: soundEnabled ? "#0284c7" : textMuted,
                border: `1px solid ${soundEnabled ? "rgba(2, 132, 199, 0.25)" : borderCol}`,
              }}
            >
              {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              title={ar ? "تغيير المظهر" : "Toggle Theme"}
              className="flex h-9 w-9 items-center justify-center rounded-xl transition"
              style={{
                background: surfaceSubtle,
                color: textSecondary,
                border: `1px solid ${borderCol}`,
              }}
            >
              {isLight ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={toggleFullscreen}
              title={ar ? "ملء الشاشة" : "Fullscreen"}
              className="flex h-9 w-9 items-center justify-center rounded-xl transition"
              style={{
                background: surfaceSubtle,
                color: textSecondary,
                border: `1px solid ${borderCol}`,
              }}
            >
              {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </header>

      {/* ════════════════════════════════════════════════════════════
          CLEAN, MINIMALIST 2-COLUMN WORKSPACE
      ════════════════════════════════════════════════════════════ */}
      <main className="relative z-10 flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 p-6 sm:px-10 sm:py-7 max-w-[1600px] w-full mx-auto items-stretch">
        {/* ── MAIN DISPLAY CARD (7 Cols) ── */}
        <section className="lg:col-span-7 flex flex-col">
          <div
            className="relative flex-1 flex flex-col justify-between rounded-3xl backdrop-blur-xl overflow-hidden transition-all duration-300"
            style={{
              background: surface,
              border: activeCalled
                ? "2px solid #0284c7"
                : `1px solid ${borderCol}`,
              boxShadow: activeCalled
                ? "0 20px 50px rgba(2, 132, 199, 0.14)"
                : cardShadow,
            }}
          >
            {/* Top Status Strip */}
            <div
              className="flex items-center justify-between px-7 h-16"
              style={{ borderBottom: `1px solid ${borderCol}` }}
            >
              {activeCalled ? (
                <div className="inline-flex items-center gap-2.5">
                  <span className="relative flex h-2.5 w-2.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-sky-400 opacity-75" />
                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-sky-500" />
                  </span>
                  <span className="text-sm font-extrabold text-sky-600">
                    {ar ? "نداء الآن — تفضّل بالدخول إلى غرفة الطبيب" : "Now Calling — Please Enter Room"}
                  </span>
                </div>
              ) : activeWithDoc ? (
                <div className="inline-flex items-center gap-2.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                  <span className="text-sm font-bold" style={{ color: textSecondary }}>
                    {ar ? "المراجع الحالي داخل غرفة الكشف" : "Currently in Consultation"}
                  </span>
                </div>
              ) : (
                <div className="inline-flex items-center gap-2.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                  <span className="text-sm font-bold" style={{ color: textSecondary }}>
                    {ar ? "حالة العيادة" : "Clinic Status"}
                  </span>
                </div>
              )}

              {(activeCalled || activeWithDoc) && (
                <span
                  className="text-xs font-semibold px-3 py-1 rounded-full"
                  style={{ background: surfaceSubtle, color: textSecondary }}
                >
                  {ar ? "غرفة الكشف" : "Consultation Room"}
                </span>
              )}
            </div>

            {/* Center Focal Area — Pure Swiss Typographic Simplicity */}
            {activeCalled || activeWithDoc ? (
              <div className="flex-1 flex flex-col items-center justify-center px-8 py-10 text-center">
                {/* Clean Number Badge */}
                <span
                  className="text-xs font-bold tracking-wider uppercase mb-2"
                  style={{ color: textMuted }}
                >
                  {activeCalled
                    ? ar ? "رقم النداء" : "Calling Number"
                    : ar ? "الدور الحالي" : "Current Number"}
                </span>

                <div
                  className="text-6xl sm:text-7xl xl:text-[5.25rem] font-black tabular-nums leading-none tracking-tight"
                  style={{ color: activeCalled ? "#0284c7" : textPrimary }}
                  dir="ltr"
                >
                  {padQueue((activeCalled ?? activeWithDoc)?.queueNumber)}
                </div>

                {/* Minimal Hairline */}
                <div
                  className="my-6 h-px w-16"
                  style={{ background: borderCol }}
                />

                {/* Harmonized Patient Name */}
                <h2
                  className="text-2xl sm:text-4xl xl:text-[2.5rem] font-extrabold tracking-tight leading-snug max-w-xl break-words"
                  style={{ color: textPrimary }}
                >
                  {(activeCalled ?? activeWithDoc)?.patient.name}
                </h2>

                {(activeCalled ?? activeWithDoc)?.patient.nameAr &&
                  (activeCalled ?? activeWithDoc)?.patient.nameAr !==
                    (activeCalled ?? activeWithDoc)?.patient.name && (
                    <p
                      className="text-lg font-semibold mt-1.5"
                      style={{ color: textSecondary }}
                    >
                      {(activeCalled ?? activeWithDoc)?.patient.nameAr}
                    </p>
                  )}
              </div>
            ) : (
              /* Idle / Ready State */
              <div className="flex-1 flex flex-col items-center justify-center px-8 py-12 text-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/branding/logo-opt1-cutout.webp"
                  alt="Tabibee"
                  draggable={false}
                  className="h-24 w-24 sm:h-28 sm:w-28 object-contain mb-5 emblem-sculpture-float"
                />
                <h2
                  className="text-2xl sm:text-3xl font-extrabold tracking-tight"
                  style={{ color: textPrimary }}
                >
                  {ar ? "العيادة جاهزة لاستقبالكم" : "Clinic Ready to Welcome You"}
                </h2>
                <p
                  className="mt-2 text-sm sm:text-base max-w-md leading-relaxed"
                  style={{ color: textSecondary }}
                >
                  {ar
                    ? "سيظهر رقم الدور والاسم هنا مع تنبيه صوتي فور النداء"
                    : "Your number and name will appear here with an audio chime when called"}
                </p>
              </div>
            )}

            {/* Bottom Footer Bar inside Card */}
            <div
              className="flex items-center justify-between gap-4 px-7 h-14 text-xs sm:text-sm"
              style={{
                background: surfaceSubtle,
                borderTop: `1px solid ${borderCol}`,
                color: textSecondary,
              }}
            >
              {nextInLine ? (
                <>
                  <span className="font-semibold">
                    {ar ? "المراجع التالي في الدور:" : "Up next in queue:"}
                  </span>
                  <span className="font-extrabold" style={{ color: textPrimary }}>
                    <span className="text-sky-600 me-2" dir="ltr">
                      #{padQueue(nextInLine.queueNumber)}
                    </span>
                    {nextInLine.patient.name}
                  </span>
                </>
              ) : (
                <span className="mx-auto font-medium" style={{ color: textMuted }}>
                  {ar
                    ? "نتمنى لجميع المراجعين الكرام دوام الصحة والعافية"
                    : "Wishing all our patients good health"}
                </span>
              )}
            </div>
          </div>
        </section>

        {/* ── WAITING QUEUE LIST (5 Cols) ── */}
        <aside className="lg:col-span-5 flex flex-col gap-5">
          <div
            className="flex-1 flex flex-col rounded-3xl backdrop-blur-xl overflow-hidden"
            style={{
              background: surface,
              border: `1px solid ${borderCol}`,
              boxShadow: cardShadow,
            }}
          >
            {/* Matching h-16 Header */}
            <div
              className="flex items-center justify-between px-6 h-16"
              style={{ borderBottom: `1px solid ${borderCol}` }}
            >
              <h2 className="text-sm sm:text-base font-extrabold" style={{ color: textPrimary }}>
                {ar ? "قائمة الانتظار" : "Waiting Queue"}
              </h2>
              <span
                className="rounded-full px-3 py-0.5 text-xs font-extrabold tabular-nums"
                style={{
                  background: "rgba(2, 132, 199, 0.10)",
                  color: "#0284c7",
                }}
              >
                {roomData.waiting.length}
              </span>
            </div>

            {roomData.waiting.length === 0 ? (
              <div className="flex-1 flex items-center justify-center px-6 py-16 text-center">
                <p className="text-sm font-medium" style={{ color: textMuted }}>
                  {ar ? "لا يوجد مراجعون في الانتظار حالياً" : "No patients waiting right now"}
                </p>
              </div>
            ) : (
              <div className="flex-1 overflow-y-auto max-h-[60vh]">
                {roomData.waiting.map((apt, i) => {
                  const isNext = i === 0;
                  const isReturning = Boolean(apt.returnedFromTest);
                  return (
                    <div
                      key={apt.id}
                      className="flex items-center gap-3.5 px-6 py-3.5"
                      style={{
                        borderTop: i > 0 ? `1px solid ${borderCol}` : undefined,
                        background: isNext
                          ? isLight
                            ? "rgba(2, 132, 199, 0.04)"
                            : "rgba(14, 165, 233, 0.06)"
                          : undefined,
                      }}
                    >
                      <span
                        dir="ltr"
                        className="flex h-10 min-w-[2.75rem] px-2.5 shrink-0 items-center justify-center rounded-xl text-sm sm:text-base font-black tabular-nums"
                        style={{
                          background: isReturning
                            ? "rgba(16, 185, 129, 0.12)"
                            : isNext
                              ? "rgba(2, 132, 199, 0.12)"
                              : surfaceSubtle,
                          color: isReturning
                            ? "#059669"
                            : isNext
                              ? "#0284c7"
                              : textSecondary,
                        }}
                      >
                        {padQueue(apt.queueNumber)}
                      </span>

                      <p
                        className="flex-1 min-w-0 text-base font-bold truncate"
                        style={{ color: textPrimary }}
                      >
                        {apt.patient.name}
                      </p>

                      {isReturning ? (
                        <span className="shrink-0 rounded-full bg-emerald-500/12 px-2.5 py-0.5 text-[11px] font-bold text-emerald-600">
                          {ar ? "عاد من الفحص" : "Returned"}
                        </span>
                      ) : isNext ? (
                        <span className="shrink-0 rounded-full bg-sky-500/12 px-2.5 py-0.5 text-[11px] font-bold text-sky-600">
                          {ar ? "التالي" : "Next"}
                        </span>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            )}

            {/* Compact On-Hold Section Integrated Cleanly Inside Queue Card */}
            {onHold.length > 0 && (
              <div
                className="px-6 py-3.5 space-y-2"
                style={{
                  background: surfaceSubtle,
                  borderTop: `1px solid ${borderCol}`,
                }}
              >
                <div className="flex items-center justify-between text-xs font-bold text-amber-600">
                  <span className="flex items-center gap-1.5">
                    <FlaskConical className="h-3.5 w-3.5" />
                    {ar ? "في الفحص الخارجي (الأولوية محفوظة)" : "In Test (Priority Kept)"}
                  </span>
                  <span className="tabular-nums">{onHold.length}</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {onHold.map((apt) => (
                    <span
                      key={apt.id}
                      className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold"
                      style={{
                        background: isLight ? "#ffffff" : "rgba(255,255,255,0.05)",
                        border: `1px solid ${borderCol}`,
                        color: textPrimary,
                      }}
                    >
                      <strong className="text-amber-600 tabular-nums" dir="ltr">
                        #{padQueue(apt.queueNumber)}
                      </strong>
                      {apt.patient.name}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </aside>
      </main>
    </div>
  );
}
