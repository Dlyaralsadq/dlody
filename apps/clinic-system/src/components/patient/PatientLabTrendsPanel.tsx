"use client";

import { useMemo, useState } from "react";
import { FlaskConical, Sparkles, TrendingUp, Plus, Trash2 } from "lucide-react";
import Button from "@/components/ui/Button";
import {
  LAB_BIOMARKERS,
  evaluateBiomarkerValue,
  extractLabValuesFromText,
} from "@/lib/labReference";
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
  measuredAt: Date | string;
  note: string | null;
}

export default function PatientLabTrendsPanel({
  locale,
  userId,
  initialReadings,
}: {
  locale: string;
  userId: string;
  initialReadings: LabReadingItem[];
}) {
  const ar = locale === "ar";
  const [readings, setReadings] = useState<LabReadingItem[]>(initialReadings);
  const [selectedKey, setSelectedKey] = useState<string>(
    initialReadings[initialReadings.length - 1]?.markerKey ?? "hba1c"
  );

  // Smart paste mode
  const [pasteOpen, setPasteOpen] = useState(false);
  const [pasteText, setPasteText] = useState("");
  const [pasteLabName, setPasteLabName] = useState("");
  const [extracting, setExtracting] = useState(false);
  const [extractMsg, setExtractMsg] = useState("");

  // Manual entry mode
  const [manualOpen, setManualOpen] = useState(false);
  const [manualKey, setManualKey] = useState("hba1c");
  const [manualVal, setManualVal] = useState("");
  const [manualDate, setManualDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [manualLab, setManualLab] = useState("");
  const [savingManual, setSavingManual] = useState(false);

  const groupedKeys = useMemo(() => {
    const keys = new Set<string>();
    readings.forEach((r) => keys.add(r.markerKey));
    return Array.from(keys);
  }, [readings]);

  const activeBiomarker = useMemo(
    () => LAB_BIOMARKERS.find((b) => b.key === selectedKey) ?? LAB_BIOMARKERS[0],
    [selectedKey]
  );

  const seriesForSelected = useMemo(() => {
    return readings
      .filter((r) => r.markerKey === activeBiomarker.key)
      .slice()
      .sort((a, b) => new Date(a.measuredAt).getTime() - new Date(b.measuredAt).getTime());
  }, [readings, activeBiomarker.key]);

  const latestReading = seriesForSelected[seriesForSelected.length - 1] ?? null;
  const latestStatus = latestReading
    ? evaluateBiomarkerValue(activeBiomarker, latestReading.value)
    : null;

  async function handleSmartExtract() {
    const parsed = extractLabValuesFromText(pasteText);
    if (parsed.length === 0) {
      setExtractMsg(
        ar
          ? "لم نعثر على رموز تحاليل معروفة في النص — جرّب كتابة مثل: HbA1c 6.8 أو Vit D 19 أو الإدخال اليدوي."
          : "No known lab markers detected — try manual entry."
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
        note: pasteLabName || undefined,
      }))
    );
    const fresh = await getPatientLabReadings(userId);
    setReadings(fresh as any);
    if (parsed[0]) setSelectedKey(parsed[0].spec.key);
    setExtracting(false);
    setPasteText("");
    setPasteOpen(false);
    setExtractMsg(
      ar
        ? `✓ تم استخراج وحفظ ${res.added} قراءة تحليل بنجاح!`
        : `✓ Extracted & saved ${res.added} lab results!`
    );
  }

  async function handleAddManual(e: React.FormEvent) {
    e.preventDefault();
    const num = parseFloat(manualVal);
    if (!Number.isFinite(num)) return;
    const bio = LAB_BIOMARKERS.find((b) => b.key === manualKey) ?? LAB_BIOMARKERS[0];
    setSavingManual(true);
    const res = await addPatientLabReadingsBatch(userId, [
      {
        markerKey: bio.key,
        value: num,
        measuredAt: manualDate,
        note: manualLab || undefined,
      },
    ]);
    const fresh = await getPatientLabReadings(userId);
    setSavingManual(false);
    if (res.success) {
      setReadings(fresh as any);
      setSelectedKey(bio.key);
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
      {/* Header Card */}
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
              {ar ? "قارئ ومحلل التحاليل الذكي + منحنى القراءات" : "Smart Lab Analyzer & Trends"}
            </h2>
            <p className="text-xs mt-0.5" style={{ color: "var(--text-3)" }}>
              {ar
                ? "افهم نتائج تحاليلك بالعربي البسيط وتابع تطور السكر التراكمي والفيتامينات والدهون عبر الزمن."
                : "Plain-language lab ranges & interactive biomarker trend chart."}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setPasteOpen((v) => !v);
              setManualOpen(false);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-sky-500/35 bg-sky-500/12 px-3 py-1.5 text-xs font-bold text-sky-300 hover:bg-sky-500/20 transition"
          >
            <Sparkles className="h-3.5 w-3.5" />
            {ar ? "لصق تقرير المختبر" : "Smart Paste"}
          </button>
          <Button
            size="sm"
            onClick={() => {
              setManualOpen((v) => !v);
              setPasteOpen(false);
            }}
          >
            <Plus className="h-3.5 w-3.5" />
            {ar ? "إضافة قراءة" : "Add Value"}
          </Button>
        </div>
      </div>

      {extractMsg && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-300">
          {extractMsg}
        </div>
      )}

      {/* Smart Paste Extractor */}
      {pasteOpen && (
        <div
          className="rounded-2xl p-4 space-y-3"
          style={{ border: "1px solid var(--border)", background: "var(--bg-surface)" }}
        >
          <p className="text-xs" style={{ color: "var(--text-2)" }}>
            {ar
              ? "انسخ نص رسالة المختبر (واتساب أو التقرير النصي) والصقه هنا ليقوم النظام باستخراج القيم آلياً:"
              : "Paste your lab report text below for instant auto-extraction:"}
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
              {ar ? "تحليل واستخراج القراءات" : "Extract & Save"}
            </Button>
          </div>
        </div>
      )}

      {/* Manual Single Entry */}
      {manualOpen && (
        <form
          onSubmit={handleAddManual}
          className="rounded-2xl p-4 space-y-3"
          style={{ border: "1px solid var(--border)", background: "var(--bg-surface)" }}
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="form-label">{ar ? "نوع التحليل" : "Biomarker"}</label>
              <select
                value={manualKey}
                onChange={(e) => setManualKey(e.target.value)}
                className="form-input w-full text-xs"
              >
                {LAB_BIOMARKERS.map((b) => (
                  <option key={b.key} value={b.key}>
                    {ar ? `${b.labelAr} (${b.unit})` : `${b.labelEn} (${b.unit})`}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="form-label">{ar ? "النتيجة الرقمية *" : "Value *"}</label>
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

      {/* Biomarker Selector Chips */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {LAB_BIOMARKERS.filter(
          (b) => groupedKeys.includes(b.key) || b.key === selectedKey || groupedKeys.length === 0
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

      {/* Interactive SVG Trend Chart + Plain-Language Interpretation */}
      {seriesForSelected.length === 0 ? (
        <div
          className="rounded-2xl py-12 text-center text-xs px-4"
          style={{ border: "1px dashed var(--border)", color: "var(--text-3)" }}
        >
          {ar
            ? `لا توجد قراءات مسجّلة لـ «${activeBiomarker.labelAr}» بعد — أضف قراءة أو الصق تقرير المختبر لرسم المنحنى الزمني.`
            : `No readings for ${activeBiomarker.labelEn} yet.`}
        </div>
      ) : (
        <div
          className="rounded-2xl p-4 space-y-4"
          style={{ border: "1px solid var(--border)", background: "var(--bg-surface)" }}
        >
          {/* Latest Value & Plain-Language Explanation */}
          {latestReading && latestStatus && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-white/8">
              <div>
                <p className="text-xs" style={{ color: "var(--text-3)" }}>
                  {ar ? `آخر قراءة — ${activeBiomarker.labelAr}` : activeBiomarker.labelEn}
                </p>
                <div className="flex items-baseline gap-2 mt-0.5">
                  <span className="text-2xl font-black tabular-nums" style={{ color: "var(--text-1)" }}>
                    {latestReading.value}
                  </span>
                  <span className="text-xs text-slate-400" dir="ltr">
                    {activeBiomarker.unit}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                      latestStatus === "normal"
                        ? "bg-emerald-500/18 text-emerald-400"
                        : latestStatus === "high"
                          ? "bg-rose-500/18 text-rose-400"
                          : "bg-amber-500/18 text-amber-400"
                    }`}
                  >
                    {latestStatus === "normal"
                      ? ar
                        ? "ضمن الطبيعي"
                        : "Normal"
                      : latestStatus === "high"
                        ? ar
                          ? "أعلى من الطبيعي"
                          : "High"
                        : ar
                          ? "أقل من الطبيعي"
                          : "Low"}
                  </span>
                </div>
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
                  {ar ? "المعدل المرجعي الطبيعي" : "Normal Reference"}
                </p>
                <p className="font-mono font-bold text-teal-300 mt-0.5" dir="ltr">
                  {activeBiomarker.refMin} – {activeBiomarker.refMax} {activeBiomarker.unit}
                </p>
              </div>
            </div>
          )}

          {/* SVG Line Trend Chart */}
          {(() => {
            const vals = seriesForSelected.map((s) => s.value);
            const allBounds = [...vals, activeBiomarker.refMin, activeBiomarker.refMax];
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

            const normTop = toY(activeBiomarker.refMax);
            const normBot = toY(activeBiomarker.refMin);
            const points = seriesForSelected.map((s, i) => `${toX(i)},${toY(s.value)}`).join(" ");

            return (
              <div className="space-y-1.5">
                <p className="text-[11px] font-bold flex items-center gap-1.5 text-sky-400">
                  <TrendingUp className="h-3.5 w-3.5" />
                  {ar
                    ? "منحنى تطور القراءات الزمني (المنطقة الخضراء = النطاق الطبيعي)"
                    : "Time-Series Trend (Green band = Normal Range)"}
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
                    const out =
                      s.value < activeBiomarker.refMin || s.value > activeBiomarker.refMax;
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
                        <text
                          x={cx}
                          y={cy - 9}
                          textAnchor="middle"
                          fill="#e2e8f0"
                          fontSize="10"
                          fontWeight="bold"
                        >
                          {s.value}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>
            );
          })()}

          {/* History rows */}
          <div className="divide-y divide-white/5 pt-1">
            {seriesForSelected
              .slice()
              .reverse()
              .map((r) => (
                <div key={r.id} className="py-2 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-3">
                    <span className="font-mono font-bold text-white" dir="ltr">
                      {r.value} {r.unit}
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
