"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Volume2,
  VolumeX,
  Maximize2,
  Minimize2,
  Clock,
  FlaskConical,
  ArrowUpRight,
  Stethoscope,
  Sparkles,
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

function playHospitalChime() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const notes = [
      { freq: 659.25, start: 0, dur: 0.45 },
      { freq: 880.0, start: 0.24, dur: 0.65 },
    ];

    notes.forEach(({ freq, start, dur }) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now + start);
      gain.gain.setValueAtTime(0.0001, now + start);
      gain.gain.exponentialRampToValueAtTime(0.18, now + start + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + start + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + start);
      osc.stop(now + start + dur + 0.05);
    });
  } catch {
    /* audio blocked until user interaction */
  }
}

function formatQueueNum(n: number | null | undefined) {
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
  const [pulse, setPulse] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const lastCalledIdRef = useRef<string | null>(roomData.called?.id ?? null);

  useEffect(() => {
    const interval = setInterval(() => router.refresh(), 2500);
    return () => clearInterval(interval);
  }, [router]);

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

  useEffect(() => {
    const currentCalledId = roomData.called?.id ?? null;
    if (currentCalledId && currentCalledId !== lastCalledIdRef.current && soundEnabled) {
      playHospitalChime();
    }
    lastCalledIdRef.current = currentCalledId;
  }, [roomData.called?.id, soundEnabled]);

  useEffect(() => {
    if (!roomData.called) {
      setPulse(true);
      return;
    }
    const t = setInterval(() => setPulse((b) => !b), 1000);
    return () => clearInterval(t);
  }, [roomData.called]);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  const timeStr = time
    ? time.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: true })
    : "--:--";
  const dateStr = time
    ? time.toLocaleDateString(ar ? "ar-IQ" : "en-US", {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
      })
    : "";

  const activeCalled = roomData.called;
  const activeWithDoc = roomData.withDoctor;
  const onHold = roomData.onHold ?? [];
  const nextInLine = roomData.waiting[0] ?? null;

  const typeLabel = (type: string) =>
    ({
      consultation: ar ? "كشف واستشارة" : "Consultation",
      followUp: ar ? "مراجعة ومتابعة" : "Follow-up",
      emergency: ar ? "حالة طارئة" : "Emergency",
      procedure: ar ? "إجراء طبي" : "Procedure",
    })[type] ?? "";

  return (
    <div
      className="theme-fixed-dark relative min-h-screen flex flex-col justify-between overflow-hidden bg-[#060d1d] text-white select-none"
      dir={ar ? "rtl" : "ltr"}
    >
      {/* ════════════════════════════════════════════════════════════════
          SEAMLESS ARCHITECTURAL BACKGROUND + HARMONIOUS BRAND WATERMARK
      ════════════════════════════════════════════════════════════════ */}
      <div className="fixed inset-0 pointer-events-none z-0 flex items-center justify-center overflow-hidden" aria-hidden>
        {/* Ambient radial light blooms */}
        <div
          className="absolute -top-36 left-1/2 -translate-x-1/2 w-[980px] h-[480px] rounded-full blur-[150px] transition-colors duration-1000"
          style={{
            background: activeCalled
              ? "radial-gradient(circle, rgba(245,158,11,0.14) 0%, rgba(14,165,233,0.09) 55%, transparent 78%)"
              : "radial-gradient(circle, rgba(14,165,233,0.16) 0%, rgba(6,182,212,0.08) 55%, transparent 78%)",
          }}
        />
        <div className="absolute bottom-[-15%] start-[-8%] w-[560px] h-[420px] bg-sky-500/[0.06] blur-[140px] rounded-full" />
        <div className="absolute bottom-[-10%] end-[-8%] w-[520px] h-[420px] bg-cyan-500/[0.05] blur-[140px] rounded-full" />

        {/* Harmonious Frameless Brand Emblem Integrated into Screen Backdrop */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/branding/logo-opt1-cutout.webp"
          alt=""
          draggable={false}
          className="w-[54vmin] h-[54vmin] max-w-[520px] max-h-[520px] object-contain opacity-[0.075] emblem-sculpture-float"
          style={{
            filter: "drop-shadow(0 0 60px rgba(14, 165, 233, 0.35))",
          }}
        />
      </div>

      {/* ════════════════════════════════════════════════════════════════
          EXECUTIVE HEADER BAR — Aligned Proportions & Frameless Mark
      ════════════════════════════════════════════════════════════════ */}
      <header
        className="relative z-10 flex flex-wrap items-center justify-between gap-4 px-6 sm:px-10 py-3.5 backdrop-blur-2xl"
        style={{
          background: "rgba(8, 15, 32, 0.72)",
          borderBottom: "1px solid rgba(148, 163, 184, 0.10)",
        }}
      >
        {/* Doctor Identity */}
        <div className="flex items-center gap-3.5">
          <DoctorAvatar
            logoUrl={doctor.logoUrl}
            specialtyId={doctor.specialtyId ?? doctor.specialty?.id}
            size="xl"
            className="h-12 w-12 sm:h-14 sm:w-14 rounded-2xl shadow-lg ring-1 ring-white/10"
          />
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-base sm:text-xl font-black text-white tracking-tight">
                {ar ? doctor.nameAr : doctor.name}
              </h1>
              <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-emerald-500/12 border border-emerald-400/25 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                {ar ? "العيادة مفتوحة" : "Clinic Open"}
              </span>
            </div>
            <p className="text-xs sm:text-sm font-medium text-sky-300/80 mt-0.5">
              {ar ? doctor.specialty?.nameAr : doctor.specialty?.name}
            </p>
          </div>
        </div>

        {/* Center Platform Signature — Frameless Blended 3D Emblem */}
        <div className="hidden xl:flex items-center gap-2.5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/branding/logo-opt1-cutout.webp"
            alt="Tabibee"
            className="h-10 w-10 object-contain"
            style={{ filter: "drop-shadow(0 4px 14px rgba(14, 165, 233, 0.35))" }}
            draggable={false}
          />
          <div>
            <p className="text-sm font-black tracking-tight text-white leading-none">
              {ar ? "طبيبي" : "Tabibee"}
            </p>
            <p className="text-[10px] font-semibold text-sky-300/75 mt-1">
              {ar ? "شاشة المواعيد الذكية" : "Smart Queue Display"}
            </p>
          </div>
        </div>

        {/* Live Clock & TV Controls */}
        <div className="flex items-center gap-4 ms-auto xl:ms-0">
          <div className="text-end">
            <p
              className="text-2xl sm:text-3xl font-black tabular-nums tracking-tight text-white leading-none"
              dir="ltr"
            >
              {timeStr}
            </p>
            <p className="text-[11px] text-slate-400 mt-1 font-medium">{dateStr}</p>
          </div>

          <div className="hidden sm:flex items-center gap-1.5 ps-3 border-s border-white/10">
            <button
              type="button"
              onClick={() => {
                const next = !soundEnabled;
                setSoundEnabled(next);
                if (next) playHospitalChime();
              }}
              title={ar ? "التنبيه الصوتي عند النداء" : "Call Chime"}
              className={`flex h-9 w-9 items-center justify-center rounded-xl border transition ${
                soundEnabled
                  ? "border-sky-400/30 bg-sky-500/15 text-sky-300"
                  : "border-white/10 bg-white/5 text-slate-500 hover:text-slate-300"
              }`}
            >
              {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={toggleFullscreen}
              title={ar ? "ملء الشاشة" : "Fullscreen"}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-400 hover:text-white hover:bg-white/10 transition"
            >
              {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </header>

      {/* ════════════════════════════════════════════════════════════════
          HARMONIZED WIDESCREEN SPLIT STAGE
          Both columns share identical header height (h-15), border radius,
          glass translucency, and balanced typographic scale.
      ════════════════════════════════════════════════════════════════ */}
      <main className="relative z-10 flex-1 grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 px-6 sm:px-10 py-5 items-stretch max-w-[1680px] w-full mx-auto">
        {/* ── PRIMARY STAGE: CALLING / CONSULTATION / READY (7 cols) ── */}
        <section className="lg:col-span-7 flex flex-col">
          {activeCalled ? (
            /* STATE 1: CALLING PATIENT NOW — Balanced Centered Architectural Ticket */
            <div
              className={`relative flex-1 flex flex-col rounded-3xl overflow-hidden backdrop-blur-xl transition-all duration-700 ${
                pulse
                  ? "shadow-[0_20px_70px_rgba(245,158,11,0.18)]"
                  : "shadow-[0_12px_40px_rgba(15,23,42,0.45)]"
              }`}
              style={{
                background:
                  "linear-gradient(160deg, rgba(245, 158, 11, 0.11) 0%, rgba(11, 20, 40, 0.84) 55%, rgba(8, 15, 32, 0.90) 100%)",
                border: pulse
                  ? "1.5px solid rgba(251, 191, 36, 0.55)"
                  : "1.5px solid rgba(251, 191, 36, 0.24)",
              }}
            >
              {/* Subtle Corner Brand Watermark inside Card */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/branding/logo-opt1-cutout.webp"
                alt=""
                aria-hidden
                className="pointer-events-none absolute -bottom-10 -end-10 w-56 h-56 object-contain opacity-[0.05]"
              />

              {/* Aligned Top Header Strip (h-15) */}
              <div
                className="flex h-15 items-center justify-between gap-3 px-6 sm:px-7"
                style={{ borderBottom: "1px solid rgba(251, 191, 36, 0.16)" }}
              >
                <div className="flex items-center gap-2.5">
                  <span className="relative flex h-2.5 w-2.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-300 opacity-75" />
                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-amber-400" />
                  </span>
                  <span className="text-sm sm:text-base font-extrabold text-amber-200">
                    {ar
                      ? "نداء الآن — يُرجى التوجّه إلى غرفة الطبيب"
                      : "Now Calling — Please Enter Doctor's Room"}
                  </span>
                </div>
                {typeLabel(activeCalled.type) && (
                  <span className="rounded-full bg-amber-400/12 border border-amber-300/25 px-3 py-1 text-xs font-bold text-amber-200">
                    {typeLabel(activeCalled.type)}
                  </span>
                )}
              </div>

              {/* Center Harmonized Patient Ticket — Proportional Number & Name */}
              <div className="relative flex-1 flex flex-col items-center justify-center px-6 sm:px-10 py-8 text-center">
                {/* Proportional Queue Number Capsule */}
                <div
                  className="inline-flex flex-col items-center justify-center rounded-2xl px-8 py-4 min-w-[148px] sm:min-w-[172px]"
                  style={{
                    background:
                      "linear-gradient(160deg, rgba(251, 191, 36, 0.18) 0%, rgba(245, 158, 11, 0.06) 100%)",
                    border: "1px solid rgba(251, 191, 36, 0.36)",
                    boxShadow: "0 12px 32px rgba(245, 158, 11, 0.14)",
                  }}
                >
                  <span className="text-[11px] font-bold uppercase tracking-widest text-amber-200/80 mb-1">
                    {ar ? "رقم الدور" : "Queue Number"}
                  </span>
                  <span
                    className="text-5xl sm:text-6xl xl:text-[4.25rem] font-black tabular-nums leading-none text-amber-300"
                    dir="ltr"
                  >
                    #{formatQueueNum(activeCalled.queueNumber)}
                  </span>
                </div>

                {/* Harmonic Divider */}
                <div
                  className="my-5 h-px w-24"
                  style={{
                    background:
                      "linear-gradient(90deg, transparent, rgba(251, 191, 36, 0.45), transparent)",
                  }}
                />

                {/* Patient Name — Balanced Scale Relative to Queue Number & Frame */}
                <p className="text-xs font-bold tracking-wider uppercase text-amber-200/65 mb-2">
                  {ar ? "اسم المراجع الكريم" : "Patient Name"}
                </p>
                <h2 className="text-2xl sm:text-4xl xl:text-[2.6rem] font-black text-white tracking-tight leading-[1.25] max-w-xl break-words">
                  {activeCalled.patient.name}
                </h2>
                {activeCalled.patient.nameAr &&
                  activeCalled.patient.nameAr !== activeCalled.patient.name && (
                    <p className="text-lg sm:text-xl font-bold text-amber-100/75 mt-1.5">
                      {activeCalled.patient.nameAr}
                    </p>
                  )}
              </div>

              {/* Aligned Bottom Guidance Strip */}
              <div
                className="flex flex-wrap items-center justify-between gap-3 px-6 sm:px-7 py-3.5 text-xs sm:text-sm"
                style={{
                  background: "rgba(5, 10, 22, 0.45)",
                  borderTop: "1px solid rgba(251, 191, 36, 0.14)",
                }}
              >
                <span className="flex items-center gap-2 font-semibold text-amber-200/90">
                  <ArrowUpRight className="h-4 w-4 text-amber-300 shrink-0" />
                  {ar
                    ? "تفضّل بالدخول الآن إلى غرفة الكشف والاستشارة"
                    : "Please proceed directly to the consultation room"}
                </span>
                {nextInLine && (
                  <span className="font-semibold text-slate-400">
                    {ar
                      ? `الدور التالي: #${formatQueueNum(nextInLine.queueNumber)}`
                      : `Up next: #${formatQueueNum(nextInLine.queueNumber)}`}
                  </span>
                )}
              </div>
            </div>
          ) : activeWithDoc ? (
            /* STATE 2: CONSULTATION IN PROGRESS — Balanced Centered Architectural Ticket */
            <div
              className="relative flex-1 flex flex-col rounded-3xl overflow-hidden backdrop-blur-xl"
              style={{
                background:
                  "linear-gradient(160deg, rgba(14, 165, 233, 0.11) 0%, rgba(11, 20, 40, 0.82) 55%, rgba(8, 15, 32, 0.88) 100%)",
                border: "1px solid rgba(56, 189, 248, 0.24)",
                boxShadow: "0 20px 60px rgba(2, 132, 199, 0.12)",
              }}
            >
              {/* Subtle Corner Brand Watermark inside Card */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/branding/logo-opt1-cutout.webp"
                alt=""
                aria-hidden
                className="pointer-events-none absolute -bottom-10 -end-10 w-56 h-56 object-contain opacity-[0.05]"
              />

              {/* Aligned Top Header Strip (h-15) */}
              <div
                className="flex h-15 items-center justify-between gap-3 px-6 sm:px-7"
                style={{ borderBottom: "1px solid rgba(56, 189, 248, 0.14)" }}
              >
                <div className="flex items-center gap-2.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-400 animate-pulse" />
                  <span className="text-sm sm:text-base font-extrabold text-sky-100">
                    {ar ? "جلسة الكشف والاستشارة جارية" : "Consultation in Progress"}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-xs font-bold text-sky-300/80">
                  <Stethoscope className="h-4 w-4 text-sky-400" />
                  <span className="hidden sm:inline">
                    {typeLabel(activeWithDoc.type) || (ar ? "داخل غرفة الطبيب" : "With Doctor")}
                  </span>
                </div>
              </div>

              {/* Center Harmonized Patient Ticket — Proportional Number & Name */}
              <div className="relative flex-1 flex flex-col items-center justify-center px-6 sm:px-10 py-8 text-center">
                <div
                  className="inline-flex flex-col items-center justify-center rounded-2xl px-8 py-4 min-w-[148px] sm:min-w-[172px]"
                  style={{
                    background:
                      "linear-gradient(160deg, rgba(56, 189, 248, 0.16) 0%, rgba(14, 165, 233, 0.05) 100%)",
                    border: "1px solid rgba(56, 189, 248, 0.30)",
                    boxShadow: "0 12px 32px rgba(2, 132, 199, 0.14)",
                  }}
                >
                  <span className="text-[11px] font-bold uppercase tracking-widest text-sky-300/80 mb-1">
                    {ar ? "الدور الحالي" : "Current Turn"}
                  </span>
                  <span
                    className="text-5xl sm:text-6xl xl:text-[4.25rem] font-black tabular-nums leading-none text-white"
                    dir="ltr"
                  >
                    #{formatQueueNum(activeWithDoc.queueNumber)}
                  </span>
                </div>

                <div
                  className="my-5 h-px w-24"
                  style={{
                    background:
                      "linear-gradient(90deg, transparent, rgba(56, 189, 248, 0.40), transparent)",
                  }}
                />

                <p className="text-xs font-bold tracking-wider uppercase text-sky-300/65 mb-2">
                  {ar ? "المراجع داخل غرفة الكشف" : "Currently With Doctor"}
                </p>
                <h2 className="text-2xl sm:text-4xl xl:text-[2.6rem] font-black text-white tracking-tight leading-[1.25] max-w-xl break-words">
                  {activeWithDoc.patient.name}
                </h2>
                {activeWithDoc.patient.nameAr &&
                  activeWithDoc.patient.nameAr !== activeWithDoc.patient.name && (
                    <p className="text-lg sm:text-xl font-bold text-sky-200/75 mt-1.5">
                      {activeWithDoc.patient.nameAr}
                    </p>
                  )}
              </div>

              {/* Aligned Bottom Up-Next Bar */}
              {nextInLine ? (
                <div
                  className="flex items-center justify-between gap-4 px-6 sm:px-7 py-3.5"
                  style={{
                    background: "rgba(245, 158, 11, 0.08)",
                    borderTop: "1px solid rgba(245, 158, 11, 0.20)",
                  }}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className="flex h-9 min-w-[2.75rem] px-2.5 shrink-0 items-center justify-center rounded-xl bg-amber-500/20 border border-amber-400/30 text-amber-300 font-black text-sm tabular-nums"
                      dir="ltr"
                    >
                      #{formatQueueNum(nextInLine.queueNumber)}
                    </span>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 min-w-0">
                      <span className="text-xs font-bold text-amber-300/90">
                        {ar ? "الدور القادم:" : "Up Next:"}
                      </span>
                      <span className="text-sm sm:text-base font-extrabold text-white truncate">
                        {nextInLine.patient.name}
                      </span>
                    </div>
                  </div>
                  <span className="hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold text-amber-200/80 shrink-0">
                    <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                    {ar ? "يُرجى الاستعداد" : "Please be ready"}
                  </span>
                </div>
              ) : (
                <div
                  className="px-6 sm:px-7 py-3.5 text-xs text-slate-400 text-center"
                  style={{
                    background: "rgba(5, 10, 22, 0.40)",
                    borderTop: "1px solid rgba(255, 255, 255, 0.06)",
                  }}
                >
                  {ar
                    ? "نتمنى لجميع المراجعين الكرام دوام الصحة والعافية"
                    : "Wishing all our patients good health"}
                </div>
              )}
            </div>
          ) : (
            /* STATE 3: CLINIC READY / IDLE — Frameless Living Brand Sculpture */
            <div
              className="relative flex-1 flex flex-col rounded-3xl overflow-hidden backdrop-blur-xl"
              style={{
                background:
                  "linear-gradient(160deg, rgba(14, 24, 48, 0.72) 0%, rgba(8, 15, 32, 0.86) 100%)",
                border: "1px solid rgba(148, 163, 184, 0.12)",
              }}
            >
              <div
                className="flex h-15 items-center justify-between px-6 sm:px-7"
                style={{ borderBottom: "1px solid rgba(148, 163, 184, 0.09)" }}
              >
                <span className="text-sm font-extrabold text-sky-200/90">
                  {ar ? "حالة العيادة المباشرة" : "Live Clinic Status"}
                </span>
                <span className="text-xs font-semibold text-emerald-300">
                  {ar ? "جاهزة للاستقبال" : "Ready"}
                </span>
              </div>

              <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
                {/* Frameless 3D Brand Sculpture */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/branding/logo-opt1-cutout.webp"
                  alt="Tabibee"
                  draggable={false}
                  className="h-28 w-28 sm:h-32 sm:w-32 object-contain mb-5 emblem-sculpture-float"
                  style={{
                    filter: "drop-shadow(0 16px 32px rgba(14, 165, 233, 0.32))",
                  }}
                />

                <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
                  {ar ? "العيادة جاهزة لاستقبالكم" : "Clinic Ready to Welcome You"}
                </h2>
                <p className="mt-2 text-sm sm:text-base text-slate-400 max-w-md leading-relaxed">
                  {ar
                    ? "سيظهر رقم دوركم واسمكم على هذه الشاشة فور النداء للدخول إلى غرفة الطبيب"
                    : "Your queue number and name will appear right here as soon as the doctor calls you"}
                </p>

                <div className="mt-7 grid grid-cols-2 gap-3.5 w-full max-w-xs">
                  <div className="rounded-2xl bg-white/[0.03] border border-white/8 px-4 py-3">
                    <p className="text-2xl font-black text-sky-300 tabular-nums">
                      {roomData.waiting.length}
                    </p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      {ar ? "في صالة الانتظار" : "Waiting"}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-white/[0.03] border border-white/8 px-4 py-3">
                    <p className="text-2xl font-black text-cyan-300 tabular-nums">
                      {onHold.length}
                    </p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      {ar ? "في الفحص" : "In Tests"}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </section>

        {/* ── SECONDARY STAGE: LIVE WAITING QUEUE & LAB HOLD (5 cols) ── */}
        <aside className="lg:col-span-5 flex flex-col gap-5">
          {/* Waiting Queue Panel — Exact Matching Header Height (h-15) & Radius */}
          <div
            className="flex-1 flex flex-col rounded-3xl overflow-hidden backdrop-blur-xl"
            style={{
              background: "rgba(11, 20, 40, 0.78)",
              border: "1px solid rgba(148, 163, 184, 0.12)",
            }}
          >
            <div
              className="flex h-15 items-center justify-between px-6"
              style={{ borderBottom: "1px solid rgba(148, 163, 184, 0.09)" }}
            >
              <div className="flex items-center gap-2.5">
                <Clock className="h-4 w-4 text-sky-400" />
                <h2 className="text-sm sm:text-base font-extrabold text-white">
                  {ar ? "قائمة الانتظار" : "Waiting Queue"}
                </h2>
              </div>
              <span className="rounded-full bg-sky-500/15 border border-sky-400/30 px-3 py-0.5 text-xs font-black text-sky-300 tabular-nums">
                {roomData.waiting.length}
              </span>
            </div>

            {roomData.waiting.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center px-6 py-14 text-center">
                <p className="text-sm sm:text-base font-semibold text-slate-500">
                  {ar ? "لا يوجد مراجعون في الانتظار حالياً" : "No patients currently waiting"}
                </p>
              </div>
            ) : (
              <div className="flex-1 divide-y divide-white/[0.05] overflow-y-auto max-h-[58vh]">
                {roomData.waiting.map((apt, i) => {
                  const isNext = i === 0;
                  const isReturning = Boolean(apt.returnedFromTest);
                  return (
                    <div
                      key={apt.id}
                      className={`flex items-center gap-3.5 px-6 py-3.5 transition-colors ${
                        isReturning
                          ? "bg-emerald-500/[0.07]"
                          : isNext
                            ? "bg-amber-500/[0.06]"
                            : ""
                      }`}
                    >
                      <div
                        dir="ltr"
                        className={`flex h-11 min-w-[3.25rem] px-2.5 shrink-0 items-center justify-center rounded-xl text-base sm:text-lg font-black tabular-nums ${
                          isReturning
                            ? "bg-emerald-500/20 border border-emerald-400/35 text-emerald-300"
                            : isNext
                              ? "bg-amber-500/20 border border-amber-400/35 text-amber-300"
                              : "bg-white/[0.05] border border-white/10 text-slate-300"
                        }`}
                      >
                        #{formatQueueNum(apt.queueNumber)}
                      </div>

                      <div className="flex-1 min-w-0">
                        <p className="text-base sm:text-lg font-bold text-white truncate">
                          {apt.patient.name}
                        </p>
                        {apt.patient.nameAr && apt.patient.nameAr !== apt.patient.name && (
                          <p className="text-xs text-slate-400 truncate mt-0.5">
                            {apt.patient.nameAr}
                          </p>
                        )}
                      </div>

                      {isReturning ? (
                        <span className="shrink-0 rounded-full bg-emerald-500/15 border border-emerald-400/30 px-2.5 py-1 text-[11px] font-bold text-emerald-300">
                          {ar ? "عاد من الفحص" : "Returned"}
                        </span>
                      ) : isNext ? (
                        <span className="shrink-0 rounded-full bg-amber-500/15 border border-amber-400/30 px-2.5 py-1 text-[11px] font-bold text-amber-300">
                          {ar ? "التالي" : "Next"}
                        </span>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* On Hold / In External Test Panel */}
          {onHold.length > 0 && (
            <div
              className="rounded-3xl overflow-hidden backdrop-blur-xl"
              style={{
                background: "rgba(11, 20, 40, 0.76)",
                border: "1px solid rgba(245, 158, 11, 0.22)",
              }}
            >
              <div className="flex items-center justify-between px-5 py-3 border-b border-white/[0.06]">
                <div className="flex items-center gap-2">
                  <FlaskConical className="h-4 w-4 text-amber-400" />
                  <h3 className="text-xs font-bold text-amber-200/90">
                    {ar
                      ? "في الفحص — دوركم محفوظ عند العودة"
                      : "In Test — Priority Kept Upon Return"}
                  </h3>
                </div>
                <span className="text-xs font-bold text-amber-300 tabular-nums">
                  {onHold.length}
                </span>
              </div>
              <div className="flex flex-wrap gap-2 p-4">
                {onHold.map((apt) => (
                  <div
                    key={apt.id}
                    className="flex items-center gap-2 rounded-xl bg-amber-500/10 border border-amber-400/20 px-3 py-1.5"
                  >
                    <span className="text-xs font-black text-amber-300 tabular-nums" dir="ltr">
                      #{formatQueueNum(apt.queueNumber)}
                    </span>
                    <span className="text-xs font-semibold text-white/90">{apt.patient.name}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </aside>
      </main>

      {/* ════════════════════════════════════════════════════════════════
          FOOTER STATUS BAR
      ════════════════════════════════════════════════════════════════ */}
      <footer
        className="relative z-10 flex items-center justify-between gap-4 px-6 sm:px-10 py-2.5 text-xs text-slate-500 backdrop-blur-xl"
        style={{
          borderTop: "1px solid rgba(148, 163, 184, 0.08)",
          background: "rgba(6, 12, 26, 0.72)",
        }}
      >
        <div className="flex items-center gap-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/branding/logo-opt1-cutout.webp"
            alt=""
            className="h-5 w-5 object-contain"
          />
          <span className="font-bold text-slate-400">
            {ar ? "منصة طبيبي الرقمية" : "Tabibee Digital Platform"}
          </span>
        </div>
        <span className="flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-sky-400 animate-pulse" />
          {ar ? "تحديث حيّ تلقائي" : "Live Auto-Sync"}
        </span>
      </footer>
    </div>
  );
}
