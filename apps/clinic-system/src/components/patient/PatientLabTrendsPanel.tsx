"use client";

import { useMemo, useRef, useState, type CSSProperties } from "react";
import {
  BookOpen,
  Camera,
  ChevronLeft,
  FlaskConical,
  ImagePlus,
  Plus,
  Search,
  Sparkles,
  Trash2,
  TrendingUp,
} from "lucide-react";
import {
  LAB_BIOMARKERS,
  LAB_CATEGORIES,
  evaluateBiomarkerValue,
  extractLabValuesFromText,
  formatLabValue,
  formatReference,
  referenceRange,
} from "@/lib/labReference";
import type { LabPhotoReadResult } from "@/app/actions/labPhotoRead";
import {
  addPatientLabReadingsBatch,
  deletePatientLabReading,
  getPatientLabReadings,
} from "@/app/actions/smartPatientSuite";

interface LabReadingItem {
  id: string;
  markerKey: string;
  markerLabel: string;
  value: number;
  unit: string;
  refMin?: number;
  refMax?: number;
  status?: string;
  measuredAt: Date | string;
  note: string | null;
}

type PhotoResult = NonNullable<LabPhotoReadResult["results"]>[number];

async function compressLabPhoto(file: File): Promise<File> {
  if (!file.type.startsWith("image/") && !/\.(heic|heif|jpg|jpeg|png|webp)$/i.test(file.name)) {
    return file;
  }
  try {
    const bitmap = await createImageBitmap(file);
    const maxDim = 2200;
    const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.drawImage(bitmap, 0, 0, width, height);
    bitmap.close?.();
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.9));
    if (!blob || blob.size === 0) return file;
    return new File([blob], "lab-report.jpg", { type: "image/jpeg" });
  } catch {
    return file;
  }
}

function statusLabel(status: "low" | "normal" | "high", ar: boolean, qualitative?: boolean, positiveIsNormal?: boolean) {
  if (qualitative) {
    if (status === "normal") return ar ? (positiveIsNormal ? "مناعة ظاهرة" : "سلبي / طبيعي") : "Negative / expected";
    if (status === "high") return ar ? "إيجابي / يحتاج مراجعة" : "Positive / review";
    return ar ? "سلبي ويحتاج انتباهاً" : "Negative / needs attention";
  }
  if (status === "normal") return ar ? "ضمن الطبيعي" : "Normal";
  if (status === "high") return ar ? "أعلى من الطبيعي" : "High";
  return ar ? "أقل من الطبيعي" : "Low";
}

function statusClass(status: "low" | "normal" | "high") {
  if (status === "normal") return "bg-emerald-500/15 text-emerald-400";
  if (status === "high") return "bg-rose-500/15 text-rose-400";
  return "bg-amber-500/15 text-amber-400";
}

const cardStyle: CSSProperties = {
  border: "1px solid var(--border)",
  background: "var(--bg-surface)",
  borderRadius: 16,
};
const raisedStyle: CSSProperties = {
  border: "1px solid var(--border)",
  background: "var(--bg-card-raised)",
  borderRadius: 16,
};
const stackStyle: CSSProperties = { display: "flex", flexDirection: "column", gap: 16 };
const innerStackStyle: CSSProperties = { display: "flex", flexDirection: "column", gap: 12 };
const primaryBtnStyle: CSSProperties = {
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  gap: 10,
  width: "100%",
  padding: "14px 16px",
  borderRadius: 16,
  border: "none",
  background: "linear-gradient(90deg, #4f46e5 0%, #0891b2 100%)",
  color: "#fff",
  fontSize: 14,
  fontWeight: 700,
  cursor: "pointer",
  boxShadow: "0 10px 22px rgba(49, 46, 129, 0.28)",
};
const secondaryBtnStyle: CSSProperties = {
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  gap: 8,
  width: "100%",
  padding: "12px 14px",
  borderRadius: 16,
  fontSize: 14,
  fontWeight: 700,
  cursor: "pointer",
};
const badgeStyle: CSSProperties = { padding: "4px 10px", borderRadius: 999 };

export default function PatientLabTrendsPanel({
  locale,
  userId,
  gender,
  initialReadings,
}: {
  locale: string;
  userId: string;
  gender?: string | null;
  initialReadings: LabReadingItem[];
}) {
  const ar = locale === "ar";
  const fileRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const [readings, setReadings] = useState<LabReadingItem[]>(initialReadings);
  const [selectedKey, setSelectedKey] = useState<string>(
    initialReadings[initialReadings.length - 1]?.markerKey ?? "hba1c"
  );

  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [photoResults, setPhotoResults] = useState<PhotoResult[]>([]);
  const [photoText, setPhotoText] = useState("");
  const [photoMsg, setPhotoMsg] = useState("");

  const [pasteOpen, setPasteOpen] = useState(false);
  const [pasteText, setPasteText] = useState("");
  const [pasteLabName, setPasteLabName] = useState("");
  const [extracting, setExtracting] = useState(false);
  const [extractMsg, setExtractMsg] = useState("");

  const [manualOpen, setManualOpen] = useState(false);
  const [manualKey, setManualKey] = useState("hba1c");
  const [manualVal, setManualVal] = useState("");
  const [manualQual, setManualQual] = useState("0");
  const [manualDate, setManualDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [manualLab, setManualLab] = useState("");
  const [savingManual, setSavingManual] = useState(false);

  const [catalogOpen, setCatalogOpen] = useState(false);
  const [catalogQuery, setCatalogQuery] = useState("");
  const [catalogCategory, setCatalogCategory] = useState("all");

  const groupedKeys = useMemo(() => {
    const keys = new Set<string>();
    readings.forEach((r) => keys.add(r.markerKey));
    photoResults.forEach((r) => keys.add(r.key));
    return Array.from(keys);
  }, [readings, photoResults]);

  const activeBiomarker = useMemo(
    () => LAB_BIOMARKERS.find((b) => b.key === selectedKey) ?? LAB_BIOMARKERS[0],
    [selectedKey]
  );
  const activeRange = referenceRange(activeBiomarker, gender);

  const seriesForSelected = useMemo(() => {
    return readings
      .filter((r) => r.markerKey === activeBiomarker.key)
      .slice()
      .sort((a, b) => new Date(a.measuredAt).getTime() - new Date(b.measuredAt).getTime());
  }, [readings, activeBiomarker.key]);

  const latestReading = seriesForSelected[seriesForSelected.length - 1] ?? null;
  const latestRange = latestReading
    ? { refMin: latestReading.refMin ?? activeRange.refMin, refMax: latestReading.refMax ?? activeRange.refMax }
    : activeRange;
  const latestStatus = latestReading
    ? evaluateBiomarkerValue(activeBiomarker, latestReading.value, latestRange)
    : null;

  const catalogItems = useMemo(() => {
    const q = catalogQuery.trim().toLowerCase();
    return LAB_BIOMARKERS.filter((item) => {
      if (catalogCategory !== "all" && item.category !== catalogCategory) return false;
      if (!q) return true;
      return [item.labelAr, item.labelEn, item.key, ...item.aliases].some((value) =>
        value.toLowerCase().includes(q)
      );
    });
  }, [catalogCategory, catalogQuery]);

  const manualSpec = LAB_BIOMARKERS.find((b) => b.key === manualKey) ?? LAB_BIOMARKERS[0];

  async function refreshReadings(nextKey?: string) {
    const fresh = await getPatientLabReadings(userId);
    setReadings(fresh as LabReadingItem[]);
    if (nextKey) setSelectedKey(nextKey);
  }

  async function handlePhoto(file: File | undefined) {
    if (!file) return;
    setPhotoBusy(true);
    setPhotoMsg("");
    setPhotoResults([]);
    setPhotoText("");
    setExtractMsg("");
    try {
      const prepared = await compressLabPhoto(file);
      setPhotoPreview(URL.createObjectURL(prepared));
      const body = new FormData();
      body.set("file", prepared);
      body.set("gender", gender ?? "");
      body.set("locale", locale);
      const response = await fetch("/api/patient/lab-photo", { method: "POST", body });
      const result = (await response.json()) as LabPhotoReadResult;
      if (!result.success) {
        setPhotoMsg(
          result.error === "file_too_large"
            ? ar
              ? "الصورة كبيرة جداً. صوّر التحليل من جديد بإضاءة أوضح وحجم أصغر."
              : "The image is too large. Retake a clearer, smaller photo."
            : ar
              ? "تعذرت قراءة الصورة. جرّب صورة أوضح للتقرير أو الصق النص."
              : "Could not read the image. Try a clearer photo or paste the text."
        );
        return;
      }
      setPhotoText(result.text ?? "");
      setPhotoResults(result.results ?? []);
      if ((result.results ?? []).length === 0) {
        setPhotoMsg(
          ar
            ? "قرأنا الصورة لكن لم نتعرّف على أسماء فحوصات واضحة. صوّر التقرير كاملاً بإضاءة جيدة، أو الصق النص."
            : "The photo was read, but no known tests were recognized. Retake a full, well-lit photo or paste the text."
        );
        return;
      }
      await refreshReadings(result.results?.[0]?.key);
      setPhotoMsg(
        ar
          ? `تم قراءة ${result.results?.length ?? 0} فحصاً وشرح كل نتيجة مقابل المعدل الطبيعي.`
          : `Read ${result.results?.length ?? 0} tests and explained each result against the normal range.`
      );
    } catch {
      setPhotoMsg(ar ? "تعذرت قراءة الصورة الآن. حاول مرة أخرى." : "Could not read the photo right now.");
    } finally {
      setPhotoBusy(false);
    }
  }

  async function handleSmartExtract() {
    const parsed = extractLabValuesFromText(pasteText, gender);
    if (parsed.length === 0) {
      setExtractMsg(
        ar
          ? "لم نعثر على فحوصات معروفة في النص. الصق التقرير كما هو، أو استخدم الإدخال اليدوي."
          : "No known lab tests were found in the text. Paste the report as written, or enter values manually."
      );
      return;
    }
    setExtracting(true);
    setExtractMsg("");
    const res = await addPatientLabReadingsBatch(
      userId,
      parsed.map((p) => ({
        markerKey: p.spec.key,
        value: p.value,
        refMin: p.refMin,
        refMax: p.refMax,
        note: pasteLabName || undefined,
      }))
    );
    setPhotoResults(
      parsed.map((item) => ({
        key: item.spec.key,
        labelAr: item.spec.labelAr,
        labelEn: item.spec.labelEn,
        categoryAr: item.spec.categoryAr,
        categoryEn: item.spec.categoryEn,
        value: item.value,
        unit: item.unit,
        refMin: item.refMin,
        refMax: item.refMax,
        status: item.status,
        kind: item.spec.kind === "qualitative" ? "qualitative" : "numeric",
        whatAr: item.spec.whatAr,
        whatEn: item.spec.whatEn,
        explainAr:
          item.status === "high"
            ? item.spec.explainHighAr
            : item.status === "low"
              ? item.spec.explainLowAr
              : item.spec.explainNormalAr,
        explainEn:
          item.status === "high"
            ? item.spec.explainHighEn
            : item.status === "low"
              ? item.spec.explainLowEn
              : item.spec.explainNormalEn,
        rawLine: item.rawLine,
      }))
    );
    await refreshReadings(parsed[0]?.spec.key);
    setExtracting(false);
    setPasteText("");
    setPasteOpen(false);
    setExtractMsg(
      ar
        ? `تم استخراج وشرح ${res.added} قراءة تحليل.`
        : `Extracted and explained ${res.added} lab results.`
    );
  }

  async function handleAddManual(e: React.FormEvent) {
    e.preventDefault();
    const bio = LAB_BIOMARKERS.find((b) => b.key === manualKey) ?? LAB_BIOMARKERS[0];
    const range = referenceRange(bio, gender);
    const num = bio.kind === "qualitative" ? Number(manualQual) : parseFloat(manualVal);
    if (!Number.isFinite(num)) return;
    setSavingManual(true);
    const res = await addPatientLabReadingsBatch(userId, [
      {
        markerKey: bio.key,
        value: num,
        refMin: range.refMin,
        refMax: range.refMax,
        measuredAt: manualDate,
        note: manualLab || undefined,
      },
    ]);
    setSavingManual(false);
    if (res.success) {
      await refreshReadings(bio.key);
      setManualVal("");
      setManualOpen(false);
    }
  }

  async function handleDelete(id: string) {
    const res = await deletePatientLabReading(userId, id);
    if (res.success) {
      setReadings((prev) => prev.filter((r) => r.id !== id));
    }
  }

  return (
    <div style={stackStyle}>
      <section className="overflow-hidden" style={cardStyle}>
        <div
          style={{
            padding: "16px 20px",
            background: "linear-gradient(135deg, rgba(79,70,229,0.18) 0%, rgba(8,145,178,0.16) 100%)",
          }}
        >
          <div className="flex items-start gap-3">
            <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-indigo-600 to-cyan-600 flex items-center justify-center text-white shrink-0 shadow-lg shadow-indigo-950/30">
              <FlaskConical className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-black" style={{ color: "var(--text-1)" }}>
                {ar ? "تحاليلي" : "My labs"}
              </h2>
              <p className="text-xs mt-1 leading-relaxed" style={{ color: "var(--text-2)" }}>
                {ar
                  ? "ارفع صورة تقرير المختبر ليُقرأ كل فحص ويُشرح مقابله المعدل الطبيعي والنتيجة الحالية."
                  : "Upload a lab report photo to read every test and explain the current value against the normal range."}
              </p>
            </div>
          </div>
        </div>

        <div style={{ ...innerStackStyle, padding: 20 }}>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              void handlePhoto(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
          <input
            ref={cameraRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={(e) => {
              void handlePhoto(e.target.files?.[0]);
              e.target.value = "";
            }}
          />

          <button
            type="button"
            disabled={photoBusy}
            onClick={() => fileRef.current?.click()}
            className="transition hover:opacity-95 disabled:opacity-50"
            style={primaryBtnStyle}
          >
            <ImagePlus className="h-4 w-4" />
            {photoBusy
              ? ar
                ? "جاري قراءة صورة التحليل..."
                : "Reading the lab photo..."
              : ar
                ? "رفع صورة التحليل"
                : "Upload lab photo"}
          </button>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              disabled={photoBusy}
              onClick={() => cameraRef.current?.click()}
              className="hover:bg-cyan-500/20 transition disabled:opacity-50"
              style={{
                ...secondaryBtnStyle,
                border: "1px solid rgba(6, 182, 212, 0.35)",
                background: "rgba(6, 182, 212, 0.12)",
                color: "var(--text-1)",
              }}
            >
              <Camera className="h-4 w-4" />
              {ar ? "تصوير بالكاميرا" : "Take a photo"}
            </button>
            <button
              type="button"
              onClick={() => {
                setPasteOpen((v) => !v);
                setManualOpen(false);
              }}
              className="hover:bg-indigo-500/20 transition"
              style={{
                ...secondaryBtnStyle,
                border: "1px solid rgba(99, 102, 241, 0.32)",
                background: "rgba(99, 102, 241, 0.12)",
                color: "var(--text-1)",
              }}
            >
              <Sparkles className="h-4 w-4" />
              {ar ? "لصق نص التقرير" : "Paste report text"}
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              setManualOpen((v) => !v);
              setPasteOpen(false);
            }}
            className="w-full flex items-center justify-between text-sm font-bold transition hover:opacity-90"
            style={{ ...raisedStyle, padding: "14px 16px" }}
          >
            <span className="flex items-center gap-2" style={{ color: "var(--text-1)" }}>
              <Plus className="h-4 w-4 text-sky-400" />
              {ar ? "إضافة قراءة يدوياً" : "Add a value manually"}
            </span>
            <ChevronLeft className={`h-4 w-4 ${ar ? "" : "rotate-180"}`} style={{ color: "var(--text-3)" }} />
          </button>

          {photoPreview && (
            <img
              src={photoPreview}
              alt={ar ? "صورة التحليل" : "Lab photo"}
              className="w-full max-h-52 object-contain rounded-2xl"
              style={{ border: "1px solid var(--border)", background: "var(--bg-card-raised)" }}
            />
          )}

          <p className="text-[11px] leading-relaxed" style={{ color: "var(--text-3)" }}>
            {ar
              ? "هذا الشرح تعليمي لمساعدتك على فهم التقرير، وليس تشخيصاً طبياً. القرار النهائي للطبيب حسب حالتك."
              : "This explanation is educational and is not a medical diagnosis. Your doctor decides based on your condition."}
          </p>
        </div>
      </section>

      {(photoMsg || extractMsg) && (
        <div
          className={`text-xs font-semibold ${
            (photoMsg || extractMsg).includes("تعذر") || (photoMsg || extractMsg).includes("لم نعثر") || (photoMsg || extractMsg).includes("Could not") || (photoMsg || extractMsg).includes("No known")
              ? "border border-amber-500/30 bg-amber-500/10 text-amber-300"
              : "border border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
          }`}
          style={{ padding: "12px 16px", borderRadius: 16 }}
        >
          {photoMsg || extractMsg}
        </div>
      )}

      {photoResults.length > 0 && (
        <section style={innerStackStyle}>
          <div className="flex items-center justify-between gap-2" style={{ paddingInline: 4 }}>
            <h3 className="text-sm font-black" style={{ color: "var(--text-1)" }}>
              {ar ? "نتيجة قراءة التقرير" : "Report reading"}
            </h3>
            <span className="text-[11px] font-bold text-cyan-300">
              {ar ? `${photoResults.length} فحص` : `${photoResults.length} tests`}
            </span>
          </div>
          {photoResults.map((item) => {
            const spec = LAB_BIOMARKERS.find((b) => b.key === item.key);
            return (
              <article key={`${item.key}-${item.rawLine}`} style={{ ...cardStyle, ...innerStackStyle, padding: 16 }}>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-semibold" style={{ color: "var(--text-3)" }}>
                      {ar ? item.categoryAr : item.categoryEn}
                    </p>
                    <h4 className="text-sm font-black mt-0.5" style={{ color: "var(--text-1)" }}>
                      {ar ? item.labelAr : item.labelEn}
                    </h4>
                  </div>
                  <span className={`text-[11px] font-bold ${statusClass(item.status)}`} style={badgeStyle}>
                    {statusLabel(item.status, ar, item.kind === "qualitative", spec?.positiveIsNormal)}
                  </span>
                </div>
                <p className="text-xs leading-relaxed" style={{ color: "var(--text-2)" }}>
                  {ar ? item.whatAr : item.whatEn}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div style={{ ...raisedStyle, padding: "12px 14px" }}>
                    <p className="text-[10px] font-semibold" style={{ color: "var(--text-3)" }}>
                      {ar ? "النتيجة الحالية" : "Current result"}
                    </p>
                    <p className="font-black text-base mt-1" style={{ color: "var(--text-1)" }} dir="ltr">
                      {spec ? formatLabValue(spec, item.value, ar) : `${item.value} ${item.unit}`}
                    </p>
                  </div>
                  <div style={{ ...raisedStyle, padding: "12px 14px" }}>
                    <p className="text-[10px] font-semibold" style={{ color: "var(--text-3)" }}>
                      {ar ? "المعدل الطبيعي" : "Normal range"}
                    </p>
                    <p className="font-black text-base mt-1 text-cyan-300" dir="ltr">
                      {spec
                        ? formatReference(spec, item.refMin, item.refMax, ar)
                        : `${item.refMin} – ${item.refMax} ${item.unit}`}
                    </p>
                  </div>
                </div>
                <p className="text-xs leading-relaxed" style={{ color: "var(--text-2)" }}>
                  {ar ? item.explainAr : item.explainEn}
                </p>
              </article>
            );
          })}
          {photoText && (
            <details className="text-[11px]" style={{ ...cardStyle, padding: "12px 16px" }}>
              <summary className="cursor-pointer font-bold" style={{ color: "var(--text-2)" }}>
                {ar ? "النص الذي قُرئ من الصورة" : "Text read from the photo"}
              </summary>
              <pre className="mt-2 whitespace-pre-wrap font-mono" dir="auto" style={{ color: "var(--text-3)" }}>
                {photoText}
              </pre>
            </details>
          )}
        </section>
      )}

      {pasteOpen && (
        <section style={{ ...cardStyle, ...innerStackStyle, padding: 20 }}>
          <h3 className="text-sm font-black" style={{ color: "var(--text-1)" }}>
            {ar ? "لصق نص التقرير" : "Paste report text"}
          </h3>
          <p className="text-xs leading-relaxed" style={{ color: "var(--text-2)" }}>
            {ar
              ? "إذا تعذرت قراءة الصورة، الصق نص التقرير هنا ليُستخرج كل فحص ويُشرح."
              : "If the photo is hard to read, paste the report text here."}
          </p>
          <textarea
            rows={5}
            dir="ltr"
            value={pasteText}
            onChange={(e) => setPasteText(e.target.value)}
            placeholder={"HbA1c: 6.4 %\nVitamin D3: 18 ng/mL\nHemoglobin: 13.8 g/dL\nLDL: 142 mg/dL"}
            className="form-input w-full font-mono text-xs"
          />
          <input
            value={pasteLabName}
            onChange={(e) => setPasteLabName(e.target.value)}
            placeholder={ar ? "اسم المختبر (اختياري)" : "Lab name (optional)"}
            className="form-input w-full text-xs"
          />
          <button
            type="button"
            onClick={() => void handleSmartExtract()}
            disabled={!pasteText.trim() || extracting}
            className="disabled:opacity-50"
            style={primaryBtnStyle}
          >
            <Sparkles className="h-4 w-4" />
            {extracting ? (ar ? "جاري القراءة..." : "Reading...") : ar ? "قراءة وشرح النتائج" : "Read and explain"}
          </button>
        </section>
      )}

      {manualOpen && (
        <form onSubmit={handleAddManual} style={{ ...cardStyle, ...innerStackStyle, padding: 20 }}>
          <h3 className="text-sm font-black" style={{ color: "var(--text-1)" }}>
            {ar ? "إضافة قراءة يدوياً" : "Add a value manually"}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="form-label">{ar ? "نوع التحليل" : "Test"}</label>
              <select
                value={manualKey}
                onChange={(e) => setManualKey(e.target.value)}
                className="form-input w-full text-xs"
              >
                {LAB_CATEGORIES.map((category) => (
                  <optgroup key={category.id} label={ar ? category.labelAr : category.labelEn}>
                    {LAB_BIOMARKERS.filter((b) => b.category === category.id).map((b) => (
                      <option key={b.key} value={b.key}>
                        {ar ? b.labelAr : b.labelEn}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </div>
            <div>
              <label className="form-label">{ar ? "النتيجة *" : "Result *"}</label>
              {manualSpec.kind === "qualitative" ? (
                <select
                  value={manualQual}
                  onChange={(e) => setManualQual(e.target.value)}
                  className="form-input w-full text-xs"
                >
                  <option value="0">{ar ? "سلبي / غير تفاعلي" : "Negative"}</option>
                  <option value="1">{ar ? "إيجابي / تفاعلي" : "Positive"}</option>
                </select>
              ) : (
                <input
                  required
                  type="number"
                  step="any"
                  dir="ltr"
                  value={manualVal}
                  onChange={(e) => setManualVal(e.target.value)}
                  placeholder="e.g. 5.8"
                  className="form-input w-full font-mono text-xs"
                />
              )}
            </div>
            <div>
              <label className="form-label">{ar ? "تاريخ الفحص" : "Date"}</label>
              <input
                type="date"
                dir="ltr"
                value={manualDate}
                onChange={(e) => setManualDate(e.target.value)}
                className="form-input w-full text-xs"
              />
            </div>
          </div>
          <input
            value={manualLab}
            onChange={(e) => setManualLab(e.target.value)}
            placeholder={ar ? "اسم المختبر (اختياري)" : "Lab name (optional)"}
            className="form-input w-full text-xs"
          />
          <button
            type="submit"
            disabled={savingManual}
            className="disabled:opacity-50"
            style={primaryBtnStyle}
          >
            {savingManual ? (ar ? "جاري الحفظ..." : "Saving...") : ar ? "حفظ القراءة" : "Save reading"}
          </button>
        </form>
      )}

      <section className="overflow-hidden" style={cardStyle}>
        <button
          type="button"
          onClick={() => setCatalogOpen((v) => !v)}
          className="w-full flex items-center justify-between gap-3 text-start"
          style={{ padding: "14px 16px" }}
        >
          <span className="flex items-center gap-2 text-sm font-bold" style={{ color: "var(--text-1)" }}>
            <BookOpen className="h-4 w-4 text-cyan-400" />
            {ar ? `دليل الفحوصات المختبرية (${LAB_BIOMARKERS.length})` : `Laboratory test catalog (${LAB_BIOMARKERS.length})`}
          </span>
          <span className="text-xs font-bold text-cyan-300">{catalogOpen ? (ar ? "إخفاء" : "Hide") : ar ? "عرض الكل" : "Show all"}</span>
        </button>
        {catalogOpen && (
          <div style={{ ...innerStackStyle, padding: "12px 16px 16px", borderTop: "1px solid var(--border)" }}>
            <div className="flex flex-col sm:flex-row gap-2">
              <label className="relative flex-1">
                <Search className="h-3.5 w-3.5 absolute top-3 start-3" style={{ color: "var(--text-3)" }} />
                <input
                  value={catalogQuery}
                  onChange={(e) => setCatalogQuery(e.target.value)}
                  placeholder={ar ? "ابحث عن فحص: سكر، درقية، بول..." : "Search a test"}
                  className="form-input w-full text-xs"
                  style={{ paddingInlineStart: 32 }}
                />
              </label>
              <select
                value={catalogCategory}
                onChange={(e) => setCatalogCategory(e.target.value)}
                className="form-input text-xs sm:max-w-56"
              >
                <option value="all">{ar ? "كل الأنواع" : "All types"}</option>
                {LAB_CATEGORIES.map((category) => (
                  <option key={category.id} value={category.id}>
                    {ar ? category.labelAr : category.labelEn}
                  </option>
                ))}
              </select>
            </div>
            <div className="max-h-72 overflow-y-auto" style={{ display: "flex", flexDirection: "column", gap: 8, paddingInlineEnd: 4 }}>
              {catalogItems.map((item) => {
                const range = referenceRange(item, gender);
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setSelectedKey(item.key)}
                    className="w-full text-start transition hover:opacity-90"
                    style={{ ...raisedStyle, padding: "12px 14px" }}
                  >
                    <p className="text-xs font-bold" style={{ color: "var(--text-1)" }}>
                      {ar ? item.labelAr : item.labelEn}
                    </p>
                    <p className="text-[11px] mt-0.5 leading-relaxed" style={{ color: "var(--text-3)" }}>
                      {ar ? item.whatAr : item.whatEn}
                    </p>
                    <p className="text-[11px] mt-1 font-semibold text-cyan-300" dir="ltr">
                      {formatReference(item, range.refMin, range.refMax, ar)}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {groupedKeys.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {LAB_BIOMARKERS.filter((b) => groupedKeys.includes(b.key) || b.key === selectedKey).map((b) => {
            const active = b.key === activeBiomarker.key;
            const count = readings.filter((r) => r.markerKey === b.key).length;
            return (
              <button
                key={b.key}
                type="button"
                onClick={() => setSelectedKey(b.key)}
                className={`shrink-0 text-xs font-bold transition ${
                  active
                    ? "text-white shadow-md shadow-indigo-950/20"
                    : "text-[var(--text-2)] hover:text-[var(--text-1)]"
                }`}
                style={
                  active
                    ? {
                        ...cardStyle,
                        padding: "8px 14px",
                        border: "none",
                        background: "linear-gradient(90deg, #4f46e5 0%, #0891b2 100%)",
                      }
                    : { ...cardStyle, padding: "8px 14px" }
                }
              >
                {ar ? b.labelAr : b.labelEn}
                {count > 0 && <span className="ms-1.5 opacity-80">({count})</span>}
              </button>
            );
          })}
        </div>
      )}

      {seriesForSelected.length === 0 ? (
        <div className="text-center text-xs" style={{ ...cardStyle, color: "var(--text-3)", padding: "48px 20px" }}>
          {ar
            ? `لا توجد قراءات مسجّلة لـ «${activeBiomarker.labelAr}» بعد. ارفع صورة التحليل أو أضف قراءة لرسم المنحنى.`
            : `No readings for ${activeBiomarker.labelEn} yet. Upload a lab photo or add a value.`}
        </div>
      ) : (
        <section style={{ ...cardStyle, ...stackStyle, padding: 20 }}>
          {latestReading && latestStatus && (
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3" style={{ paddingBottom: 16, borderBottom: "1px solid var(--border)" }}>
              <div className="min-w-0">
                <p className="text-xs" style={{ color: "var(--text-3)" }}>
                  {ar ? `آخر قراءة — ${activeBiomarker.labelAr}` : activeBiomarker.labelEn}
                </p>
                <div className="flex flex-wrap items-baseline gap-2 mt-1">
                  <span className="text-2xl font-black tabular-nums" style={{ color: "var(--text-1)" }}>
                    {activeBiomarker.kind === "qualitative"
                      ? formatLabValue(activeBiomarker, latestReading.value, ar)
                      : latestReading.value}
                  </span>
                  {activeBiomarker.kind !== "qualitative" && (
                    <span className="text-xs" style={{ color: "var(--text-3)" }} dir="ltr">
                      {activeBiomarker.unit}
                    </span>
                  )}
                  <span className={`text-[11px] font-bold ${statusClass(latestStatus)}`} style={badgeStyle}>
                    {statusLabel(latestStatus, ar, activeBiomarker.kind === "qualitative", activeBiomarker.positiveIsNormal)}
                  </span>
                </div>
                <p className="text-xs mt-2 leading-relaxed" style={{ color: "var(--text-2)" }}>
                  {ar ? activeBiomarker.whatAr : activeBiomarker.whatEn}
                </p>
                <p className="text-xs mt-1.5 leading-relaxed" style={{ color: "var(--text-2)" }}>
                  {latestStatus === "normal"
                    ? ar
                      ? activeBiomarker.explainNormalAr
                      : activeBiomarker.explainNormalEn
                    : latestStatus === "high"
                      ? ar
                        ? activeBiomarker.explainHighAr
                        : activeBiomarker.explainHighEn
                      : ar
                        ? activeBiomarker.explainLowAr
                        : activeBiomarker.explainLowEn}
                </p>
              </div>
              <div className="text-xs shrink-0" style={{ ...raisedStyle, padding: "12px 14px" }}>
                <p className="text-[10px] font-semibold" style={{ color: "var(--text-3)" }}>
                  {ar ? "المعدل المرجعي الطبيعي" : "Normal reference"}
                </p>
                <p className="font-black text-cyan-300 mt-1" dir="ltr">
                  {formatReference(activeBiomarker, latestRange.refMin, latestRange.refMax, ar)}
                </p>
              </div>
            </div>
          )}

          {activeBiomarker.kind !== "qualitative" && (() => {
            const vals = seriesForSelected.map((s) => s.value);
            const allBounds = [...vals, latestRange.refMin, latestRange.refMax];
            const minV = Math.min(...allBounds) * 0.88;
            const maxV = Math.max(...allBounds) * 1.12 || 1;
            const W = 520;
            const H = 170;
            const padX = 36;
            const padY = 22;
            const toX = (i: number) =>
              seriesForSelected.length === 1
                ? W / 2
                : padX + (i / (seriesForSelected.length - 1)) * (W - padX * 2);
            const toY = (v: number) =>
              H - padY - ((v - minV) / Math.max(0.0001, maxV - minV)) * (H - padY * 2);

            const normTop = toY(latestRange.refMax);
            const normBot = toY(latestRange.refMin);
            const points = seriesForSelected.map((s, i) => `${toX(i)},${toY(s.value)}`).join(" ");

            return (
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                <p className="text-[11px] font-bold flex items-center gap-1.5 text-cyan-300">
                  <TrendingUp className="h-3.5 w-3.5" />
                  {ar
                    ? "منحنى تطور القراءات (المنطقة الخضراء = النطاق الطبيعي)"
                    : "Reading trend (green band = normal range)"}
                </p>
                <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-44 rounded-2xl" style={raisedStyle}>
                  <rect
                    x={padX}
                    y={Math.min(normTop, normBot)}
                    width={W - padX * 2}
                    height={Math.max(4, Math.abs(normBot - normTop))}
                    fill="rgba(16, 185, 129, 0.13)"
                  />
                  {seriesForSelected.length > 1 && (
                    <polyline
                      fill="none"
                      stroke="#22d3ee"
                      strokeWidth="2.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      points={points}
                    />
                  )}
                  {seriesForSelected.map((s, i) => {
                    const cx = toX(i);
                    const cy = toY(s.value);
                    const out = s.value < latestRange.refMin || s.value > latestRange.refMax;
                    return (
                      <g key={s.id}>
                        <circle
                          cx={cx}
                          cy={cy}
                          r="5"
                          fill={out ? "#f43f5e" : "#10b981"}
                          stroke="#0f172a"
                          strokeWidth="2"
                        />
                        <text x={cx} y={cy - 9} textAnchor="middle" fill="#e2e8f0" fontSize="10" fontWeight="bold">
                          {s.value}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>
            );
          })()}

          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {seriesForSelected
              .slice()
              .reverse()
              .map((r) => (
                <div
                  key={r.id}
                  className="flex items-center justify-between gap-3"
                  style={{ ...raisedStyle, padding: "12px 14px" }}
                >
                  <div className="min-w-0">
                    <p className="text-sm font-black" style={{ color: "var(--text-1)" }} dir="ltr">
                      {formatLabValue(activeBiomarker, r.value, ar)}
                    </p>
                    <p className="text-[11px] mt-0.5" style={{ color: "var(--text-3)" }}>
                      {new Date(r.measuredAt).toLocaleDateString(ar ? "ar-IQ" : "en-US")}
                      {r.note ? ` · ${r.note}` : ""}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDelete(r.id)}
                    className="h-9 w-9 rounded-xl flex items-center justify-center text-rose-400 hover:bg-rose-500/10 transition"
                    aria-label={ar ? "حذف القراءة" : "Delete reading"}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
          </div>
        </section>
      )}
    </div>
  );
}
