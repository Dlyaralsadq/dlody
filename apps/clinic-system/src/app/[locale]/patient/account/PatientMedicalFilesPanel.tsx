"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { format } from "date-fns";
import { ar as arLocale } from "date-fns/locale";
import {
  FileText,
  Stethoscope,
  Pill,
  Activity,
  FlaskConical,
  Download,
  ExternalLink,
  ChevronRight,
  RefreshCw,
  Clock,
  AlertTriangle,
  HeartPulse,
  CheckCircle2,
  X,
  FolderHeart,
  Calendar,
} from "lucide-react";
import DoctorAvatar from "@/components/ui/DoctorAvatar";
import { listRowStyle } from "@/components/layout/AppNavRow";
import ClinicalBlock from "@/components/clinic/ClinicalBlock";
import { fetchLivePatientMedicalFiles } from "@/app/actions/patientMedicalFiles";
import { usePatientFileLinks } from "@/components/clinic/usePatientFileLinks";
import type { DoctorMedicalFileDTO } from "@/lib/patientMedicalFiles";

export default function PatientMedicalFilesPanel({
  initialFiles,
  locale,
}: {
  initialFiles: DoctorMedicalFileDTO[];
  locale: string;
}) {
  const ar = locale === "ar";
  const [files, setFiles] = useState<DoctorMedicalFileDTO[]>(initialFiles);
  const [selectedDoctorId, setSelectedDoctorId] = useState<string | null>(null);
  const [previewDoc, setPreviewDoc] = useState<{ id: string; title: string } | null>(null);
  const documentIds = useMemo(() => files.flatMap((file) => file.documents.map((doc) => doc.id)), [files]);
  const fileLinks = usePatientFileLinks(documentIds);
  const [isRefreshing, startTransition] = useTransition();

  // Live auto-sync every 8s + on window focus so any doctor update appears automatically
  useEffect(() => {
    let active = true;
    const syncNow = async () => {
      try {
        const fresh = await fetchLivePatientMedicalFiles();
        if (active) setFiles(fresh);
      } catch {
        /* ignore transient network errors */
      }
    };

    const interval = setInterval(syncNow, 8000);
    const onFocus = () => {
      syncNow();
    };
    window.addEventListener("focus", onFocus);
    return () => {
      active = false;
      clearInterval(interval);
      window.removeEventListener("focus", onFocus);
    };
  }, []);

  const manualRefresh = () => {
    startTransition(async () => {
      const fresh = await fetchLivePatientMedicalFiles();
      setFiles(fresh);
    });
  };

  const selectedFile = selectedDoctorId
    ? files.find((f) => f.doctorId === selectedDoctorId) ?? null
    : null;

  const formatDate = (iso: string) => {
    try {
      return format(new Date(iso), "d MMM yyyy — HH:mm", ar ? { locale: arLocale } : undefined);
    } catch {
      return iso;
    }
  };

  const formatShortDate = (iso: string) => {
    try {
      return format(new Date(iso), "d MMM yyyy", ar ? { locale: arLocale } : undefined);
    } catch {
      return iso;
    }
  };

  const visitTypeLabel = (type: string) =>
    ({
      consultation: ar ? "كشف واستشارة" : "Consultation",
      followUp: ar ? "مراجعة" : "Follow-up",
      emergency: ar ? "حالة طارئة" : "Emergency",
      procedure: ar ? "إجراء طبي" : "Procedure",
      surgery: ar ? "عملية" : "Surgery",
    })[type] ?? type;

  /* ════════════════════════════════════════════════════════════
     DETAILED SINGLE-DOCTOR MEDICAL FILE VIEW
  ════════════════════════════════════════════════════════════ */
  if (selectedFile) {
    const docName = ar ? selectedFile.doctor.nameAr : selectedFile.doctor.name;
    const specName = ar
      ? selectedFile.doctor.specialty.nameAr
      : selectedFile.doctor.specialty.name;
    const prescriptionsCount = selectedFile.visits.filter((v) => v.prescription?.trim()).length;

    return (
      <div className="space-y-4 animate-fade-up">
        {/* Top Back + Live Sync Bar */}
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setSelectedDoctorId(null)}
            className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition hover:opacity-80"
            style={{
              background: "var(--bg-surface)",
              border: "1px solid var(--border)",
              color: "var(--text-1)",
            }}
          >
            <ChevronRight size={14} className={ar ? "" : "rotate-180"} />
            {ar ? "جميع الملفات الطبية" : "All Medical Files"}
          </button>

          <button
            type="button"
            onClick={manualRefresh}
            disabled={isRefreshing}
            className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition"
            style={{
              background: "var(--bg-surface)",
              border: "1px solid var(--border)",
              color: "var(--text-2)",
            }}
          >
            <RefreshCw size={13} className={isRefreshing ? "animate-spin text-sky-500" : "text-sky-500"} />
            {ar ? "مزامنة حية" : "Live Sync"}
          </button>
        </div>

        {/* Doctor Medical File Header Card */}
        <div
          className="rounded-2xl overflow-hidden"
          style={{
            background: "var(--bg-surface)",
            border: "1px solid var(--border)",
            boxShadow: "var(--shadow-card)",
          }}
        >
          <div
            className="p-4 sm:p-5 flex items-start gap-3.5"
            style={{
              background:
                "linear-gradient(135deg, rgba(2, 132, 199, 0.12) 0%, rgba(6, 182, 212, 0.06) 100%)",
              borderBottom: "1px solid var(--border)",
            }}
          >
            <DoctorAvatar
              logoUrl={selectedFile.doctor.logoUrl}
              specialtyId={selectedFile.doctor.specialty.id}
              size="lg"
              className="h-14 w-14 rounded-2xl shrink-0"
            />
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base sm:text-lg font-black truncate" style={{ color: "var(--text-1)" }}>
                  {docName}
                </h2>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold text-emerald-500">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  {ar ? "متصل بعيادة الطبيب" : "Synced with Clinic"}
                </span>
              </div>
              <p className="text-xs font-bold text-sky-500 mt-0.5">{specName}</p>
              <p className="text-[11px] mt-1 flex items-center gap-1.5" style={{ color: "var(--text-3)" }}>
                <Clock size={11} />
                {ar ? "آخر تحديث:" : "Last updated:"} {formatDate(selectedFile.lastUpdatedAt)}
              </p>
            </div>
          </div>

          {/* Quick Stats Row */}
          <div className="grid grid-cols-4 divide-x rtl:divide-x-reverse" style={{ borderColor: "var(--border)" }}>
            {[
              { n: selectedFile.visits.length, label: ar ? "زيارات" : "Visits" },
              { n: selectedFile.diagnoses.length, label: ar ? "تشخيصات" : "Diagnoses" },
              { n: prescriptionsCount, label: ar ? "وصفات" : "Rx" },
              { n: selectedFile.documents.length, label: ar ? "مرفقات" : "Files" },
            ].map(({ n, label }) => (
              <div key={label} className="py-3 text-center" style={{ borderColor: "var(--border)" }}>
                <p className="text-base font-black text-sky-500 tabular-nums">{n}</p>
                <p className="text-[10px] font-semibold" style={{ color: "var(--text-3)" }}>
                  {label}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Clinical Summary & Allergies / Recurring Plan */}
        {(selectedFile.patientSummary.bloodType ||
          selectedFile.patientSummary.allergies ||
          selectedFile.patientSummary.medicalHistory ||
          selectedFile.patientSummary.isRecurring) && (
          <div
            className="rounded-2xl p-4 space-y-3"
            style={{
              background: "var(--bg-surface)",
              border: "1px solid var(--border)",
              boxShadow: "var(--shadow-sm)",
            }}
          >
            <div className="flex items-center gap-2">
              <HeartPulse size={15} className="text-rose-500" />
              <h3 className="text-xs font-extrabold" style={{ color: "var(--text-1)" }}>
                {ar ? "الملخص الصحي المسجّل لدى الطبيب" : "Clinical Summary on File"}
              </h3>
            </div>

            <div className="flex flex-wrap gap-2">
              {selectedFile.patientSummary.bloodType && (
                <span className="inline-flex items-center gap-1 rounded-xl bg-rose-500/12 px-3 py-1 text-xs font-bold text-rose-500">
                  {ar ? "فصيلة الدم:" : "Blood:"} {selectedFile.patientSummary.bloodType}
                </span>
              )}
              {selectedFile.patientSummary.allergies && (
                <span className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500/12 px-3 py-1 text-xs font-bold text-amber-500">
                  <AlertTriangle size={12} />
                  {ar ? "الحساسية:" : "Allergies:"} {selectedFile.patientSummary.allergies}
                </span>
              )}
            </div>

            {selectedFile.patientSummary.medicalHistory && (
              <p className="text-xs leading-relaxed rounded-xl p-3" style={{ background: "var(--bg-card-raised)", color: "var(--text-2)" }}>
                <strong style={{ color: "var(--text-1)" }}>
                  {ar ? "التاريخ المرضي: " : "Medical History: "}
                </strong>
                {selectedFile.patientSummary.medicalHistory}
              </p>
            )}

            {selectedFile.patientSummary.isRecurring && (
              <div className="rounded-xl p-3 border border-sky-500/20 bg-sky-500/8 space-y-1.5">
                <div className="flex items-center justify-between text-xs font-bold text-sky-500">
                  <span>
                    {ar ? "خطة العلاج المستمرة" : "Ongoing Treatment Plan"}
                    {selectedFile.patientSummary.treatmentType
                      ? ` — ${selectedFile.patientSummary.treatmentType}`
                      : ""}
                  </span>
                  {selectedFile.patientSummary.totalSessions ? (
                    <span dir="ltr">
                      {selectedFile.patientSummary.sessionsCompleted ?? 0} /{" "}
                      {selectedFile.patientSummary.totalSessions}
                    </span>
                  ) : null}
                </div>
                {selectedFile.patientSummary.nextVisitDate && (
                  <p className="text-[11px]" style={{ color: "var(--text-2)" }}>
                    {ar ? "المراجعة القادمة الموصى بها: " : "Next recommended visit: "}
                    <span className="font-bold">
                      {formatShortDate(selectedFile.patientSummary.nextVisitDate)}
                    </span>
                  </p>
                )}
              </div>
            )}
          </div>
        )}

        {/* Section 1: Diagnoses */}
        {selectedFile.diagnoses.length > 0 && (
          <div
            className="rounded-2xl p-4 space-y-3"
            style={{
              background: "var(--bg-surface)",
              border: "1px solid var(--border)",
              boxShadow: "var(--shadow-sm)",
            }}
          >
            <div className="flex items-center gap-2">
              <Activity size={15} className="text-sky-500" />
              <h3 className="text-xs font-extrabold" style={{ color: "var(--text-1)" }}>
                {ar ? "التشخيصات الطبية" : "Medical Diagnoses"}
              </h3>
            </div>
            <div className="space-y-2">
              {selectedFile.diagnoses.map((d) => (
                <div
                  key={d.id}
                  className="flex items-center justify-between gap-3 rounded-xl px-3.5 py-2.5"
                  style={{ background: "var(--bg-card-raised)", border: "1px solid var(--border)" }}
                >
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-bold" style={{ color: "var(--text-1)" }}>
                      {d.title}
                    </p>
                    <p className="text-[10px] mt-0.5" style={{ color: "var(--text-3)" }}>
                      {formatShortDate(d.createdAt)}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                      d.status === "resolved"
                        ? "bg-emerald-500/15 text-emerald-500"
                        : "bg-sky-500/15 text-sky-500"
                    }`}
                  >
                    {d.status === "resolved"
                      ? ar
                        ? "تم التعافي"
                        : "Resolved"
                      : ar
                        ? "قيد المتابعة"
                        : "Active"}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Section 2: Lab Results, Scans & PDF Reports */}
        {selectedFile.documents.length > 0 && (
          <div
            className="rounded-2xl p-4 space-y-3"
            style={{
              background: "var(--bg-surface)",
              border: "1px solid var(--border)",
              boxShadow: "var(--shadow-sm)",
            }}
          >
            <div className="flex items-center gap-2">
              <FlaskConical size={15} className="text-cyan-500" />
              <h3 className="text-xs font-extrabold" style={{ color: "var(--text-1)" }}>
                {ar ? "التحاليل والأشعة والتقارير المرفقة" : "Lab Results, Scans & PDF Reports"}
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {selectedFile.documents.map((doc) => {
                const isImage = doc.mimeType.startsWith("image/");
                const viewUrl = fileLinks[doc.id]?.view;
                const downloadUrl = fileLinks[doc.id]?.download;

                return (
                  <div
                    key={doc.id}
                    className="rounded-xl p-3 flex items-center gap-3"
                    style={{
                      background: "var(--bg-card-raised)",
                      border: "1px solid var(--border)",
                    }}
                  >
                    {isImage ? (
                      <button
                        type="button"
                        onClick={() => setPreviewDoc({ id: doc.id, title: doc.title })}
                        className="h-14 w-14 shrink-0 rounded-lg overflow-hidden border border-sky-500/20 bg-black/5"
                      >
                        {viewUrl ? (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img src={viewUrl} alt={doc.title} className="h-full w-full object-cover" />
                        ) : (
                          <span className="block h-full w-full bg-black/10" />
                        )}
                      </button>
                    ) : (
                      <div className="h-14 w-14 shrink-0 rounded-lg bg-rose-500/12 border border-rose-500/20 flex flex-col items-center justify-center text-rose-500">
                        <FileText size={20} />
                        <span className="text-[9px] font-black mt-0.5">PDF</span>
                      </div>
                    )}

                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold truncate" style={{ color: "var(--text-1)" }}>
                        {doc.title}
                      </p>
                      {doc.note && (
                        <p className="text-[11px] truncate mt-0.5" style={{ color: "var(--text-2)" }}>
                          {doc.note}
                        </p>
                      )}
                      <p className="text-[10px] mt-0.5" style={{ color: "var(--text-3)" }}>
                        {formatShortDate(doc.createdAt)}
                      </p>

                      <div className="flex items-center gap-3 mt-1.5">
                        {isImage ? (
                          <button
                            type="button"
                            onClick={() => setPreviewDoc({ id: doc.id, title: doc.title })}
                            className="inline-flex items-center gap-1 text-[11px] font-bold text-sky-500 hover:underline"
                          >
                            <ExternalLink size={11} />
                            {ar ? "معاينة" : "View"}
                          </button>
                        ) : (
                          <a
                            href={viewUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-disabled={!viewUrl}
                            onClick={(event) => {
                              if (!viewUrl) event.preventDefault();
                            }}
                            className="inline-flex items-center gap-1 text-[11px] font-bold text-sky-500 hover:underline"
                          >
                            <ExternalLink size={11} />
                            {ar ? "فتح التقرير" : "Open PDF"}
                          </a>
                        )}

                        <a
                          href={downloadUrl}
                          aria-disabled={!downloadUrl}
                          onClick={(event) => {
                            if (!downloadUrl) event.preventDefault();
                          }}
                          className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-500 hover:underline"
                        >
                          <Download size={11} />
                          {ar ? "تنزيل" : "Download"}
                        </a>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Section 3: Visits, Consultations & Prescriptions */}
        {selectedFile.visits.length > 0 && (
          <div
            className="rounded-2xl p-4 space-y-3"
            style={{
              background: "var(--bg-surface)",
              border: "1px solid var(--border)",
              boxShadow: "var(--shadow-sm)",
            }}
          >
            <div className="flex items-center gap-2">
              <Stethoscope size={15} className="text-sky-500" />
              <h3 className="text-xs font-extrabold" style={{ color: "var(--text-1)" }}>
                {ar ? "سجل الكشوفات والوصفات الطبية" : "Consultations & Prescriptions"}
              </h3>
            </div>

            <div className="space-y-3">
              {selectedFile.visits.map((visit) => (
                <div
                  key={visit.id}
                  className="rounded-2xl p-4 space-y-3"
                  style={{
                    background: "var(--bg-card-raised)",
                    border: "1px solid var(--border)",
                  }}
                >
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-2">
                      <Calendar size={13} className="text-sky-500" />
                      <span className="text-xs font-extrabold" style={{ color: "var(--text-1)" }}>
                        {formatShortDate(visit.completedAt ?? visit.date)}
                      </span>
                      <span className="rounded-full bg-sky-500/12 px-2.5 py-0.5 text-[10px] font-bold text-sky-500">
                        {visitTypeLabel(visit.type)}
                      </span>
                    </div>
                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-500">
                      <CheckCircle2 size={11} />
                      {ar ? "كشف مكتمل" : "Completed"}
                    </span>
                  </div>

                  <div className="flex flex-col gap-2">
                    {visit.diagnosis && (
                      <ClinicalBlock icon={Stethoscope} title={ar ? "التشخيص" : "Diagnosis"}>
                        <p className="text-sm font-semibold leading-relaxed whitespace-pre-line" style={{ color: "var(--text-1)" }}>{visit.diagnosis}</p>
                      </ClinicalBlock>
                    )}
                    {visit.prescription && (
                      <ClinicalBlock icon={Pill} title={ar ? "الوصفة الطبية" : "Prescription"}>
                        <p className="text-sm leading-relaxed whitespace-pre-line" style={{ color: "var(--text-1)" }}>{visit.prescription}</p>
                      </ClinicalBlock>
                    )}
                    {visit.notes && (
                      <ClinicalBlock icon={FileText} title={ar ? "توصيات الطبيب" : "Doctor's notes"}>
                        <p className="text-sm leading-relaxed whitespace-pre-line" style={{ color: "var(--text-2)" }}>{visit.notes}</p>
                      </ClinicalBlock>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Section 4: Doctor Clinical Notes */}
        {selectedFile.clinicalNotes.length > 0 && (
          <div
            className="rounded-2xl p-4 space-y-3"
            style={{
              background: "var(--bg-surface)",
              border: "1px solid var(--border)",
              boxShadow: "var(--shadow-sm)",
            }}
          >
            <div className="flex items-center gap-2">
              <FileText size={15} className="text-indigo-400" />
              <h3 className="text-xs font-extrabold" style={{ color: "var(--text-1)" }}>
                {ar ? "الملاحظات السريرية الإضافية" : "Clinical Notes"}
              </h3>
            </div>
            <div className="space-y-2">
              {selectedFile.clinicalNotes.map((note) => (
                <div
                  key={note.id}
                  className="rounded-xl p-3 space-y-1"
                  style={{ background: "var(--bg-card-raised)", border: "1px solid var(--border)" }}
                >
                  <p className="text-xs leading-relaxed whitespace-pre-wrap" style={{ color: "var(--text-1)" }}>
                    {note.body}
                  </p>
                  <p className="text-[10px]" style={{ color: "var(--text-3)" }}>
                    {formatDate(note.createdAt)}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Quick Link to Doctor Profile */}
        <Link
          href={`/${locale}/patient/doctor/${selectedFile.doctor.id}`}
          className="flex items-center justify-between rounded-2xl px-4 py-3.5 text-xs font-bold transition hover:opacity-90"
          style={{
            background: "var(--bg-surface)",
            border: "1px solid var(--border)",
            color: "var(--text-1)",
          }}
        >
          <span className="flex items-center gap-2">
            <Stethoscope size={15} className="text-sky-500" />
            {ar ? "زيارة صفحة العيادة أو حجز موعد مراجعة" : "View Clinic Page or Book Follow-up"}
          </span>
          <ChevronRight size={15} className={ar ? "rotate-180" : ""} />
        </Link>

        {/* Image Preview Lightbox */}
        {previewDoc && (
          <div
            className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
            onClick={() => setPreviewDoc(null)}
          >
            <div
              className="relative max-w-3xl max-h-[88vh] rounded-2xl overflow-hidden bg-[#0b1020] p-2 border border-white/15"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => setPreviewDoc(null)}
                className="absolute top-3 end-3 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-black/70 text-white hover:bg-black"
              >
                <X size={16} />
              </button>
              {fileLinks[previewDoc.id]?.view ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={fileLinks[previewDoc.id]?.view}
                  alt={previewDoc.title}
                  className="max-h-[80vh] w-auto object-contain rounded-xl mx-auto"
                />
              ) : null}
              <p className="text-center text-xs text-white/80 py-2 font-semibold">
                {previewDoc.title}
              </p>
            </div>
          </div>
        )}
      </div>
    );
  }

  /* ════════════════════════════════════════════════════════════
     LIST VIEW — ONE DEDICATED MEDICAL FILE CARD PER DOCTOR
  ════════════════════════════════════════════════════════════ */
  return (
    <div className="space-y-4">
      {/* Header Banner */}
      <div
        className="rounded-2xl p-4 flex items-center justify-between gap-3"
        style={{
          background:
            "linear-gradient(135deg, rgba(2, 132, 199, 0.12) 0%, rgba(6, 182, 212, 0.07) 100%)",
          border: "1px solid var(--border)",
        }}
      >
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-500/15 text-sky-500">
            <FolderHeart size={20} />
          </div>
          <div>
            <h2 className="text-sm font-black" style={{ color: "var(--text-1)" }}>
              {ar ? "ملفاتي الطبية حسب الطبيب" : "My Medical Files by Doctor"}
            </h2>
            <p className="text-xs mt-0.5 leading-relaxed" style={{ color: "var(--text-2)" }}>
              {ar
                ? "لكل طبيب تزوره ملف طبي مستقل يُرسل إليك تلقائياً بعد الكشف ويتحدّث فوراً عند أي تعديل."
                : "Each doctor you visit maintains a dedicated medical file here, automatically sent and updated live."}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={manualRefresh}
          disabled={isRefreshing}
          title={ar ? "تحديث الملفات" : "Refresh files"}
          className="shrink-0 flex h-9 w-9 items-center justify-center rounded-xl transition hover:opacity-80"
          style={{
            background: "var(--bg-surface)",
            border: "1px solid var(--border)",
            color: "var(--text-2)",
          }}
        >
          <RefreshCw size={14} className={isRefreshing ? "animate-spin text-sky-500" : "text-sky-500"} />
        </button>
      </div>

      {files.length === 0 ? (
        <div
          className="flex flex-col items-center justify-center gap-3 py-14 px-5 rounded-2xl text-center"
          style={{
            background: "var(--bg-surface)",
            border: "1px dashed var(--border)",
          }}
        >
          <FolderHeart size={34} className="text-sky-500/45" />
          <p className="text-sm font-bold" style={{ color: "var(--text-1)" }}>
            {ar ? "لا توجد ملفات طبية بعد" : "No medical files yet"}
          </p>
          <p className="text-xs max-w-xs leading-relaxed" style={{ color: "var(--text-3)" }}>
            {ar
              ? "بمجرد إتمام أول كشف لك عند أي طبيب على المنصة، سيصل ملفك الطبي الخاص به إلى هنا تلقائياً."
              : "As soon as a doctor completes your consultation, your dedicated medical file from their clinic will appear here automatically."}
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {files.map((file) => {
            const docName = ar ? file.doctor.nameAr : file.doctor.name;
            const specName = ar ? file.doctor.specialty.nameAr : file.doctor.specialty.name;
            const rxCount = file.visits.filter((v) => v.prescription?.trim()).length;
            const latestVisit = file.visits[0] ?? null;

            return (
              <button
                key={file.doctorId}
                type="button"
                onClick={() => setSelectedDoctorId(file.doctorId)}
                className="w-full text-start"
                style={{ ...listRowStyle, display: "block" }}
              >
                <div className="flex min-w-0 items-center gap-3">
                  <DoctorAvatar
                    logoUrl={file.doctor.logoUrl}
                    specialtyId={file.doctor.specialty.id}
                    size="sm"
                    className="h-10 w-10 shrink-0 rounded-xl"
                  />

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-extrabold text-sm sm:text-base truncate" style={{ color: "var(--text-1)" }}>
                        {docName}
                      </p>
                      <ChevronRight
                        size={16}
                        className={`shrink-0 text-sky-500 ${ar ? "rotate-180" : ""}`}
                      />
                    </div>
                    <p className="text-xs font-bold text-sky-500 mt-0.5">{specName}</p>

                    {latestVisit?.diagnosis && (
                      <p className="text-xs truncate mt-1.5" style={{ color: "var(--text-2)" }}>
                        <span style={{ color: "var(--text-3)" }}>
                          {ar ? "آخر تشخيص: " : "Latest diagnosis: "}
                        </span>
                        {latestVisit.diagnosis}
                      </p>
                    )}

                    {/* Badges */}
                    <div className="flex flex-wrap items-center gap-1.5 mt-3">
                      <span className="rounded-lg bg-sky-500/12 px-2 py-0.5 text-[10px] font-bold text-sky-500">
                        {file.visits.length} {ar ? "زيارات" : "visits"}
                      </span>
                      {rxCount > 0 && (
                        <span className="rounded-lg bg-emerald-500/12 px-2 py-0.5 text-[10px] font-bold text-emerald-500">
                          {rxCount} {ar ? "وصفات طبية" : "prescriptions"}
                        </span>
                      )}
                      {file.documents.length > 0 && (
                        <span className="rounded-lg bg-cyan-500/12 px-2 py-0.5 text-[10px] font-bold text-cyan-500">
                          {file.documents.length} {ar ? "تحاليل ومرفقات" : "attachments"}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div
                  className="mt-3 flex items-center justify-between text-[11px]"
                  style={{ color: "var(--text-3)" }}
                >
                  <span className="flex items-center gap-1.5">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                    {ar ? "آخر تحديث:" : "Updated:"} {formatDate(file.lastUpdatedAt)}
                  </span>
                  <span className="font-bold text-sky-500">
                    {ar ? "فتح الملف الطبي" : "Open File"}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
