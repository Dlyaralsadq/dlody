"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Radio,
  Navigation,
  Clock,
  Sparkles,
  ArrowLeftRight,
  BellRing,
  X,
  RefreshCw,
} from "lucide-react";
import {
  getPatientLiveQueueRadar,
  leaveDoctorWaitlist,
  type LiveQueueRadarItem,
} from "@/app/actions/smartPatientSuite";

export default function LiveQueueRadarBanner({
  locale,
  initialRadar,
  waitlistEntries: initialWaitlist,
  referrals,
  live = true,
}: {
  locale: string;
  initialRadar: LiveQueueRadarItem[];
  waitlistEntries: Array<{
    id: string;
    doctorId: string;
    status: string;
    notifiedSlotIso?: string | null;
    doctor: { id: string; name: string; nameAr: string; specialty: { name: string; nameAr: string } };
  }>;
  referrals: Array<{
    id: string;
    urgency: string;
    reason: string;
    status: string;
    fromDoctor: { name: string; nameAr: string; specialty: { name: string; nameAr: string } };
    toDoctor: { id: string; name: string; nameAr: string; clinicAddress: string | null; specialty: { name: string; nameAr: string } };
  }>;
  live?: boolean;
}) {
  const ar = locale === "ar";
  const [radar, setRadar] = useState<LiveQueueRadarItem[]>(initialRadar);
  const [waitlist, setWaitlist] = useState(initialWaitlist);
  const [refreshing, setRefreshing] = useState(false);

  // Live poll every 15 seconds if patient has an appointment today
  useEffect(() => {
    if (!live || radar.length === 0) return;
    const timer = setInterval(() => {
      getPatientLiveQueueRadar()
        .then(setRadar)
        .catch(() => undefined);
    }, 15000);
    return () => clearInterval(timer);
  }, [radar.length, live]);

  async function manualRefresh() {
    setRefreshing(true);
    try {
      const fresh = await getPatientLiveQueueRadar();
      setRadar(fresh);
    } finally {
      setRefreshing(false);
    }
  }

  async function handleDismissWaitlist(id: string) {
    await leaveDoctorWaitlist(id);
    setWaitlist((prev) => prev.filter((w) => w.id !== id));
  }

  const notifiedWaitlist = waitlist.filter((w) => w.status === "notified");
  const pendingReferrals = referrals.filter((r) => r.status === "pending");

  if (radar.length === 0 && notifiedWaitlist.length === 0 && pendingReferrals.length === 0) {
    return null;
  }

  return (
    <div className="space-y-3">
      {/* 1. LIVE REMOTE QUEUE RADAR ("غادر بيتك الآن") */}
      {radar.map((item) => {
        const isUrgent =
          item.arrivalStatus === "called" ||
          item.arrivalStatus === "with_doctor" ||
          (item.patientsAhead <= 2 && item.recommendedLeaveInMinutes <= 25);

        const estEntry = new Date(item.estimatedEntryIso).toLocaleTimeString(
          ar ? "ar-IQ" : "en-US",
          { hour: "2-digit", minute: "2-digit" }
        );

        return (
          <div
            key={item.appointmentId}
            className="rounded-2xl border p-4 space-y-3 relative overflow-hidden"
            style={{
              borderColor: isUrgent ? "rgba(16, 185, 129, 0.45)" : "rgba(14, 165, 233, 0.35)",
              background: isUrgent
                ? "linear-gradient(135deg, rgba(16,185,129,0.14) 0%, rgba(14,165,233,0.08) 100%)"
                : "linear-gradient(135deg, rgba(14,165,233,0.12) 0%, rgba(20,184,166,0.06) 100%)",
            }}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="relative flex h-3 w-3">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500" />
                </span>
                <span className="text-xs font-black text-emerald-400">
                  {ar ? "عداد الدور الحي عن بُعد — اليوم" : "Live Remote Queue Radar — Today"}
                </span>
              </div>
              <button
                type="button"
                onClick={manualRefresh}
                className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 transition"
                title={ar ? "تحديث الدور" : "Refresh"}
              >
                <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
              </button>
            </div>

            <div>
              <p className="text-sm font-black" style={{ color: "var(--text-1)" }}>
                {ar ? item.doctor.nameAr : item.doctor.name}
                <span className="text-xs font-semibold text-sky-400 ms-2">
                  ({ar ? item.doctor.specialtyAr : item.doctor.specialtyEn})
                </span>
              </p>
            </div>

            {/* Live Counters Grid */}
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl bg-black/20 border border-white/8 p-2.5">
                <p className="text-[10px] text-slate-400">{ar ? "أمامك الآن" : "Ahead of you"}</p>
                <p className="text-xl font-black text-white tabular-nums">{item.patientsAhead}</p>
              </div>
              <div className="rounded-xl bg-black/20 border border-white/8 p-2.5">
                <p className="text-[10px] text-slate-400">{ar ? "رقمك / الحالي" : "Your # / Now"}</p>
                <p className="text-base font-black text-sky-300 tabular-nums mt-0.5">
                  {item.myQueueNumber ? `#${item.myQueueNumber}` : "—"} /{" "}
                  {item.currentWithDoctorQueue ? `#${item.currentWithDoctorQueue}` : "—"}
                </p>
              </div>
              <div className="rounded-xl bg-black/20 border border-white/8 p-2.5">
                <p className="text-[10px] text-slate-400">{ar ? "الدخول المتوقع" : "Est. Entry"}</p>
                <p className="text-sm font-black text-emerald-300 tabular-nums mt-1">{estEntry}</p>
              </div>
            </div>

            {/* Clinic Delay Notice if active */}
            {item.doctorDelayMinutes > 0 && (
              <div className="rounded-xl border border-amber-500/35 bg-amber-500/12 px-3 py-2 text-[11px] font-semibold text-amber-200 flex items-center gap-2">
                <Clock className="h-3.5 w-3.5 text-amber-400 shrink-0" />
                <span>
                  {ar
                    ? `تنويه من العيادة: تأخير طارئ +${item.doctorDelayMinutes} دقيقة${item.doctorDelayNote ? ` (${item.doctorDelayNote})` : ""} — تم تعديل وقتك تلقائياً`
                    : `Clinic delay +${item.doctorDelayMinutes}m — your estimated entry was updated`}
                </span>
              </div>
            )}

            {/* Smart "Leave Home Now" Recommendation */}
            <div className="rounded-xl bg-white/[0.06] border border-white/10 px-3.5 py-2.5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold text-white">
                <Radio className="h-4 w-4 text-emerald-400 shrink-0" />
                <span>
                  {item.arrivalStatus === "called"
                    ? ar
                      ? "🔔 يتم النداء باسمك الآن — تفضّل بالدخول لغرفة الطبيب!"
                      : "🔔 Your name is being called now!"
                    : item.arrivalStatus === "arrived"
                      ? ar
                        ? `أنت مسجّل في الانتظار — تبقّى حوالي ${item.minutesUntilTurn} دقيقة لدخولك`
                        : `Checked in — ~${item.minutesUntilTurn} min until entry`
                      : item.recommendedLeaveInMinutes === 0
                        ? ar
                          ? "🚗 غادر بيتك الآن للوصول على موعد دخولك بدون انتظار طويل!"
                          : "🚗 Leave home now to arrive right on turn!"
                        : ar
                          ? `🏡 استرح في بيتك — ننصحك بالانطلاق للعيادة بعد ${item.recommendedLeaveInMinutes} دقيقة`
                          : `🏡 Relax at home — leave in ${item.recommendedLeaveInMinutes} min`}
                </span>
              </div>
              {item.doctor.clinicAddress && (
                <span className="text-[10px] text-slate-300 shrink-0 hidden sm:inline">
                  <Navigation className="h-3 w-3 inline me-1 text-sky-400" />
                  {item.doctor.clinicAddress}
                </span>
              )}
            </div>
          </div>
        );
      })}

      {/* 2. SMART WAITLIST SLOT-FREED ALERTS */}
      {notifiedWaitlist.map((w) => {
        const slotStr = w.notifiedSlotIso
          ? new Date(w.notifiedSlotIso).toLocaleDateString(ar ? "ar-IQ" : "en-US", {
              month: "short",
              day: "numeric",
              hour: "2-digit",
              minute: "2-digit",
            })
          : "";
        return (
          <div
            key={w.id}
            className="rounded-2xl border border-amber-400/45 bg-amber-500/12 p-4 flex items-center justify-between gap-3"
          >
            <div className="flex items-start gap-3">
              <BellRing className="h-5 w-5 text-amber-400 shrink-0 mt-0.5 animate-bounce" />
              <div>
                <p className="text-xs font-black text-amber-300">
                  {ar ? "⚡ رادار المقعد الشاغر: توفر موعد أقرب الآن!" : "⚡ Earlier Slot Just Opened!"}
                </p>
                <p className="text-xs text-white mt-0.5">
                  {ar ? w.doctor.nameAr : w.doctor.name}
                  {slotStr ? ` — ${slotStr}` : ""}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Link
                href={`/${locale}/patient/book/${w.doctorId}`}
                className="rounded-xl bg-amber-500 hover:bg-amber-400 px-3 py-1.5 text-xs font-black text-slate-950 transition"
              >
                {ar ? "احجزه فوراً" : "Book Now"}
              </Link>
              <button
                type="button"
                onClick={() => handleDismissWaitlist(w.id)}
                className="p-1 text-slate-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        );
      })}

      {/* 3. INCOMING SMART DOCTOR-TO-DOCTOR REFERRALS */}
      {pendingReferrals.map((ref) => (
        <div
          key={ref.id}
          className="rounded-2xl border border-teal-500/40 bg-teal-500/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <ArrowLeftRight className="h-4 w-4 text-teal-400" />
              <span className="text-xs font-black text-teal-300">
                {ar ? "تحويل طبي رقمي جاهز للحجز" : "Smart Medical Referral"}
              </span>
              {ref.urgency === "urgent" && (
                <span className="rounded-md bg-rose-500/25 px-2 py-0.5 text-[10px] font-bold text-rose-300">
                  {ar ? "عاجل" : "Urgent"}
                </span>
              )}
            </div>
            <p className="text-sm font-bold text-white">
              {ar
                ? `من ${ref.fromDoctor.nameAr} إلى ${ref.toDoctor.nameAr} (${ref.toDoctor.specialty.nameAr})`
                : `From ${ref.fromDoctor.name} to ${ref.toDoctor.name}`}
            </p>
            <p className="text-xs text-slate-300">{ref.reason}</p>
          </div>
          <Link
            href={`/${locale}/patient/book/${ref.toDoctor.id}`}
            className="shrink-0 inline-flex items-center justify-center gap-1.5 rounded-xl bg-teal-500 hover:bg-teal-400 px-4 py-2 text-xs font-black text-slate-950 transition"
          >
            <Sparkles className="h-3.5 w-3.5" />
            {ar ? "احجز موعد التحويل" : "Book Referral"}
          </Link>
        </div>
      ))}
    </div>
  );
}
