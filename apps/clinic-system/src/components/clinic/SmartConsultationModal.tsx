"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { useRouter } from "next/navigation";
import {
  Mic,
  Sparkles,
  ShieldAlert,
  AlertTriangle,
  Plus,
  CheckCheck,
  BookmarkPlus,
  Pill,
  Share2,
  Printer,
  Scissors,
  Check,
  AlertCircle,
  Stethoscope,
  FileText,
  X,
} from "lucide-react";
import Modal from "@/components/ui/Modal";
import Button from "@/components/ui/Button";
import PatientChartPanel from "@/components/clinic/PatientChartPanel";
import ClinicalBlock from "@/components/clinic/ClinicalBlock";
import { listRowStyle, listTileStyle } from "@/components/layout/AppNavRow";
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
import PrescriptionPrintStudio from "@/components/clinic/PrescriptionPrintStudio";
import TimeSlotSelect from "@/components/ui/TimeSlotSelect";
import { bookSurgery } from "@/app/actions/surgery";
import {
  buildPrescriptionHtml,
  DEFAULT_RX_PRINT,
  loadRxPrintSettings,
  loadRxTemplate,
  saveRxPrintSettings,
  type RxPrintSettings,
} from "@/lib/prescriptionPrint";

const consultFootBtn: CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  gap: 6,
  padding: "7px 12px",
  borderRadius: 10,
  border: "1px solid var(--border)",
  background: "var(--bg-surface)",
  color: "var(--text-1)",
  fontSize: 13,
  fontWeight: 700,
  lineHeight: 1.2,
};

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
    logoUrl?: string | null;
    phone?: string | null;
    clinicAddress?: string | null;
    licenseNumber?: string | null;
    qualificationAr?: string | null;
  };
  locale: string;
  onCompleted: () => void;
}) {
  const ar = locale === "ar";
  const router = useRouter();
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
  const [printOpen, setPrintOpen] = useState(false);
  const [surgeryOpen, setSurgeryOpen] = useState(false);
  const [surgeryName, setSurgeryName] = useState("");
  const [surgeryDate, setSurgeryDate] = useState("");
  const [surgeryTime, setSurgeryTime] = useState("");
  const [surgeryDuration, setSurgeryDuration] = useState(60);
  const [surgeryPrep, setSurgeryPrep] = useState("");
  const [surgeryBusy, setSurgeryBusy] = useState(false);
  const [surgeryError, setSurgeryError] = useState("");
  const [surgerySaved, setSurgerySaved] = useState(false);
  const [rxSettings, setRxSettings] = useState<RxPrintSettings>(DEFAULT_RX_PRINT);
  const [rxTemplate, setRxTemplate] = useState<string | null>(null);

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
    setPrintOpen(false);
    setSurgeryOpen(false);
    setSurgeryName("");
    setSurgeryDate("");
    setSurgeryTime("");
    setSurgeryDuration(60);
    setSurgeryPrep("");
    setSurgeryError("");
    setSurgerySaved(false);
    setRxSettings(loadRxPrintSettings(doctor.id));
    setRxTemplate(loadRxTemplate(doctor.id));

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

  function prescriptionDocument(autoPrint: boolean) {
    if (!appointment) return "";
    const qrPayload = encodeURIComponent(
      `TABIBEE-RX|${appointment.appointmentNumber}|${doctor.nameAr}|${appointment.patient.name}|${new Date(appointment.date).toISOString().slice(0, 10)}`
    );
    const visitDate = new Date(appointment.date).toLocaleDateString(ar ? "ar-IQ" : "en-GB", {
      timeZone: "UTC",
      day: "numeric",
      month: "long",
      year: "numeric",
    });
    return buildPrescriptionHtml(
      {
        doctorName: ar ? doctor.nameAr : doctor.name,
        specialty: ar ? doctor.specialty.nameAr : doctor.specialty.name,
        qualification: doctor.qualificationAr,
        licenseNumber: doctor.licenseNumber,
        phone: doctor.phone,
        address: doctor.clinicAddress,
        clinicLogoUrl: doctor.logoUrl,
        tabibeeLogoUrl: typeof window === "undefined" ? "" : `${window.location.origin}/branding/logo-opt1-cutout.png`,
        patientName: appointment.patient.name,
        patientPhone: appointment.patient.phone,
        patientBlood: appointment.patient.bloodType,
        visitNumber: appointment.appointmentNumber,
        visitDate,
        diagnosis,
        prescription,
        notes,
        qrUrl: `https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${qrPayload}`,
        templateUrl: rxTemplate,
      },
      rxSettings,
      autoPrint
    );
  }

  function handlePrintQrPrescription() {
    const html = prescriptionDocument(true);
    if (!html) return;
    const win = window.open("", "_blank", "width=820,height=980");
    if (!win) return;
    win.document.write(html);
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

  async function bookSurgeryFromVisit(e: React.FormEvent) {
    e.preventDefault();
    if (!appointment) return;
    setSurgeryBusy(true);
    setSurgeryError("");
    setSurgerySaved(false);
    const result = await bookSurgery(doctor.id, appointment.patient.id, {
      name: surgeryName,
      date: surgeryDate,
      time: surgeryTime,
      duration: surgeryDuration,
      prep: surgeryPrep,
    });
    setSurgeryBusy(false);
    if (!result.success) {
      setSurgeryError(
        result.error === "slot_taken"
          ? ar
            ? "هذا الوقت محجوز. اختر وقتاً آخر."
            : "That time is already booked."
          : ar
            ? "تعذر حجز العملية."
            : "Could not book the surgery."
      );
      return;
    }
    setSurgeryName("");
    setSurgeryTime("");
    setSurgeryPrep("");
    setSurgerySaved(true);
    router.refresh();
  }

  if (!appointment) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={
        printOpen
          ? ar
            ? "تخصيص ورقة الوصفة"
            : "Prescription sheet"
          : casePostStep
          ? ar
            ? "استوديو تحويل الحالة لنصيحة طبية (مجهولة الهوية 100%)"
            : "Anonymized Case-to-Post Studio"
          : ar
            ? "إنهاء الكشف والوصفة الذكية"
            : "Smart Consultation & Prescription"
      }
      size={printOpen ? "2xl" : "xl"}
      footer={
        printOpen ? (
          <div className="flex w-full items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setPrintOpen(false)}
              style={{ padding: "8px 14px", borderRadius: 12, border: "1px solid var(--border)", background: "var(--bg-surface)", color: "var(--text-1)", fontSize: 13, fontWeight: 600 }}
            >
              {ar ? "رجوع" : "Back"}
            </button>
            <button
              type="button"
              onClick={handlePrintQrPrescription}
              style={{ padding: "8px 16px", borderRadius: 12, border: "none", background: "linear-gradient(180deg, #38bdf8, #0284c7)", color: "#fff", fontSize: 13, fontWeight: 700 }}
            >
              {ar ? "طباعة الورقة" : "Print sheet"}
            </button>
          </div>
        ) : casePostStep ? (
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
          <div className="flex w-full flex-col" style={{ gap: 8 }}>
            {surgeryOpen && (
              <form onSubmit={bookSurgeryFromVisit} style={{ display: "flex", flexWrap: "wrap", gap: 8, width: "100%" }}>
                <input
                  value={surgeryName}
                  onChange={(e) => setSurgeryName(e.target.value)}
                  required
                  minLength={2}
                  placeholder={ar ? "اسم العملية" : "Surgery name"}
                  className="form-input text-sm"
                  style={{ flex: "1 1 180px" }}
                />
                <input
                  type="date"
                  value={surgeryDate}
                  onChange={(e) => {
                    setSurgeryDate(e.target.value);
                    setSurgeryTime("");
                  }}
                  required
                  className="form-input text-sm [color-scheme:dark]"
                  style={{ flex: "1 1 140px" }}
                  dir="ltr"
                />
                <div style={{ flex: "1 1 140px" }}>
                  <TimeSlotSelect
                    doctorId={doctor.id}
                    date={surgeryDate}
                    locale={locale}
                    value={surgeryTime}
                    onChange={setSurgeryTime}
                    required
                    className="form-input text-sm"
                  />
                </div>
                <select
                  value={surgeryDuration}
                  onChange={(e) => setSurgeryDuration(Number(e.target.value))}
                  className="form-input text-sm"
                  style={{ flex: "0 1 120px" }}
                >
                  {[30, 60, 90, 120, 180].map((minutes) => (
                    <option key={minutes} value={minutes}>
                      {ar ? `${minutes} دقيقة` : `${minutes} min`}
                    </option>
                  ))}
                </select>
                <input
                  value={surgeryPrep}
                  onChange={(e) => setSurgeryPrep(e.target.value)}
                  placeholder={ar ? "تحضير: صيام، مرافق..." : "Prep note"}
                  className="form-input text-sm"
                  style={{ flex: "1 1 160px" }}
                />
                <button
                  type="submit"
                  disabled={surgeryBusy}
                  style={{ ...consultFootBtn, background: "#f59e0b", color: "#1c1405", border: "none" }}
                >
                  {surgeryBusy ? (ar ? "جارٍ الحجز" : "Booking") : ar ? "تأكيد الحجز" : "Book"}
                </button>
                {surgeryError && (
                  <p style={{ flex: "1 1 100%", fontSize: 12, color: "#fecdd3" }}>{surgeryError}</p>
                )}
                {surgerySaved && (
                  <p style={{ flex: "1 1 100%", fontSize: 12, color: "#fde68a" }}>
                    {ar ? "حُجزت العملية في التقويم." : "The surgery is on the calendar."}
                  </p>
                )}
              </form>
            )}
            <div className="flex w-full flex-wrap items-center justify-end" style={{ gap: 8 }}>
            <button type="button" onClick={() => setPrintOpen(true)} style={consultFootBtn}>
              <Printer className="h-3.5 w-3.5" />
              {ar ? "طباعة الوصفة" : "Print prescription"}
            </button>
            {diagnosis.trim().length > 2 && (
              <button type="button" disabled={saving} onClick={() => saveConsultation(true)} style={consultFootBtn}>
                <Sparkles className="h-3.5 w-3.5" />
                {ar ? "إنهاء الكشف وتحويله لمنشور" : "Finish and create a tip"}
              </button>
            )}
            <button
              type="button"
              disabled={saving}
              onClick={() => saveConsultation(false)}
              style={{ ...consultFootBtn, background: "linear-gradient(180deg, #38bdf8, #0284c7)", color: "#fff", border: "none" }}
            >
              <CheckCheck className="h-3.5 w-3.5" />
              {saving ? (ar ? "جارٍ الحفظ" : "Saving") : (ar ? "إنهاء الكشف وتسجيله" : "Complete and archive")}
            </button>
            <button
              type="button"
              onClick={() => setSurgeryOpen((open) => !open)}
              style={{
                ...consultFootBtn,
                ...(surgeryOpen ? { background: "#f59e0b", color: "#1c1405", border: "none" } : {}),
              }}
            >
              <Scissors className="h-3.5 w-3.5" />
              {ar ? "حجز عملية" : "Book surgery"}
            </button>
            <button type="button" onClick={onClose} disabled={saving} style={consultFootBtn}>
              <X className="h-3.5 w-3.5" />
              {ar ? "إلغاء" : "Cancel"}
            </button>
            </div>
          </div>
        )
      }
    >
      {printOpen ? (
        <PrescriptionPrintStudio
          ar={ar}
          settings={rxSettings}
          clinicLogoAvailable={Boolean(doctor.logoUrl)}
          doctorId={doctor.id}
          templateUrl={rxTemplate}
          onTemplateChange={setRxTemplate}
          previewHtml={prescriptionDocument(false)}
          onChange={(next) => {
            setRxSettings(next);
            saveRxPrintSettings(doctor.id, next);
          }}
        />
      ) : casePostStep ? (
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
          <div style={listRowStyle}>
            <span style={listTileStyle}>{appointment.patient.name[0]}</span>
            <div className="min-w-0 flex-1">
              <p className="text-[15px] font-semibold" style={{ color: "var(--text-1)" }}>{appointment.patient.name}</p>
              <p className="text-xs" style={{ color: "var(--text-3)" }}>
                {formatTime(appointment.date, locale)} · #{appointment.appointmentNumber}
              </p>
            </div>
            {allergiesText && (
              <span className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/35 bg-rose-500/15 px-3 py-1 text-xs font-bold text-rose-300">
                <ShieldAlert className="h-3.5 w-3.5" />
                {ar ? `حساسية مسجّلة: ${allergiesText}` : `Allergy: ${allergiesText}`}
              </span>
            )}
          </div>

          <div className="flex flex-col gap-2">
            <div style={listRowStyle}>
              <span style={listTileStyle}>
                <Mic className={`h-[18px] w-[18px] ${listening ? "text-rose-400" : ""}`} />
              </span>
              <span className="min-w-0 flex-1 text-[15px] font-semibold" style={{ color: "var(--text-1)" }}>
                {ar ? "الإملاء الصوتي" : "Voice dictation"}
              </span>
              <button
                type="button"
                onClick={() => setDictationLang((l) => (l === "ar-IQ" ? "en-US" : "ar-IQ"))}
                className="shrink-0 rounded-xl border border-white/10 px-3 py-2 text-xs font-semibold"
                style={{ color: "var(--text-2)" }}
              >
                {dictationLang === "ar-IQ" ? "عربي" : "English"}
              </button>
              <button
                type="button"
                onClick={toggleVoiceDictation}
                className="shrink-0 rounded-xl px-3 py-2 text-xs font-bold text-white"
                style={{ background: listening ? "#e11d48" : "#0284c7" }}
              >
                {listening ? (ar ? "إيقاف" : "Stop") : ar ? "تحدّث" : "Dictate"}
              </button>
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

          <div className="flex flex-col gap-2">
            <button type="button" onClick={() => setShowTemplates((v) => !v)} style={listRowStyle}>
              <span style={listTileStyle}><Pill className="h-[18px] w-[18px]" /></span>
              <span className="min-w-0 flex-1 text-[15px] font-semibold" style={{ color: "var(--text-1)" }}>
                {ar ? `قوالب الوصفات (${templates.length})` : `Prescription templates (${templates.length})`}
              </span>
            </button>
            <button
              type="button"
              disabled={savingTpl || (!diagnosis.trim() && !prescription.trim())}
              onClick={handleSaveAsTemplate}
              style={{ ...listRowStyle, opacity: savingTpl || (!diagnosis.trim() && !prescription.trim()) ? 0.45 : 1 }}
            >
              <span style={listTileStyle}><BookmarkPlus className="h-[18px] w-[18px]" /></span>
              <span className="min-w-0 flex-1 text-[15px] font-semibold" style={{ color: "var(--text-1)" }}>
                {tplSavedToast ? (ar ? "حُفظ القالب" : "Template saved") : (ar ? "حفظ الوصفة الحالية كقالب" : "Save this prescription as a template")}
              </span>
            </button>
          </div>

          {showTemplates && (
            <div className="flex max-h-80 flex-col gap-2 overflow-y-auto">
              {templates.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => applyTemplate(tpl)}
                  style={listRowStyle}
                >
                  <span style={listTileStyle}><Pill className="h-[18px] w-[18px]" /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px] font-semibold" style={{ color: "var(--text-1)" }}>
                      {ar ? tpl.titleAr : tpl.titleEn}
                    </span>
                    <span className="block truncate text-xs" style={{ color: "var(--text-3)" }}>{tpl.prescription}</span>
                  </span>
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
          <div className="flex flex-col gap-2">
            <ClinicalBlock icon={Stethoscope} title={ar ? "التشخيص" : "Diagnosis"}>
              <textarea
                rows={3}
                value={diagnosis}
                onChange={(e) => setDiagnosis(e.target.value)}
                placeholder={ar ? "التشخيص والحالة المرضية..." : "Diagnosis and condition..."}
                className="form-input w-full resize-none"
              />
            </ClinicalBlock>

            <ClinicalBlock icon={Pill} title={ar ? "الوصفة الطبية" : "Prescription"}>
              <input
                value={drugQuery}
                onChange={(e) => setDrugQuery(e.target.value)}
                dir="ltr"
                placeholder={ar ? "ابحث عن دواء لإضافته" : "Search a medicine to add"}
                className="form-input w-full text-sm"
              />
              <div className="mt-2 flex flex-col gap-2">
                {filteredDrugs.map((drug) => (
                  <button
                    key={drug.name}
                    type="button"
                    onClick={() => appendDrug(drug)}
                    style={listRowStyle}
                  >
                    <span style={listTileStyle}><Plus className="h-[18px] w-[18px]" /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[15px] font-semibold" style={{ color: "var(--text-1)" }} dir="ltr">{drug.name}</span>
                      <span className="block truncate text-xs" style={{ color: "var(--text-3)" }}>{drug.generic}</span>
                    </span>
                  </button>
                ))}
              </div>
              <textarea
                rows={5}
                value={prescription}
                onChange={(e) => setPrescription(e.target.value)}
                placeholder={ar ? "الأدوية والجرعات..." : "Medications and dosages..."}
                className="form-input mt-2 w-full"
              />
            </ClinicalBlock>

            <ClinicalBlock icon={FileText} title={ar ? "توصيات المريض" : "Instructions"}>
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={ar ? "تعليمات الغذاء، الفحوصات القادمة، وموعد المراجعة..." : "Follow-up notes..."}
                className="form-input w-full resize-none"
              />
            </ClinicalBlock>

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
