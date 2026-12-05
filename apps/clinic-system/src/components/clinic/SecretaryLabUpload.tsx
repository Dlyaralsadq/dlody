"use client";

import { useRef, useState } from "react";
import { Camera, FileText, Loader2 } from "lucide-react";
import { uploadPatientDocument } from "@/app/actions/patientChart";
import { preparePatientUploadFile } from "@/components/clinic/PatientChartPanel";

export default function SecretaryLabUpload({
  doctorId,
  patientId,
  locale,
  defaultTitle,
}: {
  doctorId: string;
  patientId: string;
  locale: string;
  defaultTitle?: string | null;
}) {
  const ar = locale === "ar";
  const imageRef = useRef<HTMLInputElement>(null);
  const pdfRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function send(list: FileList | null, asPdf: boolean) {
    const files = list ? Array.from(list) : [];
    if (files.length === 0) return;
    setBusy(true);
    setError("");
    setMessage("");
    const title = (defaultTitle || "").trim() || (ar ? "تحليل" : "Lab");
    for (const raw of files) {
      const prepared = await preparePatientUploadFile(raw);
      const isPdf = prepared.type === "application/pdf" || prepared.name.toLowerCase().endsWith(".pdf");
      const formData = new FormData();
      formData.set("doctorId", doctorId);
      formData.set("patientId", patientId);
      formData.set("category", isPdf || asPdf ? "pdf" : "lab");
      formData.set("title", title);
      formData.set("file", prepared);
      const result = await uploadPatientDocument(formData);
      if (!result.success) {
        const code = "error" in result ? result.error : "upload_failed";
        setBusy(false);
        setError(
          code === "file_too_large"
            ? ar ? "الملف أكبر من الحد المسموح" : "The file is too large"
            : code === "unsupported"
              ? ar ? "الصيغ المقبولة: صورة أو PDF" : "Use an image or a PDF"
              : ar ? "تعذر رفع التحليل" : "Could not upload the result"
        );
        return;
      }
    }
    setBusy(false);
    setMessage(ar ? "رُفع التحليل، وسيراه الطبيب عند دخول المريض" : "Uploaded. The doctor will see it when the patient enters");
  }

  return (
    <div className="flex flex-col items-stretch gap-1 sm:items-end">
      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          disabled={busy}
          onClick={() => imageRef.current?.click()}
          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-500 disabled:opacity-50"
        >
          {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Camera className="h-3.5 w-3.5" />}
          {ar ? "رفع التحليل" : "Upload result"}
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => pdfRef.current?.click()}
          className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-400/35 bg-indigo-500/15 px-2.5 py-1.5 text-xs font-bold text-indigo-200 hover:bg-indigo-500/25 disabled:opacity-50"
        >
          <FileText className="h-3.5 w-3.5" />
          PDF
        </button>
      </div>
      {message && <p className="text-[11px] font-semibold text-emerald-300">{message}</p>}
      {error && <p className="text-[11px] text-rose-300">{error}</p>}
      <input
        ref={imageRef}
        type="file"
        accept="image/*"
        multiple
        className="sr-only"
        onChange={(e) => {
          void send(e.target.files, false);
          e.target.value = "";
        }}
      />
      <input
        ref={pdfRef}
        type="file"
        accept=".pdf,application/pdf"
        multiple
        className="sr-only"
        onChange={(e) => {
          void send(e.target.files, true);
          e.target.value = "";
        }}
      />
    </div>
  );
}
