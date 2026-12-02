"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ClockAlert,
  ArrowLeftRight,
  Sparkles,
  Search,
  Send,
  CheckCircle2,
  Inbox,
  Phone,
  AlertTriangle,
} from "lucide-react";
import Modal from "@/components/ui/Modal";
import Button from "@/components/ui/Button";
import {
  broadcastClinicDelay,
  completeReferralWithOutcome,
  createDoctorReferral,
  getDoctorReferrals,
  publishCaseEducationalPost,
  searchReferrableDoctors,
} from "@/app/actions/smartDoctorSuite";
import { generateEducationalPostFromCase } from "@/lib/clinicalIntelligence";

interface ActivePatientLite {
  id: string;
  name: string;
  phone: string;
  nationalId: string | null;
}

export default function DoctorSmartToolbar({
  doctor,
  activePatient,
  locale,
}: {
  doctor: {
    id: string;
    name: string;
    nameAr: string;
    delayMinutes?: number;
    delayNote?: string | null;
    delayUpdatedAt?: Date | string | null;
    specialty: { id: string; name: string; nameAr: string };
  };
  activePatient?: ActivePatientLite | null;
  locale: string;
}) {
  const ar = locale === "ar";
  const router = useRouter();

  // Check if doctor has an active delay set today
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const activeDelay =
    doctor.delayUpdatedAt && new Date(doctor.delayUpdatedAt) >= startOfToday
      ? (doctor.delayMinutes ?? 0)
      : 0;

  // Delay modal state
  const [delayOpen, setDelayOpen] = useState(false);
  const [delayMins, setDelayMins] = useState<number>(activeDelay || 30);
  const [delayReason, setDelayReason] = useState(doctor.delayNote ?? "");
  const [shiftApts, setShiftApts] = useState(true);
  const [savingDelay, setSavingDelay] = useState(false);
  const [delayFeedback, setDelayFeedback] = useState("");

  // Referrals modal state
  const [refOpen, setRefOpen] = useState(false);
  const [refTab, setRefTab] = useState<"send" | "inbox">("send");
  const [incomingRefs, setIncomingRefs] = useState<any[]>([]);
  const [outgoingRefs, setOutgoingRefs] = useState<any[]>([]);
  const [docSearch, setDocSearch] = useState("");
  const [docOptions, setDocOptions] = useState<any[]>([]);
  const [selectedToDoc, setSelectedToDoc] = useState<any | null>(null);
  const [refPatName, setRefPatName] = useState("");
  const [refPatPhone, setRefPatPhone] = useState("");
  const [refPatNid, setRefPatNid] = useState("");
  const [refUrgency, setRefUrgency] = useState<"routine" | "priority" | "urgent">("priority");
  const [refReason, setRefReason] = useState("");
  const [refSummary, setRefSummary] = useState("");
  const [sendingRef, setSendingRef] = useState(false);
  const [refSentOk, setRefSentOk] = useState(false);
  const [outcomeNotes, setOutcomeNotes] = useState<Record<string, string>>({});

  // Case-to-Post Studio modal state
  const [studioOpen, setStudioOpen] = useState(false);
  const [studioTopic, setStudioTopic] = useState("");
  const [studioAdvice, setStudioAdvice] = useState("");
  const [studioDraft, setStudioDraft] = useState("");
  const [publishingStudio, setPublishingStudio] = useState(false);
  const [studioPublished, setStudioPublished] = useState(false);

  // Load referral counts
  useEffect(() => {
    getDoctorReferrals(doctor.id)
      .then((res) => {
        setIncomingRefs(res.incoming);
        setOutgoingRefs(res.outgoing);
      })
      .catch(() => undefined);
  }, [doctor.id]);

  // Pre-fill active patient when opening Referral modal
  useEffect(() => {
    if (!refOpen) return;
    if (activePatient) {
      setRefPatName(activePatient.name);
      setRefPatPhone(activePatient.phone);
      setRefPatNid(activePatient.nationalId ?? "");
    }
    searchReferrableDoctors(doctor.id, docSearch)
      .then(setDocOptions)
      .catch(() => undefined);
  }, [refOpen, activePatient, doctor.id, docSearch]);

  const pendingIncomingCount = incomingRefs.filter((r) => r.status === "pending").length;

  async function handleApplyDelay(mins: number) {
    setSavingDelay(true);
    setDelayFeedback("");
    const res = await broadcastClinicDelay(doctor.id, mins, delayReason, shiftApts);
    setSavingDelay(false);
    if (res.success) {
      setDelayFeedback(
        mins === 0
          ? ar
            ? "✓ تم إلغاء التأخير وإشعار المراجعين بانتظام الدوام."
            : "Delay cleared."
          : ar
            ? `✓ تم تعميم التأخير (${mins} د) وتحديث أوقات ${res.shiftedCount} موعد لليوم.`
            : `Broadcasted ${mins}m delay (${res.shiftedCount} appointments shifted).`
      );
      router.refresh();
      setTimeout(() => {
        setDelayOpen(false);
        setDelayFeedback("");
      }, 1400);
    }
  }

  async function handleSendReferral(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedToDoc || !refPatName.trim() || !refReason.trim()) return;
    setSendingRef(true);
    const res = await createDoctorReferral({
      fromDoctorId: doctor.id,
      toDoctorId: selectedToDoc.id,
      patientId: activePatient?.id,
      patientName: refPatName,
      patientPhone: refPatPhone,
      patientNationalId: refPatNid,
      urgency: refUrgency,
      reason: refReason,
      clinicalSummary: refSummary,
    });
    setSendingRef(false);
    if (res.success) {
      setRefSentOk(true);
      const updated = await getDoctorReferrals(doctor.id);
      setIncomingRefs(updated.incoming);
      setOutgoingRefs(updated.outgoing);
      setTimeout(() => {
        setRefSentOk(false);
        setRefReason("");
        setRefSummary("");
        setSelectedToDoc(null);
      }, 1800);
    }
  }

  async function handleCompleteReferral(refId: string) {
    const note = outcomeNotes[refId] ?? "";
    const res = await completeReferralWithOutcome(refId, doctor.id, note);
    if (res.success) {
      const updated = await getDoctorReferrals(doctor.id);
      setIncomingRefs(updated.incoming);
      setOutgoingRefs(updated.outgoing);
    }
  }

  function handleGenerateStudioDraft() {
    if (!studioTopic.trim()) return;
    setStudioDraft(
      generateEducationalPostFromCase({
        diagnosis: studioTopic,
        generalNotes: studioAdvice,
        specialtyAr: doctor.specialty.nameAr,
        specialtyEn: doctor.specialty.name,
        locale,
      })
    );
  }

  async function handlePublishStudio() {
    if (!studioDraft.trim()) return;
    setPublishingStudio(true);
    const res = await publishCaseEducationalPost(doctor.id, studioDraft);
    setPublishingStudio(false);
    if (res.success) {
      setStudioPublished(true);
      setTimeout(() => {
        setStudioOpen(false);
        setStudioPublished(false);
        setStudioTopic("");
        setStudioAdvice("");
        setStudioDraft("");
      }, 1200);
    }
  }

  return (
    <>
      <div className="flex flex-wrap items-center gap-2.5">
        {/* 1. Emergency Clinic Delay Broadcast */}
        <button
          type="button"
          onClick={() => setDelayOpen(true)}
          className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-bold transition ${
            activeDelay > 0
              ? "border-amber-500/45 bg-amber-500/15 text-amber-300"
              : "border-white/10 bg-white/[0.04] text-slate-200 hover:border-amber-500/35 hover:bg-amber-500/10"
          }`}
        >
          <ClockAlert className="h-4 w-4 text-amber-400" />
          {activeDelay > 0
            ? ar
              ? `تأخير معلن اليوم: +${activeDelay} دقيقة`
              : `Active Delay: +${activeDelay}m`
            : ar
              ? "تأخير طارئ للعيادة"
              : "Emergency Delay Shift"}
        </button>

        {/* 2. Closed-Loop Doctor-to-Doctor Smart Referral */}
        <button
          type="button"
          onClick={() => {
            setRefTab(pendingIncomingCount > 0 && !activePatient ? "inbox" : "send");
            setRefOpen(true);
          }}
          className="inline-flex items-center gap-2 rounded-xl border border-teal-500/30 bg-teal-500/10 hover:bg-teal-500/18 px-3.5 py-2 text-xs font-bold text-teal-300 transition"
        >
          <ArrowLeftRight className="h-4 w-4" />
          {ar ? "التحويل الطبي لزميل" : "Smart Doctor Referral"}
          {pendingIncomingCount > 0 && (
            <span className="rounded-full bg-rose-500 px-1.5 py-0.5 text-[10px] font-black text-white leading-none">
              {pendingIncomingCount}
            </span>
          )}
        </button>

        {/* 3. Case-to-Post Studio */}
        <button
          type="button"
          onClick={() => setStudioOpen(true)}
          className="inline-flex items-center gap-2 rounded-xl border border-sky-500/30 bg-sky-500/10 hover:bg-sky-500/18 px-3.5 py-2 text-xs font-bold text-sky-300 transition"
        >
          <Sparkles className="h-4 w-4" />
          {ar ? "استوديو نصيحة من حالة" : "Case-to-Post Studio"}
        </button>
      </div>

      {/* ══ MODAL 1: Emergency Delay Shift ══ */}
      <Modal
        isOpen={delayOpen}
        onClose={() => setDelayOpen(false)}
        title={ar ? "بث تأخير طارئ للعيادة وإزاحة المواعيد" : "Emergency Clinic Delay Broadcast"}
        size="md"
      >
        <div className="space-y-4">
          <p className="text-xs text-slate-400 leading-relaxed">
            {ar
              ? "عند التأخر بسبب عملية جراحية أو ظرف طارئ، اختر مدة التأخير وسيتم فوراً تحديث شاشة الانتظار وعداد الدور الحي لدى جميع مرضى اليوم لتفادي تكدّس المراجعين."
              : "Broadcast a clinic delay to automatically shift today's pending appointments and update patients' live queue radar."}
          </p>

          <div className="grid grid-cols-4 gap-2">
            {[15, 30, 45, 60].map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setDelayMins(m)}
                className={`rounded-xl border py-2.5 text-xs font-bold transition ${
                  delayMins === m
                    ? "border-amber-400 bg-amber-500/20 text-amber-200"
                    : "border-white/10 bg-white/[0.03] text-slate-300 hover:bg-white/8"
                }`}
              >
                +{m} {ar ? "دقيقة" : "min"}
              </button>
            ))}
          </div>

          <div>
            <label className="form-label">{ar ? "سبب موجز يظهر للمراجعين (اختياري)" : "Short note for patients (optional)"}</label>
            <input
              value={delayReason}
              onChange={(e) => setDelayReason(e.target.value)}
              placeholder={ar ? "مثال: ظرف طارئ في المستشفى — نعتذر عن التأخير" : "e.g. Emergency hospital procedure"}
              className="form-input w-full"
            />
          </div>

          <label className="flex items-center gap-2.5 text-xs text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={shiftApts}
              onChange={(e) => setShiftApts(e.target.checked)}
              className="rounded border-white/20"
            />
            {ar
              ? "إزاحة أوقات مواعيد اليوم المتبقية تلقائياً بنفس المدة"
              : "Automatically shift today's remaining appointment times"}
          </label>

          {delayFeedback && (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/12 px-3 py-2.5 text-xs text-emerald-300">
              {delayFeedback}
            </div>
          )}

          <div className="flex items-center justify-between gap-2 pt-2">
            {activeDelay > 0 ? (
              <Button
                variant="secondary"
                disabled={savingDelay}
                onClick={() => handleApplyDelay(0)}
              >
                {ar ? "إلغاء التأخير (دوام اعتيادي)" : "Clear Delay"}
              </Button>
            ) : (
              <div />
            )}
            <Button onClick={() => handleApplyDelay(delayMins)} loading={savingDelay}>
              <AlertTriangle className="h-4 w-4" />
              {ar ? `اعتماد وتعميم (+${delayMins} د)` : `Broadcast +${delayMins}m Delay`}
            </Button>
          </div>
        </div>
      </Modal>

      {/* ══ MODAL 2: Doctor-to-Doctor Smart Referral ══ */}
      <Modal
        isOpen={refOpen}
        onClose={() => setRefOpen(false)}
        title={ar ? "التحويل الطبي الرقمي المغلق بين أطباء المنصة" : "Doctor-to-Doctor Smart Referral"}
        size="lg"
      >
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setRefTab("send")}
              className={`rounded-xl border py-2 text-xs font-bold transition ${
                refTab === "send"
                  ? "border-teal-500/50 bg-teal-500/15 text-teal-300"
                  : "border-white/10 text-slate-400"
              }`}
            >
              {ar ? "إرسال تحويل لزميل" : "Send Referral"}
            </button>
            <button
              type="button"
              onClick={() => setRefTab("inbox")}
              className={`rounded-xl border py-2 text-xs font-bold transition flex items-center justify-center gap-1.5 ${
                refTab === "inbox"
                  ? "border-sky-500/50 bg-sky-500/15 text-sky-300"
                  : "border-white/10 text-slate-400"
              }`}
            >
              <Inbox className="h-3.5 w-3.5" />
              {ar ? `الواردة والصادرة (${incomingRefs.length + outgoingRefs.length})` : "Referrals Box"}
            </button>
          </div>

          {refTab === "send" ? (
            <form onSubmit={handleSendReferral} className="space-y-3.5">
              {refSentOk && (
                <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/12 px-4 py-2.5 text-xs text-emerald-300 flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4" />
                  {ar
                    ? "تم إرسال التحويل الطبي فوراً للطبيب الزميل ولحساب المريض!"
                    : "Referral sent to specialist and patient account!"}
                </div>
              )}

              {/* Specialist picker */}
              <div className="space-y-2">
                <label className="form-label">{ar ? "اختر الطبيب المُحال إليه *" : "Target Specialist *"}</label>
                <div className="relative">
                  <Search className="absolute start-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-500" />
                  <input
                    value={docSearch}
                    onChange={(e) => setDocSearch(e.target.value)}
                    placeholder={ar ? "ابحث باسم الطبيب أو المنطقة..." : "Search doctor name or area..."}
                    className="form-input w-full ps-9 text-xs"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-36 overflow-y-auto p-1">
                  {docOptions.map((d) => {
                    const active = selectedToDoc?.id === d.id;
                    return (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => setSelectedToDoc(d)}
                        className={`text-start rounded-xl border p-2.5 transition ${
                          active
                            ? "border-teal-400 bg-teal-500/15 text-white"
                            : "border-white/8 bg-white/[0.02] text-slate-300 hover:bg-white/5"
                        }`}
                      >
                        <p className="text-xs font-bold truncate">{ar ? d.nameAr : d.name}</p>
                        <p className="text-[11px] text-teal-400 truncate">
                          {ar ? d.specialty.nameAr : d.specialty.name}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div>
                  <label className="form-label">{ar ? "اسم المريض *" : "Patient Name *"}</label>
                  <input
                    required
                    value={refPatName}
                    onChange={(e) => setRefPatName(e.target.value)}
                    className="form-input w-full text-xs"
                  />
                </div>
                <div>
                  <label className="form-label">{ar ? "هاتف المريض *" : "Patient Phone *"}</label>
                  <input
                    required
                    dir="ltr"
                    value={refPatPhone}
                    onChange={(e) => setRefPatPhone(e.target.value)}
                    className="form-input w-full text-xs"
                  />
                </div>
                <div>
                  <label className="form-label">{ar ? "درجة الأهمية" : "Urgency"}</label>
                  <select
                    value={refUrgency}
                    onChange={(e) => setRefUrgency(e.target.value as any)}
                    className="form-input w-full text-xs"
                  >
                    <option value="routine">{ar ? "اعتيادي" : "Routine"}</option>
                    <option value="priority">{ar ? "أولوية قريبة" : "Priority"}</option>
                    <option value="urgent">{ar ? "عاجل جداً" : "Urgent"}</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="form-label">{ar ? "سبب التحويل والسؤال السريري *" : "Referral Reason *"}</label>
                <input
                  required
                  value={refReason}
                  onChange={(e) => setRefReason(e.target.value)}
                  placeholder={ar ? "مثال: تقييم إيكو القلب واستبعاد تضيق الصمام الأبهري" : "Clinical question..."}
                  className="form-input w-full text-xs"
                />
              </div>

              <div>
                <label className="form-label">{ar ? "ملخص الفحوصات والأدوية الحالية" : "Clinical Summary"}</label>
                <textarea
                  rows={2}
                  value={refSummary}
                  onChange={(e) => setRefSummary(e.target.value)}
                  className="form-input w-full text-xs resize-none"
                />
              </div>

              <div className="flex justify-end">
                <Button type="submit" loading={sendingRef} disabled={!selectedToDoc}>
                  <Send className="h-3.5 w-3.5" />
                  {ar ? "إرسال التحويل الطبي" : "Send Referral"}
                </Button>
              </div>
            </form>
          ) : (
            <div className="space-y-4 max-h-96 overflow-y-auto">
              <div>
                <p className="text-xs font-bold text-teal-400 mb-2">
                  {ar ? `التحويلات الواردة إليك (${incomingRefs.length})` : `Incoming (${incomingRefs.length})`}
                </p>
                {incomingRefs.length === 0 ? (
                  <p className="text-xs text-slate-500 py-3">{ar ? "لا توجد تحويلات واردة بعد." : "No incoming referrals."}</p>
                ) : (
                  <div className="space-y-2.5">
                    {incomingRefs.map((r) => (
                      <div key={r.id} className="rounded-xl border border-white/10 bg-white/[0.03] p-3 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <p className="text-xs font-bold text-white">{r.patientName}</p>
                            <p className="text-[11px] text-sky-400">
                              {ar ? "محوّل من: " : "From: "}
                              {ar ? r.fromDoctor.nameAr : r.fromDoctor.name} ({ar ? r.fromDoctor.specialty.nameAr : r.fromDoctor.specialty.name})
                            </p>
                          </div>
                          <span
                            className={`rounded-lg px-2 py-0.5 text-[10px] font-bold ${
                              r.urgency === "urgent"
                                ? "bg-rose-500/20 text-rose-300"
                                : "bg-amber-500/20 text-amber-300"
                            }`}
                          >
                            {r.urgency === "urgent" ? (ar ? "عاجل" : "Urgent") : ar ? "أولوية" : "Priority"}
                          </span>
                        </div>
                        <p className="text-xs text-slate-200">{r.reason}</p>
                        {r.clinicalSummary && <p className="text-[11px] text-slate-400">{r.clinicalSummary}</p>}
                        <p className="text-[11px] text-slate-400 flex items-center gap-1" dir="ltr">
                          <Phone className="h-3 w-3" /> {r.patientPhone}
                        </p>

                        {r.status !== "completed" ? (
                          <div className="flex gap-2 pt-1">
                            <input
                              value={outcomeNotes[r.id] ?? ""}
                              onChange={(e) => setOutcomeNotes((p) => ({ ...p, [r.id]: e.target.value }))}
                              placeholder={ar ? "اكتب نتيجة الاستشارة لإرسالها للطبيب المُحيل..." : "Consultation outcome back to referring doctor..."}
                              className="form-input flex-1 text-xs py-1.5"
                            />
                            <Button size="sm" onClick={() => handleCompleteReferral(r.id)}>
                              {ar ? "إرسال النتيجة" : "Send Outcome"}
                            </Button>
                          </div>
                        ) : (
                          <p className="text-[11px] text-emerald-400">
                            ✓ {ar ? "تم الرد بنتيجة الاستشارة: " : "Outcome sent: "}
                            {r.outcomeNote || "—"}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {outgoingRefs.length > 0 && (
                <div className="pt-2 border-t border-white/10">
                  <p className="text-xs font-bold text-slate-400 mb-2">
                    {ar ? `التحويلات الصادرة منك (${outgoingRefs.length})` : `Sent (${outgoingRefs.length})`}
                  </p>
                  <div className="space-y-2">
                    {outgoingRefs.map((r) => (
                      <div key={r.id} className="rounded-xl border border-white/8 bg-white/[0.02] p-2.5 text-xs">
                        <div className="flex justify-between">
                          <span className="font-semibold text-white">
                            {r.patientName} ← {ar ? r.toDoctor.nameAr : r.toDoctor.name}
                          </span>
                          <span className="text-[11px] text-emerald-400">{r.status}</span>
                        </div>
                        {r.outcomeNote && (
                          <p className="text-[11px] text-sky-300 mt-1">
                            {ar ? "رد الزميل: " : "Colleague reply: "}
                            {r.outcomeNote}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </Modal>

      {/* ══ MODAL 3: Case-to-Post Anonymized Studio ══ */}
      <Modal
        isOpen={studioOpen}
        onClose={() => setStudioOpen(false)}
        title={ar ? "استوديو تحويل التشخيص لنصيحة طبية للجمهور" : "Case-to-Post Studio"}
        size="md"
      >
        <div className="space-y-3.5">
          <p className="text-xs text-slate-400">
            {ar
              ? "اكتب اسم الحالة أو التشخيص الذي رأيته اليوم، وسيصيغ النظام مسودة منشور توعوي احترافي باسمك وتخصصك (بدون أي إشارة لبيانات المريض)."
              : "Turn today's clinical topic into an engaging, 100% anonymized educational post in seconds."}
          </p>
          <input
            value={studioTopic}
            onChange={(e) => setStudioTopic(e.target.value)}
            placeholder={ar ? "مثال: خفقان القلب بسبب الإفراط في المنبهات وقلة النوم" : "Clinical topic..."}
            className="form-input w-full text-xs"
          />
          <input
            value={studioAdvice}
            onChange={(e) => setStudioAdvice(e.target.value)}
            placeholder={ar ? "نصيحة خاصة تود إبرازها (اختياري)..." : "Key takeaway (optional)..."}
            className="form-input w-full text-xs"
          />
          <Button variant="secondary" onClick={handleGenerateStudioDraft} disabled={!studioTopic.trim()}>
            <Sparkles className="h-3.5 w-3.5 text-sky-400" />
            {ar ? "توليد المسودة التوعوية" : "Generate Educational Draft"}
          </Button>

          {studioDraft && (
            <>
              <textarea
                rows={7}
                value={studioDraft}
                onChange={(e) => setStudioDraft(e.target.value)}
                className="form-input w-full text-xs leading-relaxed"
              />
              <div className="flex justify-end">
                <Button onClick={handlePublishStudio} loading={publishingStudio}>
                  {studioPublished
                    ? ar
                      ? "✓ تم النشر!"
                      : "Published!"
                    : ar
                      ? "نشر في المنصة الآن"
                      : "Publish to Feed"}
                </Button>
              </div>
            </>
          )}
        </div>
      </Modal>
    </>
  );
}
