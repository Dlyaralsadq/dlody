"use client";

import { useEffect, useRef, useState } from "react";
import {
  Download,
  ExternalLink,
  FileText,
  FlaskConical,
  ImageIcon,
  Loader2,
  Plus,
  Stethoscope,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import {
  addClinicalNote,
  addPatientDiagnosis,
  deletePatientDocument,
  getPatientChart,
  setDiagnosisStatus,
  uploadPatientDocument,
} from "@/app/actions/patientChart";
import { usePatientFileLinks } from "@/components/clinic/usePatientFileLinks";

type Chart = NonNullable<Awaited<ReturnType<typeof getPatientChart>>>;

/**
 * Optimizes huge camera photos (> 2.5 MB) to crisp 2200px JPEG (~400 KB) for fast upload
 * and universal browser preview, while leaving PDFs and normal-sized images untouched.
 */
export async function preparePatientUploadFile(file: File): Promise<File> {
  const nameLower = file.name.toLowerCase();
  const isPdf = file.type === "application/pdf" || nameLower.endsWith(".pdf");
  if (isPdf) return file;

  const isConvertible =
    nameLower.endsWith(".heic") ||
    nameLower.endsWith(".heif") ||
    file.type === "image/heic" ||
    file.type === "image/heif";

  if (!isConvertible && file.size <= 2.5 * 1024 * 1024) {
    return file;
  }
  if (!file.type.startsWith("image/") && !isConvertible) {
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

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", 0.88)
    );
    if (!blob || blob.size === 0) return file;

    const baseName = file.name.replace(/\.[^.]+$/, "") || "medical-image";
    return new File([blob], `${baseName}.jpg`, { type: "image/jpeg" });
  } catch {
    return file;
  }
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function PatientChartPanel({
  doctorId,
  patientId,
  locale,
  compact = false,
}: {
  doctorId: string;
  patientId: string;
  locale: string;
  /** When true, shows only the Images / Labs / PDFs uploader & list (for consultation / edit modals). */
  compact?: boolean;
}) {
  const ar = locale === "ar";
  const imageInputRef = useRef<HTMLInputElement>(null);
  const pdfInputRef = useRef<HTMLInputElement>(null);
  const anyInputRef = useRef<HTMLInputElement>(null);

  const [chart, setChart] = useState<Chart | null>(null);
  const [loading, setLoading] = useState(true);
  const [note, setNote] = useState("");
  const [diagnosis, setDiagnosis] = useState("");
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<"lab" | "image" | "pdf">("lab");
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [previewDoc, setPreviewDoc] = useState<{ id: string; title: string } | null>(null);
  const fileLinks = usePatientFileLinks(chart?.documents.map((doc) => doc.id) ?? []);

  async function reload() {
    const data = await getPatientChart(doctorId, patientId);
    setChart(data);
    setLoading(false);
  }

  useEffect(() => {
    setLoading(true);
    void reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doctorId, patientId]);

  useEffect(() => {
    if (!compact) return;
    const timer = setInterval(() => {
      void getPatientChart(doctorId, patientId).then((data) => {
        if (data) setChart(data);
      });
    }, 8000);
    return () => clearInterval(timer);
  }, [compact, doctorId, patientId]);

  async function saveNote() {
    setBusy(true);
    setError("");
    const result = await addClinicalNote(doctorId, patientId, note);
    setBusy(false);
    if (!result.success) {
      setError(ar ? "تعذر حفظ الملاحظة" : "Could not save the note");
      return;
    }
    setNote("");
    await reload();
  }

  async function saveDiagnosis() {
    setBusy(true);
    setError("");
    const result = await addPatientDiagnosis(doctorId, patientId, diagnosis);
    setBusy(false);
    if (!result.success) {
      setError(ar ? "تعذر حفظ التشخيص" : "Could not save the diagnosis");
      return;
    }
    setDiagnosis("");
    await reload();
  }

  async function uploadFiles(fileList: FileList | File[], forcedCategory?: "lab" | "image" | "pdf") {
    const files = Array.from(fileList);
    if (files.length === 0) return;

    setUploading(true);
    setError("");
    setSuccessMsg("");

    let uploadedCount = 0;

    for (const rawFile of files) {
      const prepared = await preparePatientUploadFile(rawFile);
      const isPdf =
        prepared.type === "application/pdf" || prepared.name.toLowerCase().endsWith(".pdf");
      const chosenCat = isPdf ? "pdf" : forcedCategory ?? category;

      const formData = new FormData();
      formData.set("doctorId", doctorId);
      formData.set("patientId", patientId);
      formData.set("category", chosenCat);
      formData.set("title", files.length === 1 ? title.trim() : "");
      formData.set("file", prepared);

      let ok = false;
      let errCode = "";

      try {
        const res = await uploadPatientDocument(formData);
        if (res.success === false) {
          errCode = res.error;
        } else {
          ok = true;
        }
      } catch {
        // Fallback to /api/patient-files route
        try {
          const httpRes = await fetch("/api/patient-files", { method: "POST", body: formData });
          if (httpRes.ok) {
            ok = true;
          } else {
            const j = (await httpRes.json().catch(() => null)) as { error?: string } | null;
            errCode = j?.error ?? "upload_failed";
          }
        } catch {
          errCode = "upload_failed";
        }
      }

      if (ok) {
        uploadedCount += 1;
      } else {
        const msgMap: Record<string, string> = {
          file_too_large: ar
            ? "حجم الملف أكبر من الحد المسموح (حتى 25 ميغابايت)"
            : "File exceeds the 25 MB limit",
          invalid_type: ar
            ? "يُسمح بجميع صيغ الصور (JPG, PNG, WEBP, HEIC) وملفات PDF"
            : "Supported formats: JPG, PNG, WEBP, HEIC images and PDF files",
          unauthorized: ar ? "انتهت الجلسة، أعد تحديث الصفحة" : "Session expired, refresh the page",
        };
        setError(
          msgMap[errCode] ??
            (ar ? "تعذّر رفع الملف، تحقق من الاتصال وحاول مجدداً" : "Upload failed, please try again")
        );
      }
    }

    setUploading(false);

    if (uploadedCount > 0) {
      setTitle("");
      setSuccessMsg(
        ar
          ? `تم إرفاق ${uploadedCount === 1 ? "الملف" : `${uploadedCount} ملفات`} بنجاح ✓`
          : `Uploaded ${uploadedCount} file(s) ✓`
      );
      window.setTimeout(() => setSuccessMsg(""), 3000);
      await reload();
    }
  }

  async function handleDeleteDoc(docId: string) {
    if (!confirm(ar ? "حذف هذا المرفق من ملف المريض؟" : "Delete this attachment?")) return;
    setDeletingId(docId);
    const r = await deletePatientDocument(doctorId, docId);
    setDeletingId(null);
    if (r.success) {
      await reload();
    }
  }

  if (loading) {
    return (
      <div className="flex items-center gap-2 text-xs text-slate-500 py-3">
        <Loader2 className="h-4 w-4 animate-spin" />
        {ar ? "جاري فتح الملف الطبي..." : "Opening the medical file..."}
      </div>
    );
  }

  if (!chart) return null;

  return (
    <div className="space-y-4">
      {!compact && (
        <p className="text-xs font-bold text-slate-500 uppercase tracking-widest">
          {ar ? "الملف الطبي والمرفقات" : "Medical chart & attachments"}
        </p>
      )}

      {error && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
          {error}
        </div>
      )}
      {successMsg && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs font-semibold text-emerald-300">
          {successMsg}
        </div>
      )}

      {/* ── Images, Lab Tests & PDFs (placed FIRST so doctors see it immediately) ── */}
      <section
        className="rounded-2xl border border-emerald-500/25 bg-emerald-500/[0.04] p-3.5 space-y-3"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          if (e.dataTransfer.files?.length) {
            void uploadFiles(e.dataTransfer.files);
          }
        }}
      >
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-bold text-emerald-300 flex items-center gap-1.5">
            <ImageIcon className="h-4 w-4" />
            {ar ? "الصور والتحاليل وملفات PDF" : "Images, lab tests & PDFs"}
          </p>
          <span className="text-[10px] text-slate-400">
            {chart.documents.length > 0
              ? ar
                ? `${chart.documents.length} مرفق`
                : `${chart.documents.length} files`
              : ar
                ? "حتى 25MB"
                : "Up to 25MB"}
          </span>
        </div>

        {/* Optional title + category */}
        <div className="flex flex-wrap gap-2">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={ar ? "عنوان اختياري (مثال: تحليل دم / أشعة صدر)..." : "Optional title (e.g. CBC / X-Ray)..."}
            className="form-input flex-1 min-w-40 text-xs py-2"
          />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as "lab" | "image" | "pdf")}
            className="form-input w-auto text-xs py-2"
          >
            <option value="lab">{ar ? "تحليل مختبري" : "Lab test"}</option>
            <option value="image">{ar ? "صورة / أشعة" : "Image / Scan"}</option>
            <option value="pdf">{ar ? "تقرير PDF" : "PDF report"}</option>
          </select>
        </div>

        {/* Hidden file inputs triggered via explicit button refs */}
        <input
          ref={imageInputRef}
          type="file"
          accept="image/*"
          multiple
          className="sr-only"
          onChange={(e) => {
            if (e.target.files?.length) void uploadFiles(e.target.files);
            e.target.value = "";
          }}
        />
        <input
          ref={pdfInputRef}
          type="file"
          accept=".pdf,application/pdf"
          multiple
          className="sr-only"
          onChange={(e) => {
            if (e.target.files?.length) void uploadFiles(e.target.files, "pdf");
            e.target.value = "";
          }}
        />
        <input
          ref={anyInputRef}
          type="file"
          accept=".pdf,.jpg,.jpeg,.png,.webp,.gif,.heic,.heif,.bmp,.tif,.tiff,image/*,application/pdf"
          multiple
          className="sr-only"
          onChange={(e) => {
            if (e.target.files?.length) void uploadFiles(e.target.files);
            e.target.value = "";
          }}
        />

        {/* Action buttons */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <button
            type="button"
            disabled={uploading}
            onClick={() => {
              setCategory("lab");
              imageInputRef.current?.click();
            }}
            className="flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 px-3 py-2.5 text-xs font-bold text-white transition disabled:opacity-50"
          >
            {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <FlaskConical className="h-3.5 w-3.5" />}
            {ar ? "رفع صورة / تحليل" : "Upload image / lab"}
          </button>

          <button
            type="button"
            disabled={uploading}
            onClick={() => pdfInputRef.current?.click()}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-indigo-400/35 bg-indigo-500/15 hover:bg-indigo-500/25 px-3 py-2.5 text-xs font-bold text-indigo-200 transition disabled:opacity-50"
          >
            {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <FileText className="h-3.5 w-3.5" />}
            {ar ? "رفع ملف PDF" : "Upload PDF"}
          </button>

          <button
            type="button"
            disabled={uploading}
            onClick={() => anyInputRef.current?.click()}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-white/12 bg-white/5 hover:bg-white/10 px-3 py-2.5 text-xs font-semibold text-slate-200 transition disabled:opacity-50"
          >
            <Upload className="h-3.5 w-3.5" />
            {ar ? "تصفح الملفات" : "Browse files"}
          </button>
        </div>

        {/* Uploaded documents list */}
        {chart.documents.length === 0 ? (
          <p className="text-center text-[11px] text-slate-500 py-2">
            {ar
              ? "لا توجد صور أو تحاليل أو ملفات PDF مرفقة بعد"
              : "No images, lab results, or PDFs uploaded yet"}
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
            {chart.documents.map((doc) => {
              const isPdf = doc.mimeType === "application/pdf" || doc.category === "pdf";
              const catLabel =
                doc.category === "lab"
                  ? ar ? "تحليل" : "LAB"
                  : isPdf
                    ? "PDF"
                    : ar ? "صورة" : "IMAGE";

              const viewUrl = fileLinks[doc.id]?.view;
              const downloadUrl = fileLinks[doc.id]?.download;

              return (
                <div
                  key={doc.id}
                  className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-black/25 p-2.5"
                >
                  {isPdf ? (
                    <a
                      href={viewUrl}
                      target="_blank"
                      rel="noreferrer"
                      aria-disabled={!viewUrl}
                      onClick={(event) => {
                        if (!viewUrl) event.preventDefault();
                      }}
                      className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-lg bg-rose-500/15 border border-rose-500/30 text-rose-300"
                    >
                      <FileText className="h-5 w-5" />
                      <span className="text-[9px] font-bold">PDF</span>
                    </a>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setPreviewDoc({ id: doc.id, title: doc.title })}
                      className="h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-white/10 bg-slate-900"
                    >
                      {viewUrl ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img src={viewUrl} alt={doc.title} className="h-full w-full object-cover" />
                      ) : (
                        <span className="block h-full w-full bg-slate-800" />
                      )}
                    </button>
                  )}

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-white">
                      {doc.title}
                      {compact && Date.now() - new Date(doc.createdAt).getTime() < 2 * 60 * 60 * 1000 && (
                        <span className="ms-1.5 rounded-full bg-emerald-500/20 px-1.5 py-0.5 text-[9px] font-bold text-emerald-300">
                          {ar ? "جديد" : "New"}
                        </span>
                      )}
                    </p>
                    <p className="text-[10px] text-slate-400 mt-0.5">
                      {catLabel} • {formatBytes(doc.sizeBytes)} •{" "}
                      {new Date(doc.createdAt).toLocaleDateString(ar ? "ar-IQ" : "en-GB")}
                    </p>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    {isPdf ? (
                      <a
                        href={viewUrl}
                        target="_blank"
                        rel="noreferrer"
                        title={ar ? "فتح" : "Open"}
                        aria-disabled={!viewUrl}
                        onClick={(event) => {
                          if (!viewUrl) event.preventDefault();
                        }}
                        className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-300 hover:bg-white/10 transition"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setPreviewDoc({ id: doc.id, title: doc.title })}
                        title={ar ? "معاينة" : "Preview"}
                        className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-300 hover:bg-white/10 transition"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </button>
                    )}
                    <a
                      href={downloadUrl}
                      download
                      title={ar ? "تنزيل" : "Download"}
                      aria-disabled={!downloadUrl}
                      onClick={(event) => {
                        if (!downloadUrl) event.preventDefault();
                      }}
                      className="flex h-7 w-7 items-center justify-center rounded-lg text-emerald-300 hover:bg-emerald-500/15 transition"
                    >
                      <Download className="h-3.5 w-3.5" />
                    </a>
                    <button
                      type="button"
                      disabled={deletingId === doc.id}
                      onClick={() => void handleDeleteDoc(doc.id)}
                      title={ar ? "حذف" : "Delete"}
                      className="flex h-7 w-7 items-center justify-center rounded-lg text-rose-400 hover:bg-rose-500/15 transition disabled:opacity-40"
                    >
                      {deletingId === doc.id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Trash2 className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {!compact && (
        <>
          <section className="rounded-xl border border-white/8 bg-white/3 p-3 space-y-2">
            <p className="text-xs font-semibold text-indigo-300 flex items-center gap-1.5">
              <Stethoscope className="h-3.5 w-3.5" />
              {ar ? "التشخيصات" : "Diagnoses"}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {chart.diagnoses.length === 0 && (
                <p className="text-xs text-slate-500">
                  {ar ? "لا تشخيصات مسجّلة بعد" : "No diagnoses yet"}
                </p>
              )}
              {chart.diagnoses.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() =>
                    void setDiagnosisStatus(
                      doctorId,
                      item.id,
                      item.status === "active" ? "resolved" : "active"
                    ).then(reload)
                  }
                  className={`rounded-full px-2.5 py-1 text-xs border ${
                    item.status === "active"
                      ? "border-indigo-400/40 text-indigo-200 bg-indigo-500/15"
                      : "border-white/10 text-slate-500 line-through"
                  }`}
                >
                  {item.title}
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              <input
                value={diagnosis}
                onChange={(e) => setDiagnosis(e.target.value)}
                placeholder={ar ? "تشخيص جديد" : "New diagnosis"}
                className="form-input flex-1 text-sm"
              />
              <button
                type="button"
                disabled={busy || diagnosis.trim().length < 2}
                onClick={() => void saveDiagnosis()}
                className="rounded-xl bg-indigo-600 px-3 text-xs text-white disabled:opacity-40"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </section>

          <section className="rounded-xl border border-white/8 bg-white/3 p-3 space-y-2">
            <p className="text-xs font-semibold text-amber-300 flex items-center gap-1.5">
              <FileText className="h-3.5 w-3.5" />
              {ar ? "الملاحظات السريرية" : "Clinical notes"}
            </p>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={2}
              placeholder={ar ? "ملاحظة الزيارة أو الخطة العلاجية" : "Visit note or care plan"}
              className="form-input resize-none text-sm"
            />
            <button
              type="button"
              disabled={busy || note.trim().length < 2}
              onClick={() => void saveNote()}
              className="rounded-xl bg-white/10 px-3 py-1.5 text-xs text-white disabled:opacity-40"
            >
              {ar ? "حفظ الملاحظة" : "Save note"}
            </button>
            <div className="space-y-2">
              {chart.notes.map((item) => (
                <div key={item.id} className="rounded-lg bg-black/20 px-3 py-2">
                  <p className="text-xs text-slate-200 leading-relaxed">{item.body}</p>
                  <p className="text-[10px] text-slate-500 mt-1">
                    {new Date(item.createdAt).toLocaleString(ar ? "ar-IQ" : "en-GB")}
                  </p>
                </div>
              ))}
            </div>
          </section>
        </>
      )}

      {/* Fullscreen image preview modal */}
      {previewDoc && (
        <div
          className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
          onClick={() => setPreviewDoc(null)}
        >
          <div
            className="relative max-h-[90vh] max-w-4xl overflow-hidden rounded-2xl border border-white/15 bg-[#0b1020] p-2"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 px-3 py-2">
              <p className="truncate text-xs font-bold text-white">{previewDoc.title}</p>
              <div className="flex items-center gap-2">
                <a
                  href={fileLinks[previewDoc.id]?.download}
                  download
                  aria-disabled={!fileLinks[previewDoc.id]?.download}
                  onClick={(event) => {
                    if (!fileLinks[previewDoc.id]?.download) event.preventDefault();
                  }}
                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white"
                >
                  <Download className="h-3 w-3" />
                  {ar ? "تنزيل" : "Download"}
                </a>
                <button
                  type="button"
                  onClick={() => setPreviewDoc(null)}
                  className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/10 text-white hover:bg-white/20"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
            {fileLinks[previewDoc.id]?.view ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={fileLinks[previewDoc.id]?.view}
                alt={previewDoc.title}
                className="max-h-[80vh] w-auto mx-auto rounded-xl object-contain"
              />
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}
