"use client";

import { useMemo, useRef, useState } from "react";
import {
  Camera,
  FlaskConical,
  ImagePlus,
  Plus,
  Search,
  Sparkles,
  Trash2,
  TrendingUp,
} from "lucide-react";
import Button from "@/components/ui/Button";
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
  if (status === "normal") return "bg-emerald-500/18 text-emerald-400";
  if (status === "high") return "bg-rose-500/18 text-rose-400";
  return "bg-amber-500/18 text-amber-400";
}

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
    <div className="space-y-4">
      <div
        className="rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3"
        style={{ border: "1px solid var(--border)", background: "var(--bg-card-raised)" }}
      >
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-teal-500/15 flex items-center justify-center text-teal-400">
            <FlaskConical className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-sm font-black" style={{ color: "var(--text-1)" }}>
              {ar ? "قارئ التحاليل من الصورة" : "Photo lab reader"}
            </h2>
            <p className="text-xs mt-0.5" style={{ color: "var(--text-3)" }}>
              {ar
                ? "ارفع صورة تقرير المختبر ليُقرأ كل فحص ويُشرح مقابله المعدل الطبيعي والنتيجة الحالية بلغة واضحة."
                : "Upload a lab report photo to read every test and explain the current value against the normal range."}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setPasteOpen((v) => !v);
              setManualOpen(false);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-sky-500/35 bg-sky-500/12 px-3 py-1.5 text-xs font-bold text-sky-300 hover:bg-sky-500/20 transition"
          >
            <Sparkles className="h-3.5 w-3.5" />
            {ar ? "لصق التقرير" : "Paste report"}
          </button>
          <Button
            size="sm"
            onClick={() => {
              setManualOpen((v) => !v);
              setPasteOpen(false);
            }}
          >
            <Plus className="h-3.5 w-3.5" />
            {ar ? "إضافة قراءة" : "Add value"}
          </Button>
        </div>
      </div>

      <div
        className="rounded-2xl p-4 space-y-3"
        style={{ border: "1px solid var(--border)", background: "var(--bg-surface)" }}
      >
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
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            disabled={photoBusy}
            onClick={() => fileRef.current?.click()}
            className="rounded-2xl border border-dashed border-teal-400/40 bg-teal-500/8 px-4 py-6 text-center hover:bg-teal-500/14 transition disabled:opacity-60"
          >
            <ImagePlus className="h-7 w-7 mx-auto text-teal-300" />
            <p className="mt-2 text-sm font-black" style={{ color: "var(--text-1)" }}>
              {ar ? "رفع صورة التحليل" : "Upload lab photo"}
            </p>
            <p className="mt-1 text-[11px]" style={{ color: "var(--text-3)" }}>
              {ar ? "صورة واضحة للتقرير كاملاً تكفي لبدء القراءة فوراً" : "A clear photo of the full report is enough to start"}
            </p>
          </button>
          <button
            type="button"
            disabled={photoBusy}
            onClick={() => cameraRef.current?.click()}
            className="rounded-2xl border border-dashed border-sky-400/40 bg-sky-500/8 px-4 py-6 text-center hover:bg-sky-500/14 transition disabled:opacity-60"
          >
            <Camera className="h-7 w-7 mx-auto text-sky-300" />
            <p className="mt-2 text-sm font-black" style={{ color: "var(--text-1)" }}>
              {ar ? "تصوير التحليل بالكاميرا" : "Photograph the report"}
            </p>
            <p className="mt-1 text-[11px]" style={{ color: "var(--text-3)" }}>
              {ar ? "ضع الورقة مستوية وتجنب الظل والانعكاس" : "Keep the page flat and avoid glare"}
            </p>
          </button>
        </div>
        {photoBusy && (
          <p className="text-xs text-teal-300">
            {ar ? "جاري قراءة صورة التحليل وشرح النتائج..." : "Reading the lab photo and explaining the results..."}
          </p>
        )}
        {photoPreview && (
          <img src={photoPreview} alt={ar ? "صورة التحليل" : "Lab photo"} className="max-h-48 rounded-xl border border-white/10" />
        )}
        <p className="text-[11px] leading-relaxed" style={{ color: "var(--text-3)" }}>
          {ar
            ? "هذا الشرح تعليمي لمساعدتك على فهم التقرير، وليس تشخيصاً طبياً. القرار النهائي للطبيب حسب حالتك."
            : "This explanation is educational and is not a medical diagnosis. Your doctor decides based on your condition."}
        </p>
      </div>

      {(photoMsg || extractMsg) && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-300">
          {photoMsg || extractMsg}
        </div>
      )}

      {photoResults.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-sm font-black" style={{ color: "var(--text-1)" }}>
            {ar ? "نتيجة قراءة التقرير" : "Report reading"}
          </h3>
          {photoResults.map((item) => {
            const spec = LAB_BIOMARKERS.find((b) => b.key === item.key);
            return (
              <article
                key={`${item.key}-${item.rawLine}`}
                className="rounded-2xl p-4 space-y-2"
                style={{ border: "1px solid var(--border)", background: "var(--bg-surface)" }}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-[11px]" style={{ color: "var(--text-3)" }}>
                      {ar ? item.categoryAr : item.categoryEn}
                    </p>
                    <h4 className="text-sm font-black" style={{ color: "var(--text-1)" }}>
                      {ar ? item.labelAr : item.labelEn}
                    </h4>
                  </div>
                  <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${statusClass(item.status)}`}>
                    {statusLabel(item.status, ar, item.kind === "qualitative", spec?.positiveIsNormal)}
                  </span>
                </div>
                <p className="text-xs leading-relaxed" style={{ color: "var(--text-2)" }}>
                  {ar ? item.whatAr : item.whatEn}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div className="rounded-xl bg-black/20 border border-white/8 px-3 py-2">
                    <p className="text-[10px] text-slate-400">{ar ? "النتيجة الحالية" : "Current result"}</p>
                    <p className="font-mono font-bold text-white mt-0.5" dir="ltr">
                      {spec ? formatLabValue(spec, item.value, ar) : `${item.value} ${item.unit}`}
                    </p>
                  </div>
                  <div className="rounded-xl bg-black/20 border border-white/8 px-3 py-2">
                    <p className="text-[10px] text-slate-400">{ar ? "المعدل الطبيعي" : "Normal range"}</p>
                    <p className="font-mono font-bold text-teal-300 mt-0.5" dir="ltr">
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
            <details className="rounded-xl border border-white/8 px-3 py-2 text-[11px]" style={{ color: "var(--text-3)" }}>
              <summary className="cursor-pointer font-bold">{ar ? "النص الذي قُرئ من الصورة" : "Text read from the photo"}</summary>
              <pre className="mt-2 whitespace-pre-wrap font-mono" dir="auto">{photoText}</pre>
            </details>
          )}
        </div>
      )}

      {pasteOpen && (
        <div
          className="rounded-2xl p-4 space-y-3"
          style={{ border: "1px solid var(--border)", background: "var(--bg-surface)" }}
        >
          <p className="text-xs" style={{ color: "var(--text-2)" }}>
            {ar
              ? "إذا تعذرت قراءة الصورة، الصق نص التقرير هنا ليُستخرج كل فحص ويُشرح."
              : "If the photo is hard to read, paste the report text here."}
          </p>
          <textarea
            rows={4}
            dir="ltr"
            value={pasteText}
            onChange={(e) => setPasteText(e.target.value)}
            placeholder={"HbA1c: 6.4 %\nVitamin D3: 18 ng/mL\nHemoglobin: 13.8 g/dL\nLDL: 142 mg/dL"}
            className="form-input w-full font-mono text-xs"
          />
          <div className="flex items-center justify-between gap-2">
            <input
              value={pasteLabName}
              onChange={(e) => setPasteLabName(e.target.value)}
              placeholder={ar ? "اسم المختبر (اختياري)" : "Lab name (optional)"}
              className="form-input text-xs max-w-xs"
            />
            <Button onClick={handleSmartExtract} loading={extracting} disabled={!pasteText.trim()}>
              <Sparkles className="h-3.5 w-3.5" />
              {ar ? "قراءة وشرح النتائج" : "Read and explain"}
            </Button>
          </div>
        </div>
      )}

      {manualOpen && (
        <form
          onSubmit={handleAddManual}
          className="rounded-2xl p-4 space-y-3"
          style={{ border: "1px solid var(--border)", background: "var(--bg-surface)" }}
        >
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
          <div className="flex items-center justify-between gap-2">
            <input
              value={manualLab}
              onChange={(e) => setManualLab(e.target.value)}
              placeholder={ar ? "اسم المختبر (اختياري)" : "Lab name (optional)"}
              className="form-input text-xs max-w-xs"
            />
            <Button type="submit" loading={savingManual}>
              {ar ? "حفظ القراءة" : "Save"}
            </Button>
          </div>
        </form>
      )}

      <div
        className="rounded-2xl p-4 space-y-3"
        style={{ border: "1px solid var(--border)", background: "var(--bg-surface)" }}
      >
        <button
          type="button"
          onClick={() => setCatalogOpen((v) => !v)}
          className="w-full flex items-center justify-between text-start"
        >
          <span className="text-sm font-black" style={{ color: "var(--text-1)" }}>
            {ar ? `دليل الفحوصات المختبرية (${LAB_BIOMARKERS.length})` : `Laboratory test catalog (${LAB_BIOMARKERS.length})`}
          </span>
          <span className="text-xs text-teal-300">{catalogOpen ? (ar ? "إخفاء" : "Hide") : ar ? "عرض الكل" : "Show all"}</span>
        </button>
        {catalogOpen && (
          <>
            <div className="flex flex-col sm:flex-row gap-2">
              <label className="relative flex-1">
                <Search className="h-3.5 w-3.5 absolute top-2.5 start-3 text-slate-400" />
                <input
                  value={catalogQuery}
                  onChange={(e) => setCatalogQuery(e.target.value)}
                  placeholder={ar ? "ابحث عن فحص: سكر، درقية، بول..." : "Search a test"}
                  className="form-input w-full text-xs ps-8"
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
            <div className="max-h-72 overflow-y-auto space-y-2 pe-1">
              {catalogItems.map((item) => {
                const range = referenceRange(item, gender);
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setSelectedKey(item.key)}
                    className="w-full text-start rounded-xl border border-white/8 px-3 py-2 hover:bg-white/[0.03]"
                  >
                    <p className="text-xs font-bold" style={{ color: "var(--text-1)" }}>
                      {ar ? item.labelAr : item.labelEn}
                    </p>
                    <p className="text-[11px] mt-0.5" style={{ color: "var(--text-3)" }}>
                      {ar ? item.whatAr : item.whatEn}
                    </p>
                    <p className="text-[11px] mt-1 text-teal-300" dir="ltr">
                      {formatReference(item, range.refMin, range.refMax, ar)}
                    </p>
                  </button>
                );
              })}
            </div>
          </>
        )}
      </div>

      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {LAB_BIOMARKERS.filter(
          (b) => groupedKeys.includes(b.key) || b.key === selectedKey
        ).map((b) => {
          const active = b.key === activeBiomarker.key;
          const count = readings.filter((r) => r.markerKey === b.key).length;
          return (
            <button
              key={b.key}
              type="button"
              onClick={() => setSelectedKey(b.key)}
              className={`shrink-0 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                active
                  ? "border-teal-400 bg-teal-500/18 text-teal-300"
                  : "border-white/10 bg-white/[0.03] text-slate-400 hover:text-white"
              }`}
            >
              {ar ? b.labelAr : b.labelEn}
              {count > 0 && <span className="ms-1.5 opacity-75">({count})</span>}
            </button>
          );
        })}
      </div>

      {seriesForSelected.length === 0 ? (
        <div
          className="rounded-2xl py-12 text-center text-xs px-4"
          style={{ border: "1px dashed var(--border)", color: "var(--text-3)" }}
        >
          {ar
            ? `لا توجد قراءات مسجّلة لـ «${activeBiomarker.labelAr}» بعد. ارفع صورة التحليل أو أضف قراءة لرسم المنحنى.`
            : `No readings for ${activeBiomarker.labelEn} yet. Upload a lab photo or add a value.`}
        </div>
      ) : (
        <div
          className="rounded-2xl p-4 space-y-4"
          style={{ border: "1px solid var(--border)", background: "var(--bg-surface)" }}
        >
          {latestReading && latestStatus && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-white/8">
              <div>
                <p className="text-xs" style={{ color: "var(--text-3)" }}>
                  {ar ? `آخر قراءة — ${activeBiomarker.labelAr}` : activeBiomarker.labelEn}
                </p>
                <div className="flex items-baseline gap-2 mt-0.5">
                  <span className="text-2xl font-black tabular-nums" style={{ color: "var(--text-1)" }}>
                    {activeBiomarker.kind === "qualitative"
                      ? formatLabValue(activeBiomarker, latestReading.value, ar)
                      : latestReading.value}
                  </span>
                  {activeBiomarker.kind !== "qualitative" && (
                    <span className="text-xs text-slate-400" dir="ltr">
                      {activeBiomarker.unit}
                    </span>
                  )}
                  <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${statusClass(latestStatus)}`}>
                    {statusLabel(latestStatus, ar, activeBiomarker.kind === "qualitative", activeBiomarker.positiveIsNormal)}
                  </span>
                </div>
                <p className="text-xs mt-1.5 leading-relaxed" style={{ color: "var(--text-2)" }}>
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
              <div className="rounded-xl bg-black/20 border border-white/8 px-3 py-2 text-xs shrink-0">
                <p className="text-[10px] text-slate-400">
                  {ar ? "المعدل المرجعي الطبيعي" : "Normal reference"}
                </p>
                <p className="font-mono font-bold text-teal-300 mt-0.5" dir="ltr">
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
              <div className="space-y-1.5">
                <p className="text-[11px] font-bold flex items-center gap-1.5 text-sky-400">
                  <TrendingUp className="h-3.5 w-3.5" />
                  {ar
                    ? "منحنى تطور القراءات الزمني (المنطقة الخضراء = النطاق الطبيعي)"
                    : "Time-series trend (green band = normal range)"}
                </p>
                <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-44 rounded-xl bg-black/25 border border-white/8">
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
                      stroke="#38bdf8"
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

          <div className="divide-y divide-white/5 pt-1">
            {seriesForSelected
              .slice()
              .reverse()
              .map((r) => (
                <div key={r.id} className="py-2 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-3">
                    <span className="font-mono font-bold text-white" dir="ltr">
                      {formatLabValue(activeBiomarker, r.value, ar)}
                    </span>
                    <span style={{ color: "var(--text-3)" }}>
                      {new Date(r.measuredAt).toLocaleDateString(ar ? "ar-IQ" : "en-US")}
                    </span>
                    {r.note && <span className="text-sky-400 text-[11px]">{r.note}</span>}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDelete(r.id)}
                    className="text-rose-400/70 hover:text-rose-400 p-1"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
          </div>
        </div>
      )}
    </div>
  );
}
