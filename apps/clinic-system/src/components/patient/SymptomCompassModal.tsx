"use client";

import { useState } from "react";
import { Compass, AlertTriangle, ArrowRight, Stethoscope } from "lucide-react";
import Modal from "@/components/ui/Modal";
import {
  SYMPTOM_COMPASS_REGIONS,
  matchSpecialtiesFromList,
  type SymptomOption,
} from "@/lib/symptomCompass";

export default function SymptomCompassModal({
  locale,
  specialties,
  onSelectSpecialty,
}: {
  locale: string;
  specialties: Array<{ id: string; name: string; nameAr: string }>;
  onSelectSpecialty: (specialtyId: string, specialtyNameAr: string) => void;
}) {
  const ar = locale === "ar";
  const [open, setOpen] = useState(false);
  const [regionId, setRegionId] = useState<string | null>(null);
  const [selectedSymptom, setSelectedSymptom] = useState<SymptomOption | null>(null);

  const activeRegion = SYMPTOM_COMPASS_REGIONS.find((r) => r.id === regionId) ?? null;
  const matched = selectedSymptom
    ? matchSpecialtiesFromList(specialties, selectedSymptom)
    : { primary: null, secondary: null };
  const matchedSpecs = [matched.primary, matched.secondary].filter(
    (s): s is { id: string; name: string; nameAr: string } => Boolean(s)
  );

  function reset() {
    setRegionId(null);
    setSelectedSymptom(null);
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          reset();
          setOpen(true);
        }}
        className="shrink-0 inline-flex items-center gap-1.5 rounded-xl border border-teal-500/40 bg-teal-500/12 hover:bg-teal-500/20 px-3 py-2 text-xs font-bold text-teal-300 transition"
      >
        <Compass className="h-3.5 w-3.5 text-teal-400" />
        <span>{ar ? "بوصلة الأعراض: أي تخصص أختار؟" : "Symptom Compass"}</span>
      </button>

      <Modal
        isOpen={open}
        onClose={() => setOpen(false)}
        title={ar ? "بوصلة التخصص الذكية — توجيه طبي تمهيدي" : "Smart Symptom-to-Specialty Compass"}
        size="md"
      >
        <div className="space-y-4">
          {!activeRegion ? (
            <>
              <p className="text-xs text-slate-400">
                {ar
                  ? "هل تحتار أي اختصاصي تحجز عنده؟ اختر موضع الشكوى الرئيسية لنوجّهك للتخصص الأدق مباشرة:"
                  : "Not sure which specialist to book? Choose the main symptom area:"}
              </p>
              <div className="grid grid-cols-1 gap-2">
                {SYMPTOM_COMPASS_REGIONS.map((reg) => (
                  <button
                    key={reg.id}
                    type="button"
                    onClick={() => setRegionId(reg.id)}
                    className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/[0.03] hover:border-teal-500/45 hover:bg-teal-500/10 px-4 py-3.5 text-start transition"
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-xl">{reg.icon}</span>
                      <span className="text-sm font-bold text-white">
                        {ar ? reg.labelAr : reg.labelEn}
                      </span>
                    </div>
                    <ArrowRight className={`h-4 w-4 text-slate-400 ${ar ? "rotate-180" : ""}`} />
                  </button>
                ))}
              </div>
            </>
          ) : !selectedSymptom ? (
            <>
              <button
                type="button"
                onClick={() => setRegionId(null)}
                className="text-xs text-sky-400 hover:underline"
              >
                {ar ? "← تغيير موضع الشكوى" : "← Change body area"}
              </button>
              <p className="text-xs font-bold text-white">
                {ar ? "ما الوصف الأقرب لما تشعر به؟" : "Which best describes your symptom?"}
              </p>
              <div className="space-y-2">
                {activeRegion.symptoms.map((sym) => (
                  <button
                    key={sym.id}
                    type="button"
                    onClick={() => setSelectedSymptom(sym)}
                    className="w-full text-start rounded-2xl border border-white/10 bg-white/[0.03] hover:border-sky-500/45 hover:bg-sky-500/10 px-4 py-3 text-xs font-semibold text-slate-100 transition"
                  >
                    {ar ? sym.labelAr : sym.labelEn}
                  </button>
                ))}
              </div>
            </>
          ) : (
            <div className="space-y-4">
              <button
                type="button"
                onClick={() => setSelectedSymptom(null)}
                className="text-xs text-sky-400 hover:underline"
              >
                {ar ? "← الرجوع للأعراض" : "← Back to symptoms"}
              </button>

              {selectedSymptom.redFlag && (
                <div className="rounded-2xl border border-rose-500/40 bg-rose-500/12 p-3.5 flex items-start gap-2.5 text-xs text-rose-200">
                  <AlertTriangle className="h-4 w-4 text-rose-400 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <p className="font-black text-rose-300">
                      {ar ? selectedSymptom.redFlag.questionAr : selectedSymptom.redFlag.questionEn}
                    </p>
                    <p>{ar ? selectedSymptom.redFlag.warningAr : selectedSymptom.redFlag.warningEn}</p>
                  </div>
                </div>
              )}

              <div className="rounded-2xl border border-teal-500/35 bg-teal-500/10 p-4 space-y-3">
                <p className="text-xs font-bold text-teal-300">
                  {ar ? "التخصص الطبي الأنسب لحالتك:" : "Recommended Specialty:"}
                </p>
                <p className="text-xs text-slate-200 leading-relaxed">
                  {ar ? selectedSymptom.adviceAr : selectedSymptom.adviceEn}
                </p>

                {matchedSpecs.length > 0 ? (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {matchedSpecs.map((sp) => (
                      <button
                        key={sp.id}
                        type="button"
                        onClick={() => {
                          onSelectSpecialty(sp.id, sp.nameAr);
                          setOpen(false);
                        }}
                        className="inline-flex items-center gap-2 rounded-xl bg-teal-500 hover:bg-teal-400 px-4 py-2.5 text-xs font-black text-slate-950 transition"
                      >
                        <Stethoscope className="h-4 w-4" />
                        {ar ? `عرض أطباء ${sp.nameAr}` : `Find ${sp.name} Doctors`}
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-amber-300">
                    {ar
                      ? `ننصح بالبحث عن: ${selectedSymptom.primaryKeywords.join(" أو ")}`
                      : `Recommended: ${selectedSymptom.primaryKeywords.join(" / ")}`}
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      </Modal>
    </>
  );
}
