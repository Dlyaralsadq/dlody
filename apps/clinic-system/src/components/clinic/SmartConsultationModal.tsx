"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Mic,
  MicOff,
  Sparkles,
  ShieldAlert,
  AlertTriangle,
  Plus,
  CheckCheck,
  BookmarkPlus,
  Pill,
  Share2,
  Printer,
  Check,
  AlertCircle,
} from "lucide-react";
import Modal from "@/components/ui/Modal";
import Button from "@/components/ui/Button";
import PatientChartPanel from "@/components/clinic/PatientChartPanel";
import { completeAppointment } from "@/app/actions/clinic";
import {
  getPatientSafetyContext,
  publishCaseEducationalPost,
  saveDoctorQuickRxTemplate,
} from "@/app/actions/smartDoctorSuite";
import {
  DEFAULT_QUICK_RX_TEMPLATES,
  IRAQI_DRUG_CATALOG,
  evaluatePrescriptionSafety,
  generateEducationalPostFromCase,
  parseClinicalDictation,
  type QuickRxTemplate,
} from "@/lib/clinicalIntelligence";
import { formatTime } from "@/lib/utils";

interface ConsultPatient {
  id: string;
  name: string;
  nameAr: string | null;
  phone: string;
  bloodType: string | null;
  nationalId: string | null;
}

interface ConsultAppointment {
  id: string;
  appointmentNumber: string;
  date: Date;
  type: string;
  diagnosis: string | null;
  prescription: string | null;
  notes: string | null;
  patient: ConsultPatient;
}

export default function SmartConsultationModal({
  isOpen,
  onClose,
  appointment,
  doctor,
  locale,
  onCompleted,
}: {
  isOpen: boolean;
  onClose: () => void;
  appointment: ConsultAppointment | null;
  doctor: {
    id: string;
    name: string;
    nameAr: string;
    specialty: { name: string; nameAr: string };
  };
  locale: string;
  onCompleted: () => void;
}) {
  const ar = locale === "ar";
  const [diagnosis, setDiagnosis] = useState("");
  const [prescription, setPrescription] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  // Voice dictation state
  const [listening, setListening] = useState(false);
  const [dictationLang, setDictationLang] = useState<"ar-IQ" | "en-US">("ar-IQ");
  const [dictationDraft, setDictationDraft] = useState("");
  const [voiceError, setVoiceError] = useState("");
  const recognitionRef = useRef<any>(null);

  // Drug search & Quick Templates
  const [drugQuery, setDrugQuery] = useState("");
  const [templates, setTemplates] = useState<QuickRxTemplate[]>(DEFAULT_QUICK_RX_TEMPLATES);
  const [showTemplates, setShowTemplates] = useState(false);
  const [savingTpl, setSavingTpl] = useState(false);
  const [tplSavedToast, setTplSavedToast] = useState(false);

  // Cross-clinic safety context
  const [allergiesText, setAllergiesText] = useState("");
  const [otherPrescriptions, setOtherPrescriptions] = useState<
    Array<{ doctorNameAr: string; doctorNameEn: string; specialtyAr: string; prescription: string; dateIso: string }>
  >([]);

  // Post-consultation Case-to-Post step
  const [casePostStep, setCasePostStep] = useState(false);
  const [casePostDraft, setCasePostDraft] = useState("");
  const [publishingPost, setPublishingPost] = useState(false);
  const [postPublished, setPostPublished] = useState(false);

  useEffect(() => {
    if (!isOpen || !appointment) return;
    setDiagnosis(appointment.diagnosis ?? "");
    setPrescription(appointment.prescription ?? "");
    const cleanInitialNotes = (appointment.notes ?? "")
      .replace(/\s*·?\s*رقم الهوية:\s*\S+/g, "")
      .trim();
    setNotes(cleanInitialNotes);
    setDictationDraft("");
    setVoiceError("");
    setDrugQuery("");
    setCasePostStep(false);
    setPostPublished(false);

    let cancelled = false;
    getPatientSafetyContext(doctor.id, appointment.patient.id)
      .then((ctx) => {
        if (cancelled) return;
        setAllergiesText(ctx.allergiesText);
        setOtherPrescriptions(ctx.otherClinicsPrescriptions);
        setTemplates(ctx.customTemplates);
      })
      .catch(() => undefined);

    return () => {
      cancelled = true;
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // ignore
        }
      }
      setListening(false);
    };
  }, [isOpen, appointment, doctor.id]);

  const safetyAlerts = useMemo(
    () =>
      evaluatePrescriptionSafety({
        prescriptionText: prescription,
        allergiesText,
        otherClinicsPrescriptions: otherPrescriptions,
      }),
    [prescription, allergiesText, otherPrescriptions]
  );

  const filteredDrugs = useMemo(() => {
    const q = drugQuery.trim().toLowerCase();
    if (!q) return IRAQI_DRUG_CATALOG.slice(0, 6);
    return IRAQI_DRUG_CATALOG.filter(
      (d) => d.name.toLowerCase().includes(q) || d.generic.toLowerCase().includes(q)
    ).slice(0, 8);
  }, [drugQuery]);

  function toggleVoiceDictation() {
    setVoiceError("");
    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }

    const SpeechRec =
      typeof window !== "undefined"
        ? (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
        : null;

    if (!SpeechRec) {
      setVoiceError(
        ar
          ? "متصفحك لا يدعم الميكروفون المباشر — اكتب جملة سريعة في خانة الإملاء الذكي بالأسفل واضغط «تقسيم تلقائي»."
          : "Direct microphone not supported in this browser — type a quick summary below and click Auto-Structure."
      );
      return;
    }

    const rec = new SpeechRec();
    rec.lang = dictationLang;
    rec.continuous = true;
    rec.interimResults = false;
    rec.onresult = (event: any) => {
      let transcript = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        if (event.results[i].isFinal) {
          transcript += event.results[i][0].transcript + " ، ";
        }
      }
      if (transcript.trim()) {
        setDictationDraft((prev) => (prev ? `${prev} ${transcript}` : transcript));
      }
    };
    rec.onerror = () => {
      setListening(false);
    };
    rec.onend = () => {
      setListening(false);
    };
    recognitionRef.current = rec;
    rec.start();
    setListening(true);
  }

  function applySmartDictation() {
    if (!dictationDraft.trim()) return;
    const parsed = parseClinicalDictation(dictationDraft);
    if (parsed.diagnosis) setDiagnosis((prev) => (prev ? `${prev} — ${parsed.diagnosis}` : parsed.diagnosis));
    if (parsed.prescription) {
      setPrescription((prev) => (prev ? `${prev}\n${parsed.prescription}` : parsed.prescription));
    }
    if (parsed.notes) setNotes((prev) => (prev ? `${prev} · ${parsed.notes}` : parsed.notes));
    setDictationDraft("");
  }

  function appendDrug(drug: (typeof IRAQI_DRUG_CATALOG)[number]) {
    const existingLines = prescription
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
    const nextNum = existingLines.length + 1;
    const dose = ar ? drug.defaultDoseAr : drug.defaultDoseEn;
    const line = `${nextNum}. ${drug.name} — ${dose}`;
    setPrescription(existingLines.length > 0 ? `${existingLines.join("\n")}\n${line}` : line);
    setDrugQuery("");
  }

  function applyTemplate(tpl: QuickRxTemplate) {
    setDiagnosis(tpl.diagnosis);
    setPrescription(tpl.prescription);
    setNotes(tpl.notes);
    setShowTemplates(false);
  }

  async function handleSaveAsTemplate() {
    if (!diagnosis.trim() && !prescription.trim()) return;
    setSavingTpl(true);
    const res = await saveDoctorQuickRxTemplate(doctor.id, {
      titleAr: diagnosis.trim().slice(0, 40) || (ar ? "قالب وصفة مخصص" : "Custom Rx Template"),
      diagnosis,
      prescription,
      notes,
    });
    setSavingTpl(false);
    if (res.success && res.templates) {
      setTemplates(res.templates);
      setTplSavedToast(true);
      setTimeout(() => setTplSavedToast(false), 2500);
    }
  }

  function handlePrintQrPrescription() {
    if (!appointment) return;
    const win = window.open("", "_blank", "width=720,height=860");
    if (!win) return;
    const qrPayload = encodeURIComponent(
      `TABIBEE-RX|${appointment.appointmentNumber}|${doctor.nameAr}|${appointment.patient.name}|${new Date().toISOString().slice(0, 10)}`
    );
    const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=130x130&data=${qrPayload}`;
    win.document.write(`
      <html dir="${ar ? "rtl" : "ltr"}">
        <head>
          <title>وصفة طبية رقمية — ${doctor.nameAr}</title>
          <style>
            body { font-family: Tahoma, Arial, sans-serif; padding: 32px; color: #0f172a; max-width: 680px; margin: auto; }
            .hdr { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #0284c7; padding-bottom: 16px; margin-bottom: 20px; }
            .doc { font-size: 20px; font-weight: bold; color: #0369a1; }
            .spec { font-size: 13px; color: #475569; margin-top: 4px; }
            .box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 14px 18px; margin-bottom: 16px; }
            .lbl { font-size: 12px; color: #64748b; font-weight: bold; margin-bottom: 6px; }
            .rx { white-space: pre-wrap; font-size: 15px; line-height: 1.8; font-weight: 600; }
            .ftr { display: flex; justify-content: space-between; align-items: center; margin-top: 28px; padding-top: 16px; border-top: 1px dashed #cbd5e1; font-size: 12px; color: #64748b; }
          </style>
        </head>
        <body>
          <div class="hdr">
            <div>
              <div class="doc">${doctor.nameAr}</div>
              <div class="spec">${doctor.specialty.nameAr} · منصة طبيبي الرقمية</div>
            </div>
            <img src="${qrUrl}" width="92" height="92" alt="QR" />
          </div>
          <div class="box">
            <strong>المراجع:</strong> ${appointment.patient.name} &nbsp;|&nbsp;
            <strong>التاريخ:</strong> ${new Date().toLocaleDateString("ar-IQ")} &nbsp;|&nbsp;
            <strong>رقم الزيارة:</strong> ${appointment.appointmentNumber}
          </div>
          ${diagnosis ? `<div class="box"><div class="lbl">التشخيص السريري</div><div>${diagnosis}</div></div>` : ""}
          <div class="box">
            <div class="lbl">℞ الوصفة الطبية والجرعات</div>
            <div class="rx">${prescription || "—"}</div>
          </div>
          ${notes ? `<div class="box"><div class="lbl">توصيات وملاحظات الطبيب</div><div>${notes}</div></div>` : ""}
          <div class="ftr">
            <span>تم التوثيق رقمياً وإرسال نسخة لملف المريض على منصة طبيبي</span>
            <span>توقيع وختم الطبيب</span>
          </div>
          <script>window.onload = () => { setTimeout(() => window.print(), 350); };</script>
        </body>
      </html>
    `);
    win.document.close();
  }

  async function saveConsultation(openCaseToPostAfter: boolean) {
    if (!appointment) return;
    setSaving(true);
    await completeAppointment(appointment.id, doctor.id, {
      diagnosis,
      prescription,
      notes,
    });
    setSaving(false);

    if (openCaseToPostAfter && diagnosis.trim()) {
      const draft = generateEducationalPostFromCase({
        diagnosis,
        generalNotes: notes,
        specialtyAr: doctor.specialty.nameAr,
        specialtyEn: doctor.specialty.name,
        locale,
      });
      setCasePostDraft(draft);
      setCasePostStep(true);
      onCompleted();
      return;
    }

    onClose();
    onCompleted();
  }

  async function handlePublishCasePost() {
    if (!casePostDraft.trim()) return;
    setPublishingPost(true);
    const res = await publishCaseEducationalPost(doctor.id, casePostDraft);
    setPublishingPost(false);
    if (res.success) {
      setPostPublished(true);
      setTimeout(() => {
        onClose();
      }, 1200);
    }
  }

  if (!appointment) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={
        casePostStep
          ? ar
            ? "استوديو تحويل الحالة لنصيحة طبية (مجهولة الهوية 100%)"
            : "Anonymized Case-to-Post Studio"
          : ar
            ? "إنهاء الكشف والوصفة الذكية"
            : "Smart Consultation & Prescription"
      }
      size="lg"
      footer={
        casePostStep ? (
          <>
            <Button variant="secondary" onClick={onClose}>
              {ar ? "تخطي وإغلاق" : "Skip & Close"}
            </Button>
            <Button onClick={handlePublishCasePost} loading={publishingPost}>
              <Share2 className="h-4 w-4" />
              {postPublished
                ? ar
                  ? "✓ تم النشر في المنصة!"
                  : "Published!"
                : ar
                  ? "نشر النصيحة لمرضاك الآن"
                  : "Publish Tip Now"}
            </Button>
          </>
        ) : (
          <div className="flex flex-wrap items-center justify-between w-full gap-2">
            <button
              type="button"
              onClick={handlePrintQrPrescription}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/12 bg-white/5 px-3 py-2 text-xs font-semibold text-slate-300 hover:text-white hover:bg-white/10 transition"
            >
              <Printer className="h-3.5 w-3.5 text-sky-400" />
              {ar ? "طباعة وصفة QR" : "Print QR Rx"}
            </button>
            <div className="flex items-center gap-2 ms-auto">
              <Button variant="secondary" onClick={onClose} disabled={saving}>
                {ar ? "إلغاء" : "Cancel"}
              </Button>
              {diagnosis.trim().length > 2 && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => saveConsultation(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-sky-500/30 bg-sky-500/12 px-3 py-2 text-xs font-bold text-sky-300 hover:bg-sky-500/20 transition disabled:opacity-50"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  {ar ? "إنهاء + تحويل لمنشور توعوي" : "Finish + Create Tip Post"}
                </button>
              )}
              <Button
                onClick={() => saveConsultation(false)}
                loading={saving}
                variant="success"
              >
                <CheckCheck className="h-4 w-4" />
                {ar ? "إنهاء وأرشفة" : "Complete & Archive"}
              </Button>
            </div>
          </div>
        )
      }
    >
      {casePostStep ? (
        <div className="space-y-4">
          <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-300 flex items-center gap-2">
            <Check className="h-4 w-4 shrink-0" />
            {ar
              ? "تم حفظ الكشف وإرسال الملف الطبي للمريض! يمكنك الآن نشر هذه الإضاءة الطبية العامة (خالية تماماً من أي اسم أو بيانات للمريض)."
              : "Visit saved! You can now share this 100% anonymized educational post with patients."}
          </div>
          <textarea
            rows={8}
            value={casePostDraft}
            onChange={(e) => setCasePostDraft(e.target.value)}
            className="form-input w-full leading-relaxed text-sm"
          />
        </div>
      ) : (
        <div className="space-y-4">
          {/* Patient header + known allergies badge */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-sky-500/8 border border-sky-500/20 p-3">
            <div className="flex items-center gap-3">
              <div className="patient-avatar patient-avatar-md">{appointment.patient.name[0]}</div>
              <div>
                <p className="font-semibold text-white text-sm">{appointment.patient.name}</p>
                <p className="text-xs text-slate-400">
                  {formatTime(appointment.date, locale)} · #{appointment.appointmentNumber}
                </p>
              </div>
            </div>
            {allergiesText && (
              <span className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/35 bg-rose-500/15 px-3 py-1 text-xs font-bold text-rose-300">
                <ShieldAlert className="h-3.5 w-3.5" />
                {ar ? `حساسية مسجّلة: ${allergiesText}` : `Allergy: ${allergiesText}`}
              </span>
            )}
          </div>

          {/* ── 1. Voice-to-Rx & Smart Dictation Bar ── */}
          <div className="rounded-2xl border border-sky-500/25 bg-sky-500/[0.06] p-3.5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Mic className={`h-4 w-4 ${listening ? "text-rose-400 animate-pulse" : "text-sky-400"}`} />
                <span className="text-xs font-bold text-white">
                  {ar ? "الإملاء الصوتي السريري الذكي (Voice-to-Rx)" : "Smart Voice-to-Rx Dictation"}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setDictationLang((l) => (l === "ar-IQ" ? "en-US" : "ar-IQ"))}
                  className="rounded-lg border border-white/10 bg-white/5 px-2 py-1 text-[11px] font-semibold text-slate-300"
                >
                  {dictationLang === "ar-IQ" ? "عربي / مصطلحات" : "English"}
                </button>
                <button
                  type="button"
                  onClick={toggleVoiceDictation}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                    listening
                      ? "bg-rose-500 text-white animate-pulse"
                      : "bg-sky-500/20 text-sky-300 border border-sky-400/30 hover:bg-sky-500/30"
                  }`}
                >
                  {listening ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
                  {listening ? (ar ? "إيقاف التسجيل" : "Stop") : ar ? "تحدّث الآن" : "Dictate"}
                </button>
              </div>
            </div>

            {voiceError && <p className="text-[11px] text-amber-300">{voiceError}</p>}

            <div className="flex gap-2">
              <input
                value={dictationDraft}
                onChange={(e) => setDictationDraft(e.target.value)}
                placeholder={
                  ar
                    ? "تحدّث أو اكتب جملة سريعة: مثال «التهاب لوزتين حاد، اوغمنتين 1 غرام كل 12 ساعة، بنادول عند الحرارة، مراجعة بعد أسبوع»..."
                    : "Speak or type e.g. 'Acute bronchitis, Augmentin 1g BID, Panadol PRN, follow up in 1 week'..."
                }
                className="form-input flex-1 text-xs py-2"
              />
              <button
                type="button"
                disabled={!dictationDraft.trim()}
                onClick={applySmartDictation}
                className="shrink-0 inline-flex items-center gap-1.5 rounded-xl bg-sky-600 hover:bg-sky-500 px-3 py-2 text-xs font-bold text-white disabled:opacity-40 transition"
              >
                <Sparkles className="h-3.5 w-3.5" />
                {ar ? "تقسيم تلقائي" : "Auto-Fill"}
              </button>
            </div>
          </div>

          {/* ── 2. Quick-Rx Templates Bar ── */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => setShowTemplates((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-teal-500/30 bg-teal-500/10 px-3 py-1.5 text-xs font-bold text-teal-300 hover:bg-teal-500/18 transition"
              >
                <Pill className="h-3.5 w-3.5" />
                {ar ? `قوالب الوصفات الجاهزة (${templates.length})` : `Quick Rx Templates (${templates.length})`}
              </button>
              <button
                type="button"
                disabled={savingTpl || (!diagnosis.trim() && !prescription.trim())}
                onClick={handleSaveAsTemplate}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-2.5 py-1.5 text-[11px] font-semibold text-slate-300 hover:text-white disabled:opacity-40 transition"
              >
                <BookmarkPlus className="h-3.5 w-3.5 text-amber-400" />
                {tplSavedToast
                  ? ar
                    ? "✓ حُفظ القالب"
                    : "Saved!"
                  : ar
                    ? "حفظ الوصفة الحالية كقالب"
                    : "Save as Template"}
              </button>
            </div>
          </div>

          {showTemplates && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 rounded-xl border border-white/10 bg-black/25 p-3 max-h-44 overflow-y-auto">
              {templates.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => applyTemplate(tpl)}
                  className="text-start rounded-xl border border-white/8 bg-white/[0.03] hover:border-teal-500/40 hover:bg-teal-500/10 p-2.5 transition"
                >
                  <p className="text-xs font-bold text-white truncate">
                    {ar ? tpl.titleAr : tpl.titleEn}
                  </p>
                  <p className="text-[11px] text-slate-400 truncate mt-0.5">{tpl.prescription}</p>
                </button>
              ))}
            </div>
          )}

          {/* ── 3. Real-Time Cross-Clinic Safety Alerts ── */}
          {safetyAlerts.length > 0 && (
            <div className="space-y-2">
              {safetyAlerts.map((al, i) => (
                <div
                  key={i}
                  className={`rounded-xl border px-3.5 py-2.5 flex items-start gap-2.5 ${
                    al.severity === "danger"
                      ? "border-rose-500/45 bg-rose-500/14 text-rose-200"
                      : "border-amber-500/40 bg-amber-500/12 text-amber-200"
                  }`}
                >
                  {al.severity === "danger" ? (
                    <ShieldAlert className="h-4 w-4 text-rose-400 shrink-0 mt-0.5" />
                  ) : (
                    <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
                  )}
                  <div className="text-xs space-y-0.5">
                    <p className="font-bold">{ar ? al.titleAr : al.titleEn}</p>
                    <p className="opacity-90">{ar ? al.detailAr : al.detailEn}</p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {otherPrescriptions.length > 0 && safetyAlerts.length === 0 && (
            <div className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-[11px] text-slate-300">
              <span className="font-bold text-sky-400">
                {ar ? "أدوية المريض الفعالة لدى عيادات أخرى على طبيبي: " : "Active meds from other Tabibee clinics: "}
              </span>
              {otherPrescriptions.map((p) => `${p.doctorNameAr} (${p.specialtyAr})`).join(" · ")}
            </div>
          )}

          {/* ── 4. Diagnosis, Iraqi Drug Picker, Prescription, Notes ── */}
          <div className="space-y-3">
            <div>
              <label className="form-label">{ar ? "التشخيص / الحالة المرضية" : "Diagnosis"}</label>
              <textarea
                rows={2}
                value={diagnosis}
                onChange={(e) => setDiagnosis(e.target.value)}
                placeholder={ar ? "التشخيص والحالة المرضية..." : "Diagnosis and condition..."}
                className="form-input w-full resize-none"
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label className="form-label !mb-0">{ar ? "الوصفة الطبية (℞)" : "Prescription (℞)"}</label>
                <input
                  value={drugQuery}
                  onChange={(e) => setDrugQuery(e.target.value)}
                  dir="ltr"
                  placeholder={ar ? "+ ابحث في قاموس الأدوية للإضافة السريعة..." : "+ Quick add medication..."}
                  className="rounded-lg border border-white/12 bg-black/25 px-2.5 py-1 text-xs text-white placeholder:text-slate-500 w-64 max-w-full focus:outline-none focus:border-sky-500/50"
                />
              </div>

              <div className="flex items-center gap-1.5 flex-wrap">
                {filteredDrugs.map((drug) => (
                  <button
                    key={drug.name}
                    type="button"
                    onClick={() => appendDrug(drug)}
                    className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.04] hover:border-sky-500/40 hover:bg-sky-500/12 px-2 py-1 text-[11px] text-slate-200 transition"
                  >
                    <Plus className="h-3 w-3 text-sky-400" />
                    <span dir="ltr">{drug.name}</span>
                  </button>
                ))}
              </div>

              <textarea
                rows={4}
                value={prescription}
                onChange={(e) => setPrescription(e.target.value)}
                placeholder={ar ? "الأدوية والجرعات..." : "Medications and dosages..."}
                className="form-input w-full"
              />
            </div>

            <div>
              <label className="form-label">{ar ? "توصيات المريض وملاحظات المراجعة" : "Instructions & Notes"}</label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={ar ? "تعليمات الغذاء، الفحوصات القادمة، وموعد المراجعة..." : "Follow-up notes..."}
                className="form-input w-full resize-none"
              />
            </div>

            <p className="text-xs text-slate-500 flex items-center gap-1.5">
              <AlertCircle className="h-3.5 w-3.5 text-amber-500/70" />
              {ar
                ? "تُحفظ الوصفة وتصل فوراً للملف الطبي ومنبّه الأدوية في حساب المريض."
                : "Automatically syncs to the patient's digital medical file and dose schedule."}
            </p>
          </div>

          <div className="pt-3 border-t border-white/10">
            <PatientChartPanel
              doctorId={doctor.id}
              patientId={appointment.patient.id}
              locale={locale}
              compact
            />
          </div>
        </div>
      )}
    </Modal>
  );
}
