"use client";

import { useState, useTransition, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Stethoscope, Users, ChevronRight, ClipboardList,
  CheckCircle2, Clock, FileText, Phone, Activity,
  PlayCircle, Monitor, Calendar, NotebookPen,
  AlertCircle, DoorOpen, CheckCheck, Banknote,
  FlaskConical, ChevronDown, ArrowRightCircle, CreditCard, Check, Send
} from "lucide-react";
import Button from "@/components/ui/Button";
import Modal from "@/components/ui/Modal";
import Textarea from "@/components/ui/Textarea";
import DoctorAvatar from "@/components/ui/DoctorAvatar";
import PatientChartPanel from "@/components/clinic/PatientChartPanel";
import SmartConsultationModal from "@/components/clinic/SmartConsultationModal";
import DoctorSmartToolbar from "@/components/clinic/DoctorSmartToolbar";
import { callNextPatient, confirmPatientEntry, completeAppointment, holdPatientForTest, setReturnQueuePriority } from "@/app/actions/clinic";
import { formatTime } from "@/lib/utils";
import { listRowStyle, listTileStyle } from "@/components/layout/AppNavRow";
import ExamReviewBadge from "@/components/clinic/ExamReviewBadge";
import SurgeryBadge from "@/components/clinic/SurgeryBadge";
import { getSpecialtyConfig, type SpecialtyConfig } from "@/lib/specialtyConfig";

interface Appointment {
  id: string; appointmentNumber: string; date: Date;
  type: string; status: string; arrivalStatus: string;
  queueNumber: number | null; reason: string | null; isPaid: boolean;
  holdReason?: string | null;
  returnedFromTest?: boolean;
  backFromExam?: boolean;
  returnQueuePriority?: boolean | null;
  diagnosis: string | null; prescription: string | null; notes: string | null;
  patient: { id: string; name: string; nameAr: string | null; phone: string; bloodType: string | null; nationalId: string | null; };
  patientNationalId?: string | null;
}

const typeLabel = (type: string, ar: boolean) => ({
  consultation: ar ? "استشارة" : "Consultation",
  followUp: ar ? "متابعة" : "Follow-up",
  emergency: ar ? "طارئ" : "Emergency",
  procedure: ar ? "إجراء" : "Procedure",
  surgery: ar ? "عملية" : "Surgery",
}[type] ?? type);

export default function DoctorClinicClient({ doctor, queue, deletedBySecretary = [], secretaryNotices = [], locale, specialtyConfig }: {
  doctor: any; queue: Appointment[]; deletedBySecretary?: any[];
  secretaryNotices?: { id: string; actorName: string; summary: string; createdAt: Date | string }[];
  locale: string;
  specialtyConfig?: SpecialtyConfig;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [consultOpen, setConsultOpen] = useState(false);
  const [activeApt, setActiveApt] = useState<Appointment | null>(null);
  const [saving, setSaving] = useState(false);
  const [holdMenuOpen, setHoldMenuOpen] = useState(false);
  const [holdTargetId, setHoldTargetId] = useState<string | null>(null);
  const [selectedHoldTests, setSelectedHoldTests] = useState<string[]>([]);
  const [customHoldNote, setCustomHoldNote] = useState("");

  const resolvedSpecialtyConfig = specialtyConfig ?? getSpecialtyConfig(doctor?.specialty ?? "");
  const holdOptions = resolvedSpecialtyConfig.holdOptions;

  // Auto-refresh every 5 seconds to pick up secretary actions
  useEffect(() => {
    const interval = setInterval(() => router.refresh(), 5000);
    return () => clearInterval(interval);
  }, [router]);

  const ar = locale === "ar";

  const called  = queue.find(a => a.arrivalStatus === "called");
  const current = queue.find(a => a.arrivalStatus === "with_doctor");
  const waiting = queue.filter(a => a.arrivalStatus === "arrived");
  const onHold  = queue.filter(a => a.arrivalStatus === "on_hold");
  const pending = queue.filter(a => a.arrivalStatus === "pending");

  const act = (fn: () => Promise<unknown>) => {
    startTransition(async () => { await fn(); router.refresh(); });
  };

  const handleComplete = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!activeApt) return;
    setSaving(true);
    const fd = new FormData(e.currentTarget);
    await completeAppointment(activeApt.id, doctor.id, {
      diagnosis: fd.get("diagnosis") as string,
      prescription: fd.get("prescription") as string,
      notes: fd.get("notes") as string,
    });
    setSaving(false);
    setConsultOpen(false);
    router.refresh();
  };

  return (
    <div className="space-y-4">

      {secretaryNotices.length > 0 && (
        <div className="rounded-2xl border border-sky-500/30 bg-sky-500/10 p-4 space-y-2">
          <p className="text-sm font-semibold text-sky-200">
            {ar ? "تغييرات السكرتير" : "Secretary changes"}
          </p>
          {secretaryNotices.map((notice) => (
            <div key={notice.id} className="flex items-start justify-between gap-3 text-xs text-sky-100/90">
              <p>
                <span className="font-semibold text-white">{notice.actorName}: </span>
                {notice.summary}
              </p>
              <span className="shrink-0 text-sky-300/60 tabular-nums">
                {new Date(notice.createdAt).toLocaleTimeString(ar ? "ar-IQ" : "en-GB", { hour: "numeric", minute: "2-digit" })}
              </span>
            </div>
          ))}
        </div>
      )}

      {deletedBySecretary.length > 0 && (
        <div className="rounded-2xl border border-rose-500/25 bg-rose-500/10 p-4 space-y-2">
          <p className="text-sm font-semibold text-rose-300">
            {ar ? "مواعيد حذفها السكرتير اليوم" : "Appointments deleted by secretary today"}
          </p>
          {deletedBySecretary.map((apt: any) => (
            <div key={apt.id} className="text-xs text-rose-200/80 flex justify-between gap-2">
              <span>{apt.patient?.name} · {apt.appointmentNumber}</span>
              <span className="text-rose-300/60">{apt.deleteNote}</span>
            </div>
          ))}
        </div>
      )}

      {/* Doctor banner */}
      <div
        className="rounded-2xl overflow-hidden border shadow-sm"
        style={{ background: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
      >
        <div className="px-5 py-4">
          <div className="flex flex-col gap-3.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3.5">
              <DoctorAvatar
                logoUrl={doctor.logoUrl}
                specialtyId={doctor.specialtyId}
                name={doctor.name}
                size="md"
              />
              <div>
                <p className="font-bold text-white text-base">{ar ? doctor.nameAr : doctor.name}</p>
                <p className="text-xs text-sky-400 font-medium">{ar ? doctor.specialty.nameAr : doctor.specialty.name}</p>
              </div>
            </div>
            {/* Quick stats + Display actions */}
            <div className="flex items-center gap-2 text-xs flex-wrap">
              {([
                { n: waiting.length, label: ar ? "انتظار" : "Waiting", dot: "bg-amber-500", badge: "border-amber-500/20 bg-amber-500/10 text-amber-400" },
                { n: onHold.length,  label: ar ? "فحص خارجي" : "In Test", dot: "bg-emerald-500", badge: "border-emerald-500/20 bg-emerald-500/10 text-emerald-400" },
                { n: pending.length, label: ar ? "لم يصلوا" : "Pending", dot: "bg-sky-500", badge: "border-sky-500/20 bg-sky-500/10 text-sky-400" },
              ] as const).map(({ n, label, dot, badge }) => (
                <div
                  key={label}
                  className={`flex items-center gap-2 rounded-xl border px-3 py-1.5 ${badge}`}
                >
                  <span className={`h-2 w-2 rounded-full ${dot}`} />
                  <span className="text-sm font-bold tabular-nums leading-none">{n}</span>
                  <span className="font-medium opacity-90">{label}</span>
                </div>
              ))}
              <div className="flex items-center gap-2 sm:ms-1">
                <Link
                  href={`/${locale}/secretary`}
                  className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
                >
                  <ClipboardList className="h-3.5 w-3.5" />
                  {ar ? "الاستقبال" : "Reception"}
                </Link>
                <Link
                  href={`/${locale}/waiting?d=${doctor.id}`}
                  target="_blank"
                  className="flex items-center gap-1.5 rounded-xl border border-sky-500/25 bg-sky-500/10 px-3.5 py-1.5 text-xs font-semibold text-sky-400 hover:bg-sky-500/15 transition-colors"
                >
                  <Monitor className="h-3.5 w-3.5" />
                  {ar ? "شاشة العرض" : "Waiting Screen"}
                </Link>
              </div>
            </div>
          </div>

          <div className="mt-3.5 pt-3 border-t border-white/8">
            <DoctorSmartToolbar
              doctor={doctor}
              activePatient={current?.patient ?? called?.patient ?? null}
              locale={locale}
            />
          </div>
        </div>
      </div>

      {/* Main grid: 3 columns on large screens */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">

        {/* ── COL 1: Active session ── */}
        <div className="space-y-4 lg:col-span-2">

          {/* Called patient alert */}
          {called && (
            <div className="rounded-2xl border border-yellow-500/40 bg-yellow-500/8 p-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-yellow-500/20 text-yellow-300 font-black text-sm animate-pulse-ring">
                  {called.queueNumber}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-yellow-400/80">{ar ? "⚡ تم النداء — بانتظار الدخول" : "⚡ Called — Awaiting Entry"}</p>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-semibold text-white truncate">{called.patient.name}</p>
                    <ExamReviewBadge holdReason={called.holdReason} arrivalStatus={called.arrivalStatus} ar={ar} />
                    <SurgeryBadge type={called.type} reason={called.reason} ar={ar} />
                  </div>
                </div>
                <Button variant="success" size="sm" className="gap-1.5 shrink-0"
                  onClick={() => act(() => confirmPatientEntry(called.id, doctor.id))} disabled={isPending}>
                  <DoorOpen className="h-4 w-4" />{ar ? "تأكيد الدخول" : "Confirm Entry"}
                </Button>
              </div>
            </div>
          )}

          {/* Current patient card */}
          {current ? (
            <div className="card overflow-hidden" style={{ background: "linear-gradient(135deg, rgba(99,102,241,.13) 0%, rgba(59,130,246,.08) 100%)", borderColor: "rgba(99,102,241,.35)" }}>
              <div className="border-b border-indigo-500/25 px-5 py-3 flex items-center gap-2" style={{ background: "linear-gradient(90deg,rgba(99,102,241,.18),rgba(59,130,246,.1))" }}>
                <Activity className="h-4 w-4 text-blue-400 animate-pulse" />
                <span className="text-sm font-semibold text-blue-300">{ar ? "المريض الحالي" : "Current Patient"}</span>
                <span className="ms-auto text-xs text-blue-400/60 font-mono">#{current.queueNumber} · {formatTime(current.date, locale)}</span>
              </div>
              <div className="p-5">
                <div className="flex items-start gap-4">
                  <div className="patient-avatar" style={{ width:"3.5rem", height:"3.5rem", fontSize:"1.25rem", borderRadius:"1rem", boxShadow:"0 4px 16px rgba(99,102,241,.45)" }}>
                    {current.patient.name[0]}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="text-lg font-bold text-white">{current.patient.name}</h2>
                      <ExamReviewBadge holdReason={current.holdReason} arrivalStatus={current.arrivalStatus} ar={ar} />
                      <SurgeryBadge type={current.type} reason={current.reason} ar={ar} />
                      {current.patient.bloodType && (
                        <span className="rounded-md bg-red-500/15 border border-red-500/25 px-2 py-0.5 text-xs font-bold text-red-400">{current.patient.bloodType}</span>
                      )}
                      {!current.isPaid && (
                        <span className="rounded-md bg-amber-500/15 border border-amber-500/25 px-2 py-0.5 text-xs text-amber-400 flex items-center gap-1">
                          <Banknote className="h-3 w-3" />{ar ? "لم يدفع" : "Unpaid"}
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-0.5 mt-0.5">
                      <p className="text-sm text-slate-500 flex items-center gap-1">
                        <Phone className="h-3.5 w-3.5" />{current.patient.phone}
                      </p>
                      {(current.patient.nationalId || (current as any).patientNationalId) && (
                        <p className="text-sm font-mono font-semibold flex items-center gap-1" style={{ color: "var(--text-2)" }}>
                          <CreditCard className="h-3.5 w-3.5 text-amber-400 shrink-0" />
                          {current.patient.nationalId || (current as any).patientNationalId}
                        </p>
                      )}
                    </div>
                    {current.reason && (
                      <div className="mt-2 flex items-start gap-2 rounded-xl bg-amber-500/8 border border-amber-500/15 px-3 py-2">
                        <AlertCircle className="h-3.5 w-3.5 shrink-0 text-amber-400 mt-0.5" />
                        <p className="text-xs text-amber-300/90">{current.reason}</p>
                      </div>
                    )}
                  </div>
                </div>
                <div className="mt-4 flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={() => { setActiveApt(current); setConsultOpen(true); }}
                    style={{ ...listRowStyle, background: "linear-gradient(180deg, #38bdf8, #0284c7)", color: "#fff", border: "none" }}
                  >
                    <span style={{ ...listTileStyle, background: "rgba(255,255,255,0.18)", color: "#fff", border: "none" }}>
                      <NotebookPen className="h-[18px] w-[18px]" />
                    </span>
                    <span className="min-w-0 flex-1 text-[15px] font-semibold">{ar ? "إنهاء الكشف وتسجيله" : "Complete consultation"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setHoldTargetId(current.id);
                      setSelectedHoldTests([]);
                      setCustomHoldNote("");
                      setHoldMenuOpen(true);
                    }}
                    style={listRowStyle}
                  >
                    <span style={listTileStyle}><FlaskConical className="h-[18px] w-[18px]" /></span>
                    <span className="min-w-0 flex-1 text-[15px] font-semibold" style={{ color: "var(--text-1)" }}>{ar ? "إرسال لفحص" : "Send for a test"}</span>
                  </button>
                  {waiting.length > 0 && (
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => act(() => callNextPatient(doctor.id))}
                      style={listRowStyle}
                    >
                      <span style={listTileStyle}><PlayCircle className="h-[18px] w-[18px]" /></span>
                      <span className="min-w-0 flex-1 text-[15px] font-semibold" style={{ color: "var(--text-1)" }}>{ar ? "التالي" : "Next"}</span>
                    </button>
                  )}
                </div>

                {current.returnedFromTest && (
                  <p className="mt-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs font-semibold text-emerald-300">
                    {ar ? "عاد من الفحص. التحاليل التي رفعها الاستقبال تظهر في الملف أدناه." : "Returned from the test. Results uploaded at reception appear in the file below."}
                  </p>
                )}

                {/* Live consultation attachments & chart */}
                <div className="mt-4 pt-4 border-t border-indigo-500/20">
                  <PatientChartPanel doctorId={doctor.id} patientId={current.patient.id} locale={locale} compact />
                </div>
              </div>
            </div>
          ) : !called && (
            <div className="card p-8 text-center">
              <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-800/60 border border-[#2a3347]">
                <Stethoscope className="h-7 w-7 text-slate-600" />
              </div>
              <p className="text-slate-400 text-sm mb-3">
                {waiting.length > 0 ? (ar ? "اضغط لاستدعاء المريض التالي" : "Press to call next patient") : (ar ? "لا يوجد مرضى في الانتظار" : "No patients waiting")}
              </p>
              {waiting.length > 0 && (
                <Button size="md" className="gap-2 mx-auto" onClick={() => act(() => callNextPatient(doctor.id))} disabled={isPending} loading={isPending}>
                  <PlayCircle className="h-4 w-4" />
                  {ar ? `استدعاء التالي (${waiting.length})` : `Call Next (${waiting.length})`}
                </Button>
              )}
            </div>
          )}

          {/* Waiting queue */}
          {waiting.length > 0 && (
            <div className="card overflow-hidden" style={{ background: "rgba(99,102,241,.06)", borderColor: "rgba(99,102,241,.22)" }}>
              <div className="flex items-center justify-between px-5 py-3.5 border-b border-amber-500/20" style={{ background: "linear-gradient(90deg,rgba(48,176,248,.1),rgba(239,68,68,.06))" }}>
                <h2 className="text-sm font-semibold text-white flex items-center gap-2">
                  <Clock className="h-4 w-4 text-amber-400" />
                  {ar ? "قائمة الانتظار" : "Waiting Queue"}
                  <span className="rounded-full bg-amber-500/15 border border-amber-500/25 px-2 py-0.5 text-xs text-amber-400 font-bold">{waiting.length}</span>
                  {waiting.filter(a => (a as any).backFromExam || (a as any).returnedFromTest).length > 0 && (
                    <span className="flex items-center gap-1 rounded-full bg-emerald-500/15 border border-emerald-500/25 px-2 py-0.5 text-xs text-emerald-400">
                      <FlaskConical className="h-3 w-3" />
                      {waiting.filter(a => (a as any).backFromExam || (a as any).returnedFromTest).length} {ar ? "عائد" : "returning"}
                    </span>
                  )}
                </h2>
                {!current && !called && (
                  <Button size="sm" className="gap-1" onClick={() => act(() => callNextPatient(doctor.id))} disabled={isPending}>
                    <PlayCircle className="h-3.5 w-3.5" />{ar ? "استدعاء" : "Call"}
                  </Button>
                )}
              </div>
              <div className="flex flex-col gap-2" style={{ padding: 12 }}>
                {waiting.map(apt => (
                  <div key={apt.id} style={{ ...listRowStyle, background: (apt as any).returnedFromTest ? "rgba(16,185,129,.08)" : "var(--bg-surface)" }}>
                    <div style={{ ...listTileStyle, color: (apt as any).returnedFromTest ? "#6ee7b7" : "#fbbf24" }}>
                      {apt.queueNumber}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-medium text-white truncate">{apt.patient.name}</p>
                        <ExamReviewBadge holdReason={apt.holdReason} arrivalStatus={apt.arrivalStatus} ar={ar} />
                        <SurgeryBadge type={apt.type} reason={apt.reason} ar={ar} />
                        {((apt as any).backFromExam || (apt as any).returnedFromTest) && (
                          <span className={`shrink-0 flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ${(apt as any).returnedFromTest ? "bg-emerald-500/15 border border-emerald-500/25 text-emerald-400" : "bg-slate-500/15 border border-slate-500/25 text-slate-300"}`}>
                            <FlaskConical className="h-3 w-3" />
                            {(apt as any).returnedFromTest ? (ar ? "أول الطابور" : "Front") : (ar ? "آخر الطابور" : "End")}
                          </span>
                        )}
                        {(apt as any).editNote && (
                          <span className="shrink-0 rounded-full bg-sky-500/15 border border-sky-500/25 px-2 py-0.5 text-[10px] font-semibold text-sky-300">
                            {ar ? "عدّله السكرتير" : "Edited by secretary"}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-xs text-slate-500">{apt.patient.phone}</span>
                        {(apt.patient.nationalId || (apt as any).patientNationalId) && (
                          <span className="font-mono text-[11px] font-semibold flex items-center gap-0.5" style={{ color: "var(--text-3)" }}>
                            <CreditCard className="h-3 w-3 text-amber-400/70 shrink-0" />
                            {apt.patient.nationalId || (apt as any).patientNationalId}
                          </span>
                        )}
                      </div>
                    </div>
                    {((apt as any).backFromExam || (apt as any).returnedFromTest) && (
                      <div className="flex shrink-0 gap-1">
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() => act(() => setReturnQueuePriority(apt.id, doctor.id, true))}
                          className={`rounded-lg border px-2 py-1 text-[11px] font-semibold ${(apt as any).returnedFromTest ? "border-emerald-400 bg-emerald-500/20 text-emerald-300" : "border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/10"}`}
                        >
                          {ar ? "أولوية" : "Priority"}
                        </button>
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() => act(() => setReturnQueuePriority(apt.id, doctor.id, false))}
                          className={`rounded-lg border px-2 py-1 text-[11px] font-semibold ${!(apt as any).returnedFromTest ? "border-slate-400 bg-white/10 text-slate-200" : "border-slate-500/30 text-slate-400 hover:bg-white/5"}`}
                        >
                          {ar ? "بدون" : "None"}
                        </button>
                      </div>
                    )}
                    <span
                      className="shrink-0 rounded-md bg-indigo-500/10 border border-indigo-500/20 px-2 py-1 text-xs font-bold text-indigo-300"
                      style={{ fontVariantNumeric: "tabular-nums" }}
                    >
                      {formatTime(apt.date, locale)}
                    </span>
                    {!apt.isPaid && <Banknote className="h-3.5 w-3.5 text-amber-500/50 shrink-0" />}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* ── COL 2: On Hold + Pending ── */}
        <div className="space-y-4">

          {/* On Hold – patients sent for external test */}
          <div className="card overflow-hidden" style={{ background: "rgba(48,176,248,.05)", borderColor: "rgba(48,176,248,.25)" }}>
            <div className="flex items-center gap-2 px-4 py-3.5 border-b border-orange-500/20" style={{ background: "linear-gradient(90deg,rgba(48,176,248,.12),rgba(16,185,129,.07))" }}>
              <FlaskConical className="h-4 w-4 text-orange-400" />
              <h2 className="text-sm font-semibold text-white">{ar ? "في فحص خارجي" : "External Test"}</h2>
              <span className={`ms-auto rounded-full px-2 py-0.5 text-xs font-bold ${onHold.length > 0 ? "bg-orange-500/15 border border-orange-500/25 text-orange-400" : "bg-slate-700/50 text-slate-600"}`}>
                {onHold.length}
              </span>
            </div>
            <div className="flex flex-col gap-2" style={{ padding: 12 }}>
              {onHold.length === 0 ? (
                <p className="px-5 py-6 text-center text-xs text-slate-700">{ar ? "لا يوجد" : "None"}</p>
              ) : onHold.map(apt => (
                <div key={apt.id} style={{ ...listRowStyle, display: "block" }}>
                  <div className="flex items-center gap-3">
                    <span style={listTileStyle}>{apt.patient.name[0]}</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold text-white truncate">{apt.patient.name}</p>
                      <p className="text-xs text-orange-400/80 flex items-center gap-1">
                        <FlaskConical className="h-3 w-3" />
                        {(apt as any).holdReason ?? (ar ? "فحص خارجي" : "External")}
                      </p>
                    </div>
                  </div>
                  <p className={`text-[11px] font-semibold ${apt.returnQueuePriority === true ? "text-emerald-300" : "text-slate-400"}`}>
                    {apt.returnQueuePriority === true
                      ? (ar ? "سيعود إلى أول الطابور" : "Returns to the front of the queue")
                      : (ar ? "سيعود إلى آخر الطابور" : "Returns to the end of the queue")}
                  </p>
                  <div className="flex flex-col gap-1.5">
                    <Button variant="outline" size="sm" className={`w-full gap-1.5 text-xs border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/10 ${apt.returnQueuePriority === true ? "bg-emerald-500/20" : ""}`}
                      onClick={() => act(() => setReturnQueuePriority(apt.id, doctor.id, true))} disabled={isPending}>
                      <ArrowRightCircle className="h-3.5 w-3.5 shrink-0" />
                      {ar ? "أولوية في الطابور" : "Queue priority"}
                    </Button>
                    <Button variant="outline" size="sm" className={`w-full gap-1.5 text-xs border-slate-500/30 text-slate-300 hover:bg-white/5 ${apt.returnQueuePriority === false ? "bg-white/10" : ""}`}
                      onClick={() => act(() => setReturnQueuePriority(apt.id, doctor.id, false))} disabled={isPending}>
                      {ar ? "بدون أولوية" : "No priority"}
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Pending – not yet arrived */}
          <div className="card overflow-hidden" style={{ background: "rgba(99,102,241,.07)", borderColor: "rgba(99,102,241,.28)" }}>
            <div className="flex items-center gap-2 px-4 py-3.5 border-b border-indigo-500/25" style={{ background: "linear-gradient(90deg,rgba(99,102,241,.18),rgba(139,92,246,.1))" }}>
              <Calendar className="h-4 w-4 text-indigo-400" />
              <h2 className="text-sm font-semibold text-white">{ar ? "لم يصلوا بعد" : "Not Arrived"}</h2>
              <span className="ms-auto rounded-full bg-indigo-500/15 border border-indigo-500/20 px-2 py-0.5 text-xs text-indigo-300 font-bold">{pending.length}</span>
            </div>
            <div className="flex max-h-80 flex-col gap-2 overflow-y-auto" style={{ padding: 12 }}>
              {pending.length === 0 ? (
                <p className="px-5 py-5 text-center text-xs text-slate-700">{ar ? "الجميع وصل" : "All arrived"}</p>
              ) : pending
                  .slice()
                  .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
                  .map((apt, i) => (
                <div key={apt.id} style={listRowStyle}>
                  <span style={listTileStyle}>{i + 1}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[15px] font-semibold" style={{ color: "var(--text-1)" }}>{apt.patient.name}</p>
                    <ExamReviewBadge holdReason={apt.holdReason} arrivalStatus={apt.arrivalStatus} ar={ar} />
                    <SurgeryBadge type={apt.type} reason={apt.reason} ar={ar} />
                  </div>
                  <span
                    className="shrink-0 rounded-md bg-indigo-500/10 border border-indigo-500/20 px-2 py-1 text-[11px] font-bold text-indigo-300"
                    style={{ fontVariantNumeric: "tabular-nums" }}
                  >
                    {formatTime(apt.date, locale)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Nav links */}
          <div className="card p-3 space-y-0.5">
            {[
              { href: `/${locale}/doctor/patients`, icon: Users, label: ar ? "مرضاي" : "My Patients" },
              { href: `/${locale}/doctor/appointments`, icon: FileText, label: ar ? "سجل المواعيد" : "Archive" },
            ].map(({ href, icon: Icon, label }) => (
              <Link key={href} href={href}
                className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs text-slate-500 hover:text-slate-200 hover:bg-white/5 transition-colors">
                <Icon className="h-4 w-4 shrink-0" /><span className="flex-1">{label}</span>
                <ChevronRight className="h-3.5 w-3.5 opacity-30 rtl:rotate-180" />
              </Link>
            ))}
          </div>
        </div>
      </div>

      {/* Hold for Test Modal */}
      {holdMenuOpen && holdTargetId && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setHoldMenuOpen(false)} />
          <div className="relative w-full max-w-md rounded-2xl border border-[#2a3347] bg-[#111827] shadow-2xl overflow-hidden animate-fade-up">
            <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-[#1e2536]">
              <div className="flex items-start gap-2.5">
                <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 border border-amber-500/25">
                  <FlaskConical className="h-4 w-4 text-amber-400" />
                </div>
                <div>
                  <h3 className="font-semibold text-white text-sm">
                    {ar ? resolvedSpecialtyConfig.holdSectionTitle?.ar ?? "إرسال لفحص" : resolvedSpecialtyConfig.holdSectionTitle?.en ?? "Send for Test"}
                  </h3>
                  {doctor?.specialty && (
                    <p className="text-[11px] text-amber-300/80 mt-0.5">
                      {ar ? `فحوصات مخصصة لتخصص ${doctor.specialty.nameAr}` : `Tailored for ${doctor.specialty.name}`}
                    </p>
                  )}
                </div>
              </div>
              <button type="button" onClick={() => setHoldMenuOpen(false)} className="text-slate-500 hover:text-slate-300 text-xl leading-none px-1">×</button>
            </div>

            <div className="p-3 max-h-72 overflow-y-auto space-y-1.5">
              {holdOptions.map((opt) => {
                const label = ar ? opt.labelAr : opt.labelEn;
                const checked = selectedHoldTests.includes(label);
                return (
                  <div
                    key={opt.value}
                    className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 transition-colors ${
                      checked
                        ? "border-amber-500/45 bg-amber-500/12 text-amber-100"
                        : "border-white/5 bg-white/[0.02] text-slate-300 hover:bg-amber-500/8 hover:border-amber-500/25"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedHoldTests((prev) =>
                          prev.includes(label) ? prev.filter((item) => item !== label) : [...prev, label]
                        )
                      }
                      className="flex flex-1 items-center gap-2.5 text-start text-xs sm:text-sm leading-snug"
                    >
                      <span
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition ${
                          checked
                            ? "border-amber-400 bg-amber-500 text-slate-950"
                            : "border-slate-600 bg-slate-900/60"
                        }`}
                      >
                        {checked && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                      </span>
                      <span className="flex-1">{label}</span>
                    </button>
                    <button
                      type="button"
                      title={ar ? "إرسال فوري لهذا الفحص" : "Instant send"}
                      onClick={() => {
                        const target = holdTargetId;
                        setHoldMenuOpen(false);
                        setHoldTargetId(null);
                        setSelectedHoldTests([]);
                        setCustomHoldNote("");
                        act(() => holdPatientForTest(target, doctor.id, label));
                      }}
                      className="shrink-0 rounded-lg border border-amber-500/25 bg-amber-500/10 px-2 py-1 text-[11px] font-semibold text-amber-300 hover:bg-amber-500/20 transition"
                    >
                      {ar ? "إرسال" : "Send"}
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="border-t border-[#1e2536] p-3.5 space-y-2.5 bg-[#0c1220]">
              <input
                type="text"
                value={customHoldNote}
                onChange={(e) => setCustomHoldNote(e.target.value)}
                placeholder={ar ? "أو اكتب فحصاً محدداً / ملاحظة إضافية..." : "Or write a custom test / note..."}
                className="w-full rounded-xl border border-white/10 bg-[#111827] px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-500/40"
              />
              <div className="flex gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  className="shrink-0"
                  onClick={() => setHoldMenuOpen(false)}
                >
                  {ar ? "إلغاء" : "Cancel"}
                </Button>
                <Button
                  size="sm"
                  disabled={selectedHoldTests.length === 0 && !customHoldNote.trim()}
                  onClick={() => {
                    const parts = [...selectedHoldTests];
                    if (customHoldNote.trim()) parts.push(customHoldNote.trim());
                    const reason = parts.join(" + ");
                    if (!reason) return;
                    const target = holdTargetId;
                    setHoldMenuOpen(false);
                    setHoldTargetId(null);
                    setSelectedHoldTests([]);
                    setCustomHoldNote("");
                    act(() => holdPatientForTest(target, doctor.id, reason));
                  }}
                  className="flex-1 gap-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold"
                >
                  <Send className="h-3.5 w-3.5" />
                  {selectedHoldTests.length > 0
                    ? ar
                      ? `إرسال للفحص (${selectedHoldTests.length})`
                      : `Send for Test (${selectedHoldTests.length})`
                    : ar
                      ? "إرسال للفحص"
                      : "Send for Test"}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Smart Consultation Modal (Voice-to-Rx + Quick Templates + Cross-Clinic Safety + Case-to-Post) */}
      <SmartConsultationModal
        isOpen={consultOpen}
        onClose={() => setConsultOpen(false)}
        appointment={activeApt}
        doctor={doctor}
        locale={locale}
        onCompleted={() => router.refresh()}
      />
    </div>
  );
}
