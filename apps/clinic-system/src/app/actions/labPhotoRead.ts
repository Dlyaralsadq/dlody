"use server";

import { getAppSession } from "@/lib/auth";
import { extractLabValuesFromText, type ParsedLabValue } from "@/lib/labReference";
import { recognizeLabImage } from "@/lib/labOcr";
import { addPatientLabReadingsBatch } from "@/app/actions/smartPatientSuite";

const MAX_BYTES = 8 * 1024 * 1024;

export type LabPhotoReadResult = {
  success: boolean;
  error?: string;
  text?: string;
  results?: Array<{
    key: string;
    labelAr: string;
    labelEn: string;
    categoryAr: string;
    categoryEn: string;
    value: number;
    unit: string;
    refMin: number;
    refMax: number;
    status: "low" | "normal" | "high";
    kind: "numeric" | "qualitative";
    whatAr: string;
    whatEn: string;
    explainAr: string;
    explainEn: string;
    rawLine: string;
  }>;
  saved?: number;
};

function explain(parsed: ParsedLabValue, high: boolean, low: boolean): { ar: string; en: string } {
  if (high) return { ar: parsed.spec.explainHighAr, en: parsed.spec.explainHighEn };
  if (low) return { ar: parsed.spec.explainLowAr, en: parsed.spec.explainLowEn };
  return { ar: parsed.spec.explainNormalAr, en: parsed.spec.explainNormalEn };
}

export async function readPatientLabPhoto(formData: FormData): Promise<LabPhotoReadResult> {
  const session = await getAppSession();
  if (!session || session.role !== "patient") return { success: false, error: "unauthorized" };

  const file = formData.get("file");
  if (!(file instanceof File)) return { success: false, error: "no_file" };
  if (file.size <= 0 || file.size > MAX_BYTES) return { success: false, error: "file_too_large" };
  if (file.type && !file.type.startsWith("image/") && file.type !== "application/octet-stream") {
    return { success: false, error: "unsupported" };
  }

  const gender = String(formData.get("gender") ?? "") || null;
  const locale = String(formData.get("locale") ?? "ar");
  const ar = locale === "ar";
  const buffer = Buffer.from(await file.arrayBuffer());

  let text = "";
  try {
    text = await recognizeLabImage(buffer);
  } catch (error) {
    console.error("[lab-photo] OCR failed", error);
    return { success: false, error: "ocr_failed" };
  }

  const parsed = extractLabValuesFromText(text, gender);
  if (parsed.length === 0) {
    return { success: true, text, results: [], saved: 0 };
  }

  const saved = await addPatientLabReadingsBatch(
    session.userId,
    parsed.map((item) => ({
      markerKey: item.spec.key,
      value: item.value,
      refMin: item.refMin,
      refMax: item.refMax,
      note: ar ? "مقروء من صورة التحليل" : "Read from lab photo",
    }))
  );

  return {
    success: true,
    text,
    saved: saved.added,
    results: parsed.map((item) => {
      const copy = explain(item, item.status === "high", item.status === "low");
      return {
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
        explainAr: copy.ar,
        explainEn: copy.en,
        rawLine: item.rawLine,
      };
    }),
  };
}
