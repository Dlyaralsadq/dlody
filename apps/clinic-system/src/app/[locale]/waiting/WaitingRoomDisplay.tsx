"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Volume2, VolumeX, Maximize2, Minimize2, Sparkles, Clock, FlaskConical, ArrowUpRight, Stethoscope } from "lucide-react";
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
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const notes = [
      { freq: 659.25, start: 0, dur: 0.45 },    // E5
      { freq: 880.0, start: 0.24, dur: 0.65 },  // A5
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

  // Play gentle hospital chime whenever a newly called patient appears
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
    const t = setInterval(() => setPulse((b) => !b), 900);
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
      className="theme-fixed-dark min-h-screen flex flex-col justify-between overflow-x-hidden bg-[#050914] text-white select-none"
      dir={ar ? "rtl" : "ltr"}
    >
      {/* Ambient architectural lighting */}
      <div className="fixed inset-0 pointer-events-none" aria-hidden>
        <div
          className="absolute -top-32 left-1/2 -translate-x-1/2 w-[1000px] h-[460px] rounded-full blur-[150px]"
          style={{
            background: activeCalled
              ? "radial-gradient(circle, rgba(245,158,11,0.16) 0%, rgba(14,165,233,0.08) 55%, transparent 75%)"
              : "radial-gradient(circle, rgba(14,165,233,0.16) 0%, rgba(45,212,191,0.06) 55%, transparent 75%)",
          }}
        />
        <div className="absolute bottom-0 end-0 w-[600px] h-[420px] bg-sky-500/[0.05] blur-[130px] rounded-full" />
        <div
          className="absolute inset-0 opacity-[0.02]"
          style={{
            backgroundImage:
              "linear-gradient(rgba(148,163,184,.5) 1px, transparent 1px), linear-gradient(90deg, rgba(148,163,184,.5) 1px, transparent 1px)",
            backgroundSize: "72px 72px",
          }}
        />
      </div>

      {/* ══════════════════════════════════════════════════
          EXECUTIVE HEADER BAR
      ══════════════════════════════════════════════════ */}
      <header
        className="relative z-10 flex flex-wrap items-center justify-between gap-4 px-6 sm:px-10 py-4 backdrop-blur-2xl"
        style={{
          background: "rgba(8, 14, 30, 0.78)",
          borderBottom: "1px solid rgba(255, 255, 255, 0.07)",
        }}
      >
        {/* Doctor Identity */}
        <div className="flex items-center gap-4">
          <DoctorAvatar
            logoUrl={doctor.logoUrl}
            specialtyId={doctor.specialtyId ?? doctor.specialty?.id}
            size="xl"
            className="h-14 w-14 sm:h-16 sm:w-16 rounded-2xl shadow-xl ring-1 ring-white/10"
          />
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-lg sm:text-2xl font-black text-white tracking-tight">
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

        {/* Center Platform Signature — Clean Light Surface Brand Mark */}
        <div
          className="hidden xl:flex items-center gap-3 rounded-2xl px-4 py-2"
          style={{
            background: "rgba(255, 255, 255, 0.03)",
            border: "1px solid rgba(255, 255, 255, 0.07)",
          }}
        >
          <div
            className="flex h-10 w-10 items-center justify-center rounded-xl p-1.5 shadow-md"
            style={{
              background: "linear-gradient(145deg, #f8fbff 0%, #e0f2fe 100%)",
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/branding/logo-3d-transparent.webp"
              alt="Tabibee"
              className="h-full w-full object-contain"
              draggable={false}
            />
          </div>
          <div className="pe-1">
            <p className="text-sm font-black tracking-tight text-white leading-tight">
              {ar ? "طبيبي" : "Tabibee"}
            </p>
            <p className="text-[10px] font-medium text-sky-300/75">
              {ar ? "شاشة المواعيد الذكية" : "Smart Queue Display"}
            </p>
          </div>
        </div>

        {/* Live Clock & Discreet TV Controls */}
        <div className="flex items-center gap-4 ms-auto xl:ms-0">
          <div className="text-end">
            <p className="text-3xl sm:text-4xl font-black tabular-nums tracking-tight text-white leading-none" dir="ltr">
              {timeStr}
            </p>
            <p className="text-xs text-slate-400 mt-1 font-medium">{dateStr}</p>
          </div>

          <div className="hidden sm:flex flex-col gap-1.5 ps-3 border-s border-white/10">
            <button
              type="button"
              onClick={() => {
                const next = !soundEnabled;
                setSoundEnabled(next);
                if (next) playHospitalChime();
              }}
              title={ar ? "التنبيه الصوتي عند النداء" : "Call Chime"}
              className={`flex h-8 w-8 items-center justify-center rounded-lg border transition ${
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
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-slate-400 hover:text-white hover:bg-white/10 transition"
            >
              {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </header>

      {/* ══════════════════════════════════════════════════
          MAIN WIDESCREEN SPLIT STAGE
      ══════════════════════════════════════════════════ */}
      <main className="relative z-10 flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 px-6 sm:px-10 py-6 items-stretch">
        {/* ── PRIMARY STAGE: NOW CALLING / IN CONSULTATION / CLINIC READY (7 cols) ── */}
        <section className="lg:col-span-7 flex flex-col">
          {activeCalled ? (
            /* STATE 1: CALLING PATIENT NOW */
            <div
              className={`flex-1 flex flex-col justify-between rounded-[2rem] p-8 sm:p-10 transition-all duration-700 ${
                pulse
                  ? "shadow-[0_20px_90px_rgba(245,158,11,0.22)]"
                  : "shadow-[0_12px_50px_rgba(245,158,11,0.10)]"
              }`}
              style={{
                background: "linear-gradient(145deg, rgba(245,158,11,0.16) 0%, rgba(15,23,42,0.92) 65%)",
                border: pulse
                  ? "2px solid rgba(251, 191, 36, 0.72)"
                  : "2px solid rgba(251, 191, 36, 0.28)",
              }}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="inline-flex items-center gap-2.5 rounded-full bg-amber-400/15 border border-amber-300/35 px-4 py-2">
                  <span className="relative flex h-3 w-3">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-300 opacity-75" />
                    <span className="relative inline-flex rounded-full h-3 w-3 bg-amber-400" />
                  </span>
                  <span className="text-sm sm:text-base font-extrabold text-amber-200 tracking-wide">
                    {ar ? "نداء الآن — يُرجى التوجّه إلى غرفة الطبيب" : "Now Calling — Please Enter Doctor's Room"}
                  </span>
                </div>
                {typeLabel(activeCalled.type) && (
                  <span className="hidden sm:inline-flex rounded-xl bg-white/6 border border-white/10 px-3 py-1 text-xs font-semibold text-amber-100/80">
                    {typeLabel(activeCalled.type)}
                  </span>
                )}
              </div>

              <div className="my-8 flex flex-col sm:flex-row items-center justify-center sm:justify-start gap-8 sm:gap-10">
                {/* Giant Queue Number Podium */}
                <div
                  className="flex flex-col items-center justify-center rounded-[1.8rem] px-10 py-7 min-w-[180px] sm:min-w-[210px]"
                  style={{
                    background: "linear-gradient(160deg, rgba(251,191,36,0.22), rgba(245,158,11,0.06))",
                    border: "1px solid rgba(251,191,36,0.4)",
                    boxShadow: "inset 0 1px 0 rgba(255,255,255,0.2)",
                  }}
                >
                  <span className="text-xs font-bold uppercase tracking-widest text-amber-200/75 mb-1">
                    {ar ? "رقم الدور" : "Queue No."}
                  </span>
                  <span className="text-7xl sm:text-[108px] font-black tabular-nums leading-none text-amber-300">
                    {activeCalled.queueNumber}
                  </span>
                </div>

                <div className="text-center sm:text-start flex-1 min-w-0">
                  <p className="text-xs font-bold uppercase tracking-widest text-amber-300/65 mb-2">
                    {ar ? "اسم المراجع الكريم" : "Patient Name"}
                  </p>
                  <p className="text-3xl sm:text-5xl font-black text-white leading-tight break-words">
                    {activeCalled.patient.name}
                  </p>
                  {activeCalled.patient.nameAr && activeCalled.patient.nameAr !== activeCalled.patient.name && (
                    <p className="text-xl sm:text-2xl font-bold text-amber-200/75 mt-2">
                      {activeCalled.patient.nameAr}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between rounded-2xl bg-black/25 border border-white/6 px-5 py-3.5 text-xs sm:text-sm text-amber-100/80">
                <span className="flex items-center gap-2 font-semibold">
                  <ArrowUpRight className="h-4 w-4 text-amber-300" />
                  {ar ? "تفضّل بالدخول الآن إلى غرفة الكشف" : "Please proceed directly to the consultation room"}
                </span>
                {nextInLine && (
                  <span className="text-slate-400">
                    {ar ? `الدور التالي: #${nextInLine.queueNumber}` : `Up next: #${nextInLine.queueNumber}`}
                  </span>
                )}
              </div>
            </div>
          ) : activeWithDoc ? (
            /* STATE 2: CONSULTATION IN PROGRESS */
            <div
              className="flex-1 flex flex-col justify-between rounded-[2rem] p-8 sm:p-10"
              style={{
                background: "linear-gradient(145deg, rgba(14,165,233,0.14) 0%, rgba(15,23,42,0.88) 68%)",
                border: "1px solid rgba(56, 189, 248, 0.28)",
                boxShadow: "0 20px 70px rgba(2, 132, 199, 0.14)",
              }}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="inline-flex items-center gap-2.5 rounded-full bg-sky-500/15 border border-sky-400/30 px-4 py-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-400 animate-pulse" />
                  <span className="text-sm font-bold text-sky-200">
                    {ar ? "جلسة الكشف جارية حالياً داخل غرفة الطبيب" : "Consultation Currently in Progress"}
                  </span>
                </div>
                <Stethoscope className="h-5 w-5 text-sky-300/70" />
              </div>

              <div className="my-8 flex flex-col sm:flex-row items-center justify-center sm:justify-start gap-8 sm:gap-10">
                <div
                  className="flex flex-col items-center justify-center rounded-[1.8rem] px-10 py-7 min-w-[180px] sm:min-w-[200px]"
                  style={{
                    background: "linear-gradient(160deg, rgba(56,189,248,0.18), rgba(14,165,233,0.05))",
                    border: "1px solid rgba(56,189,248,0.32)",
                  }}
                >
                  <span className="text-xs font-bold uppercase tracking-widest text-sky-300/75 mb-1">
                    {ar ? "الدور الحالي" : "Current No."}
                  </span>
                  <span className="text-7xl sm:text-[100px] font-black tabular-nums leading-none text-white">
                    {activeWithDoc.queueNumber}
                  </span>
                </div>

                <div className="text-center sm:text-start flex-1 min-w-0">
                  <p className="text-xs font-bold uppercase tracking-widest text-sky-300/65 mb-2">
                    {ar ? "المراجع داخل الغرفة" : "With Doctor"}
                  </p>
                  <p className="text-3xl sm:text-5xl font-black text-white leading-tight break-words">
                    {activeWithDoc.patient.name}
                  </p>
                  {activeWithDoc.patient.nameAr && activeWithDoc.patient.nameAr !== activeWithDoc.patient.name && (
                    <p className="text-xl sm:text-2xl font-bold text-sky-200/70 mt-2">
                      {activeWithDoc.patient.nameAr}
                    </p>
                  )}
                </div>
              </div>

              {/* Up Next Preview Bar */}
              {nextInLine ? (
                <div
                  className="flex items-center justify-between gap-4 rounded-2xl px-5 py-4"
                  style={{
                    background: "rgba(245, 158, 11, 0.09)",
                    border: "1px solid rgba(245, 158, 11, 0.24)",
                  }}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/20 text-amber-300 font-black text-lg tabular-nums">
                      {nextInLine.queueNumber}
                    </span>
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold text-amber-300/85">
                        {ar ? "الدور القادم — يُرجى الاستعداد" : "Up Next — Please Be Ready"}
                      </p>
                      <p className="text-base font-bold text-white truncate">{nextInLine.patient.name}</p>
                    </div>
                  </div>
                  <Sparkles className="h-4 w-4 text-amber-300/70 shrink-0" />
                </div>
              ) : (
                <div className="rounded-2xl bg-white/[0.03] border border-white/6 px-5 py-3.5 text-xs text-slate-400 text-center">
                  {ar ? "نتمنى لجميع المراجعين الكرام دوام الصحة والعافية" : "Wishing all our patients good health"}
                </div>
              )}
            </div>
          ) : (
            /* STATE 3: CLINIC READY / IDLE — Prestigious Clean Light-Tile Logo Showcase */
            <div
              className="flex-1 flex flex-col items-center justify-center rounded-[2rem] p-10 text-center"
              style={{
                background: "linear-gradient(160deg, rgba(15,23,42,0.78) 0%, rgba(8,14,30,0.92) 100%)",
                border: "1px solid rgba(255, 255, 255, 0.07)",
              }}
            >
              <div
                className="flex h-28 w-28 items-center justify-center rounded-[2rem] p-4 mb-6 shadow-[0_20px_60px_rgba(14,165,233,0.22)]"
                style={{
                  background: "linear-gradient(145deg, #f8fbff 0%, #e0f2fe 100%)",
                }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/branding/logo-3d-transparent.webp"
                  alt="Tabibee"
                  className="h-full w-full object-contain"
                  draggable={false}
                />
              </div>

              <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
                {ar ? "العيادة جاهزة لاستقبالكم" : "Clinic Ready to Welcome You"}
              </h2>
              <p className="mt-2 text-sm sm:text-base text-slate-400 max-w-md leading-relaxed">
                {ar
                  ? "سيظهر رقم دوركم واسمكم على هذه الشاشة فور النداء للدخول إلى غرفة الطبيب"
                  : "Your queue number and name will appear right here as soon as the doctor calls you"}
              </p>

              <div className="mt-8 grid grid-cols-2 gap-4 w-full max-w-xs">
                <div className="rounded-2xl bg-white/[0.03] border border-white/8 px-4 py-3">
                  <p className="text-2xl font-black text-sky-300 tabular-nums">{roomData.waiting.length}</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">{ar ? "في صالة الانتظار" : "Waiting"}</p>
                </div>
                <div className="rounded-2xl bg-white/[0.03] border border-white/8 px-4 py-3">
                  <p className="text-2xl font-black text-teal-300 tabular-nums">{onHold.length}</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">{ar ? "في الفحص الخارجي" : "In Tests"}</p>
                </div>
              </div>
            </div>
          )}
        </section>

        {/* ── SECONDARY STAGE: LIVE WAITING QUEUE & LAB HOLD (5 cols) ── */}
        <aside className="lg:col-span-5 flex flex-col gap-5">
          {/* Waiting Queue Panel */}
          <div
            className="flex-1 flex flex-col rounded-[2rem] overflow-hidden backdrop-blur-xl"
            style={{
              background: "rgba(11, 18, 36, 0.78)",
              border: "1px solid rgba(255, 255, 255, 0.08)",
            }}
          >
            <div
              className="flex items-center justify-between px-6 py-4"
              style={{ borderBottom: "1px solid rgba(255,255,255,0.07)" }}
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
                <p className="text-base font-semibold text-slate-500">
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
                      className={`flex items-center gap-4 px-6 py-4 transition-colors ${
                        isReturning
                          ? "bg-emerald-500/[0.07]"
                          : isNext
                            ? "bg-amber-500/[0.06]"
                            : ""
                      }`}
                    >
                      <div
                        className={`flex h-12 w-12 sm:h-14 sm:w-14 shrink-0 items-center justify-center rounded-2xl text-xl sm:text-2xl font-black tabular-nums ${
                          isReturning
                            ? "bg-emerald-500/20 border border-emerald-400/35 text-emerald-300"
                            : isNext
                              ? "bg-amber-500/20 border border-amber-400/35 text-amber-300"
                              : "bg-white/[0.05] border border-white/10 text-slate-300"
                        }`}
                      >
                        {apt.queueNumber}
                      </div>

                      <div className="flex-1 min-w-0">
                        <p className="text-base sm:text-xl font-bold text-white truncate">
                          {apt.patient.name}
                        </p>
                        {apt.patient.nameAr && apt.patient.nameAr !== apt.patient.name && (
                          <p className="text-xs text-slate-400 truncate mt-0.5">{apt.patient.nameAr}</p>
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
                background: "rgba(11, 18, 36, 0.72)",
                border: "1px solid rgba(245, 158, 11, 0.2)",
              }}
            >
              <div className="flex items-center justify-between px-5 py-3 border-b border-white/[0.06]">
                <div className="flex items-center gap-2">
                  <FlaskConical className="h-4 w-4 text-amber-400" />
                  <h3 className="text-xs font-bold text-amber-200/90">
                    {ar ? "في الفحص — دوركم محفوظ عند العودة" : "In Test — Priority Kept Upon Return"}
                  </h3>
                </div>
                <span className="text-xs font-bold text-amber-300 tabular-nums">{onHold.length}</span>
              </div>
              <div className="flex flex-wrap gap-2 p-4">
                {onHold.map((apt) => (
                  <div
                    key={apt.id}
                    className="flex items-center gap-2 rounded-xl bg-amber-500/10 border border-amber-400/20 px-3 py-1.5"
                  >
                    <span className="text-sm font-black text-amber-300 tabular-nums">#{apt.queueNumber}</span>
                    <span className="text-xs font-semibold text-white/85">{apt.patient.name}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </aside>
      </main>

      {/* ══════════════════════════════════════════════════
          FOOTER STATUS BAR
      ══════════════════════════════════════════════════ */}
      <footer
        className="relative z-10 flex items-center justify-between gap-4 px-6 sm:px-10 py-3 text-xs text-slate-500"
        style={{ borderTop: "1px solid rgba(255,255,255,0.05)", background: "rgba(5,9,20,0.8)" }}
      >
        <div className="flex items-center gap-2">
          <span
            className="inline-flex h-5 w-5 items-center justify-center rounded-md p-0.5"
            style={{ background: "linear-gradient(145deg, #f8fbff, #e0f2fe)" }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/branding/logo-3d-transparent.webp" alt="" className="h-full w-full object-contain" />
          </span>
          <span className="font-bold text-slate-400">{ar ? "منصة طبيبي الرقمية" : "Tabibee Digital Platform"}</span>
        </div>
        <span className="flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-sky-400 animate-pulse" />
          {ar ? "تحديث حيّ تلقائي" : "Live Auto-Sync"}
        </span>
      </footer>
    </div>
  );
}
