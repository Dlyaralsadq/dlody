import { LAB_BIOMARKERS, type BiomarkerSpec } from "@/lib/labCatalog";

export type { BiomarkerSpec, LabKind } from "@/lib/labCatalog";
export { LAB_BIOMARKERS, LAB_CATEGORIES } from "@/lib/labCatalog";

export type LabStatus = "low" | "normal" | "high";

export interface ParsedLabValue {
  spec: BiomarkerSpec;
  value: number;
  status: LabStatus;
  refMin: number;
  refMax: number;
  unit: string;
  rawLine: string;
}

export function referenceRange(spec: BiomarkerSpec, gender?: string | null): { refMin: number; refMax: number } {
  const female = gender === "female" || gender === "أنثى" || gender === "انثى";
  const male = gender === "male" || gender === "ذكر";
  if (female && spec.refMinFemale != null && spec.refMaxFemale != null) {
    return { refMin: spec.refMinFemale, refMax: spec.refMaxFemale };
  }
  if (male && spec.refMinMale != null && spec.refMaxMale != null) {
    return { refMin: spec.refMinMale, refMax: spec.refMaxMale };
  }
  return { refMin: spec.refMin, refMax: spec.refMax };
}

export function evaluateBiomarkerValue(
  spec: BiomarkerSpec,
  value: number,
  range?: { refMin: number; refMax: number }
): LabStatus {
  if (spec.kind === "qualitative") {
    const positive = value > 0;
    if (spec.positiveIsNormal) return positive ? "normal" : "low";
    return positive ? "high" : "normal";
  }
  const refMin = range?.refMin ?? spec.refMin;
  const refMax = range?.refMax ?? spec.refMax;
  if (value < refMin) return "low";
  if (value > refMax) return "high";
  return "normal";
}

export function formatLabValue(spec: BiomarkerSpec, value: number, ar: boolean): string {
  if (spec.kind === "qualitative") {
    if (spec.positiveIsNormal) {
      return value > 0 ? (ar ? "إيجابي / توجد مناعة" : "Positive / immune") : (ar ? "سلبي / لا توجد مناعة ظاهرة" : "Negative / no detected immunity");
    }
    return value > 0 ? (ar ? "إيجابي / تفاعلي" : "Positive / reactive") : (ar ? "سلبي / غير تفاعلي" : "Negative / non-reactive");
  }
  return `${value}${spec.unit ? ` ${spec.unit}` : ""}`;
}

export function formatReference(spec: BiomarkerSpec, refMin: number, refMax: number, ar: boolean): string {
  if (spec.kind === "qualitative") {
    return spec.positiveIsNormal
      ? (ar ? "المطلوب عادة: إيجابي إذا أُخذ اللقاح أو حدثت مناعة" : "Usually expected: positive if vaccinated or immune")
      : (ar ? "المعدل الطبيعي: سلبي / غير تفاعلي" : "Normal: negative / non-reactive");
  }
  return `${refMin} – ${refMax}${spec.unit ? ` ${spec.unit}` : ""}`;
}

function normalizeDigits(text: string): string {
  return text.replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)));
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function aliasMatches(alias: string, line: string): boolean {
  const needle = alias.toLowerCase().trim();
  if (!needle) return false;
  const hay = line.toLowerCase();
  if (/[\u0600-\u06FF]/.test(needle)) return hay.includes(needle);
  if (needle.length <= 3) {
    return new RegExp(`(?:^|[^a-z0-9])${escapeRegExp(needle)}(?:$|[^a-z0-9])`, "i").test(hay);
  }
  return hay.includes(needle);
}

function bestAliasLength(spec: BiomarkerSpec, line: string): number {
  let best = 0;
  for (const alias of spec.aliases) {
    if (aliasMatches(alias, line)) best = Math.max(best, alias.trim().length);
  }
  return best;
}

function qualitativeValue(text: string): number | null {
  const lower = text.toLowerCase();
  const negative = /(non[-\s]?reactive|negative|not detected|absent|nil|سلبي|غير تفاعلي|غير موجود|غير كاشف)/i.test(lower);
  const positive = /(positive|reactive|detected|present|trace|إيجابي|ايجابي|تفاعلي|موجود|كاشف|\+\+\+|\+\+|\+)/i.test(lower);
  if (negative && !positive) return 0;
  if (positive && !negative) return 1;
  if (negative && positive) {
    if (/(non[-\s]?reactive|negative|سلبي|غير تفاعلي)/i.test(lower)) return 0;
  }
  return null;
}

function parseRange(text: string): { refMin: number; refMax: number } | null {
  const match = text.match(/(\d+(?:\.\d+)?)\s*[-–—]\s*(\d+(?:\.\d+)?)/);
  if (!match) return null;
  const refMin = Number(match[1]);
  const refMax = Number(match[2]);
  if (!Number.isFinite(refMin) || !Number.isFinite(refMax) || refMax <= refMin) return null;
  return { refMin, refMax };
}

function firstResultNumber(text: string): number | null {
  const cleaned = text
    .replace(/hba1c|a1c|d3|25-oh|b12|b6|t3|t4|ca\s*19-9|ca\s*15-3|ca-?125|covid-?19|g6pd|c3|c4/gi, " ")
    .replace(/,/g, ".");
  const range = parseRange(cleaned);
  const withoutRange = range
    ? cleaned.replace(/(\d+(?:\.\d+)?)\s*[-–—]\s*(\d+(?:\.\d+)?)/, " ")
    : cleaned;
  const match = withoutRange.match(/(\d+(?:\.\d+)?)/);
  if (!match) return null;
  const value = Number(match[1]);
  if (!Number.isFinite(value) || value < 0 || value > 100000) return null;
  return value;
}

function pickSpecForLine(line: string, used: Set<string>): BiomarkerSpec | null {
  let winner: BiomarkerSpec | null = null;
  let best = 0;
  for (const spec of LAB_BIOMARKERS) {
    if (used.has(spec.key)) continue;
    const score = bestAliasLength(spec, line);
    if (score > best) {
      best = score;
      winner = spec;
    }
  }
  return winner;
}

/**
 * Extracts lab values from OCR or pasted report text.
 * Prefers the number next to the test name, and uses the report's own range when present.
 */
export function extractLabValuesFromText(
  rawText: string,
  gender?: string | null
): ParsedLabValue[] {
  const text = normalizeDigits(rawText).replace(/\u00a0/g, " ");
  const lines = text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  const results: ParsedLabValue[] = [];
  const used = new Set<string>();

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const spec = pickSpecForLine(line, used);
    if (!spec) continue;

    const window = [line, lines[i + 1] ?? "", lines[i + 2] ?? ""].join(" ");
    const fallback = referenceRange(spec, gender);
    const reportRange = spec.kind === "qualitative" ? null : parseRange(window);
    const range = reportRange ?? fallback;

    let value: number | null = null;
    if (spec.kind === "qualitative") {
      value = qualitativeValue(window);
    } else {
      value = firstResultNumber(window);
    }
    if (value == null) continue;

    results.push({
      spec,
      value,
      status: evaluateBiomarkerValue(spec, value, range),
      refMin: range.refMin,
      refMax: range.refMax,
      unit: spec.unit,
      rawLine: line,
    });
    used.add(spec.key);
  }

  return results;
}
