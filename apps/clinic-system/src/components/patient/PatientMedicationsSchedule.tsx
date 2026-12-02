"use client";

import { useEffect, useMemo, useState } from "react";
import { Pill, Sun, Sunset, Moon, Clock, CheckCircle2 } from "lucide-react";
import { extractStructuredMedications, type ParsedDoseItem } from "@/lib/clinicalIntelligence";
import type { DoctorMedicalFileDTO } from "@/lib/patientMedicalFiles";

export default function PatientMedicationsSchedule({
  medicalFiles,
  locale,
}: {
  medicalFiles: DoctorMedicalFileDTO[];
  locale: string;
}) {
  const ar = locale === "ar";
  const todayKey = new Date().toISOString().slice(0, 10);
  const storageKey = `tabibee_doses_${todayKey}`;
  const [takenMap, setTakenMap] = useState<Record<string, boolean>>({});

  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) setTakenMap(JSON.parse(saved));
    } catch {
      // ignore
    }
  }, [storageKey]);

  const scheduleItems = useMemo(() => {
    return extractStructuredMedications(medicalFiles).slice(0, 12);
  }, [medicalFiles]);

  function toggleDose(id: string) {
    setTakenMap((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      try {
        localStorage.setItem(storageKey, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }

  if (scheduleItems.length === 0) return null;

  const timingIcon = (t: ParsedDoseItem["timingSlot"]) => {
    if (t === "morning") return <Sun className="h-3.5 w-3.5 text-amber-400" />;
    if (t === "noon") return <Sunset className="h-3.5 w-3.5 text-orange-400" />;
    if (t === "evening") return <Moon className="h-3.5 w-3.5 text-sky-400" />;
    return <Clock className="h-3.5 w-3.5 text-teal-400" />;
  };

  const doneCount = scheduleItems.filter((i) => takenMap[i.id]).length;

  return (
    <div
      className="rounded-2xl overflow-hidden"
      style={{ border: "1px solid var(--border)", background: "var(--bg-card-raised)" }}
    >
      <div
        className="px-4 py-3.5 flex items-center justify-between gap-2"
        style={{ borderBottom: "1px solid var(--border)" }}
      >
        <div className="flex items-center gap-2.5">
          <div className="h-8 w-8 rounded-xl bg-teal-500/15 flex items-center justify-center text-teal-400">
            <Pill className="h-4 w-4" />
          </div>
          <div>
            <p className="text-sm font-bold" style={{ color: "var(--text-1)" }}>
              {ar ? "جدول ومنبّه أدويتي اليومي" : "My Daily Medication Schedule"}
            </p>
            <p className="text-[11px]" style={{ color: "var(--text-3)" }}>
              {ar
                ? "مستخرج تلقائياً من وصفات أطبائك — اضغط على الجرعة عند تناولها اليوم"
                : "Auto-built from your prescriptions — tap to mark today's doses"}
            </p>
          </div>
        </div>
        <span className="rounded-full bg-teal-500/15 px-2.5 py-1 text-xs font-bold text-teal-400 shrink-0">
          {doneCount}/{scheduleItems.length}
        </span>
      </div>

      <div className="divide-y divide-white/5">
        {scheduleItems.map((item) => {
          const checked = !!takenMap[item.id];
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => toggleDose(item.id)}
              className="w-full text-start px-4 py-3 flex items-center justify-between gap-3 hover:bg-white/[0.03] transition"
            >
              <div className="flex items-start gap-3 min-w-0">
                <span
                  className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition ${
                    checked
                      ? "bg-emerald-500 border-emerald-400 text-white"
                      : "border-slate-500/50"
                  }`}
                >
                  {checked && <CheckCircle2 className="h-3.5 w-3.5" />}
                </span>
                <div className="min-w-0">
                  <p
                    className={`text-xs font-bold truncate ${
                      checked ? "line-through opacity-50" : ""
                    }`}
                    style={{ color: "var(--text-1)" }}
                  >
                    {item.drugLine}
                  </p>
                  <p className="text-[11px] mt-0.5" style={{ color: "var(--text-3)" }}>
                    {ar ? item.doctorNameAr : item.doctorNameEn}
                  </p>
                </div>
              </div>
              <span className="shrink-0 inline-flex items-center gap-1 rounded-lg bg-white/5 border border-white/8 px-2 py-1 text-[10px] font-semibold text-slate-300">
                {timingIcon(item.timingSlot)}
                {ar ? item.timingLabelAr : item.timingLabelEn}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
