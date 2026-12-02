import { notFound } from "next/navigation";
import { ShieldAlert, Phone, Droplets, Pill, HeartPulse, AlertTriangle } from "lucide-react";
import { getPublicEmergencyByToken } from "@/app/actions/smartPatientSuite";
import { calcAge } from "@/lib/requirePatient";

export const dynamic = "force-dynamic";

export default async function PublicEmergencyMedIdPage({
  params,
}: {
  params: Promise<{ locale: string; token: string }>;
}) {
  const { locale, token } = await params;
  const ar = locale === "ar";
  const data = await getPublicEmergencyByToken(token);
  if (!data) notFound();
  const age = calcAge(data.dateOfBirth);

  return (
    <div
      dir={ar ? "rtl" : "ltr"}
      className="min-h-screen bg-[#0b0f17] text-slate-100 py-8 px-4 flex items-center justify-center"
    >
      <div className="w-full max-w-md rounded-3xl border-2 border-rose-500/45 bg-[#121824] shadow-2xl overflow-hidden">
        {/* Emergency Red Header */}
        <div className="bg-gradient-to-r from-rose-600 to-red-600 px-5 py-4 flex items-center justify-between text-white">
          <div className="flex items-center gap-2.5">
            <ShieldAlert className="h-7 w-7 shrink-0" />
            <div>
              <h1 className="text-base font-black leading-tight">
                {ar ? "بطاقة الطوارئ الطبية — طبيبي" : "Emergency Medical ID — Tabibee"}
              </h1>
              <p className="text-[11px] text-rose-100">
                {ar ? "معلومات منقذة للحياة مخصصة للمسعفين والطوارئ" : "Life-saving info for paramedics & ER"}
              </p>
            </div>
          </div>
          {data.bloodType && (
            <div className="rounded-2xl bg-white text-rose-700 px-3 py-1.5 text-center shadow">
              <p className="text-[9px] font-bold uppercase leading-none">{ar ? "فصيلة الدم" : "Blood"}</p>
              <p className="text-lg font-black leading-tight" dir="ltr">
                {data.bloodType}
              </p>
            </div>
          )}
        </div>

        <div className="p-5 space-y-4">
          {/* Patient Identity */}
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 flex items-center justify-between">
            <div>
              <p className="text-xs text-slate-400">{ar ? "اسم المريض" : "Patient Name"}</p>
              <p className="text-lg font-black text-white mt-0.5">{data.name}</p>
            </div>
            <div className="text-end text-xs text-slate-300 space-y-0.5">
              {age != null && (
                <p>
                  {ar ? "العمر:" : "Age:"} <strong>{age}</strong>
                </p>
              )}
              {data.gender && (
                <p>
                  {data.gender === "male"
                    ? ar
                      ? "ذكر"
                      : "Male"
                    : data.gender === "female"
                      ? ar
                        ? "أنثى"
                        : "Female"
                      : data.gender}
                </p>
              )}
            </div>
          </div>

          {/* Critical Allergies */}
          <div
            className={`rounded-2xl border p-4 ${
              data.allergies
                ? "border-rose-500/45 bg-rose-500/12"
                : "border-white/10 bg-white/[0.02]"
            }`}
          >
            <div className="flex items-center gap-2 text-xs font-black text-rose-400 mb-1.5">
              <AlertTriangle className="h-4 w-4" />
              {ar ? "الحساسية الدوائية والغذائية" : "Allergies"}
            </div>
            <p className="text-sm font-bold text-white leading-relaxed">
              {data.allergies || (ar ? "لا توجد حساسية مسجّلة" : "No known allergies recorded")}
            </p>
          </div>

          {/* Chronic Conditions */}
          <div className="rounded-2xl border border-amber-500/30 bg-amber-500/[0.07] p-4">
            <div className="flex items-center gap-2 text-xs font-black text-amber-300 mb-1.5">
              <HeartPulse className="h-4 w-4" />
              {ar ? "الأمراض المزمنة والتشخيصات المهمة" : "Chronic Conditions"}
            </div>
            <p className="text-sm text-slate-100 leading-relaxed whitespace-pre-line">
              {data.chronicConditions || (ar ? "لا توجد أمراض مزمنة مسجّلة" : "None recorded")}
            </p>
          </div>

          {/* Current Medications */}
          <div className="rounded-2xl border border-sky-500/30 bg-sky-500/[0.07] p-4">
            <div className="flex items-center gap-2 text-xs font-black text-sky-300 mb-1.5">
              <Pill className="h-4 w-4" />
              {ar ? "الأدوية الحالية المستمرة" : "Current Medications"}
            </div>
            <p className="text-xs text-slate-200 leading-relaxed whitespace-pre-line">
              {data.currentMedications || (ar ? "لا توجد أدوية مسجّلة حالياً" : "None recorded")}
            </p>
          </div>

          {/* Blood Type (if not in header) */}
          {!data.bloodType && (
            <div className="rounded-2xl border border-white/10 bg-white/[0.02] px-4 py-3 flex items-center gap-2 text-xs text-slate-400">
              <Droplets className="h-4 w-4 text-rose-400" />
              {ar ? "فصيلة الدم: غير محددة" : "Blood Type: Unspecified"}
            </div>
          )}

          {/* Emergency Contact Call CTA */}
          {data.emergencyPhone && (
            <a
              href={`tel:${data.emergencyPhone}`}
              className="flex items-center justify-between rounded-2xl bg-emerald-600 hover:bg-emerald-500 px-5 py-4 text-white shadow-lg transition"
            >
              <div>
                <p className="text-[11px] text-emerald-100 font-semibold">
                  {ar ? "اتصال فوري بجهة الطوارئ" : "Call Emergency Contact"}
                </p>
                <p className="text-base font-black">
                  {data.emergencyContact || (ar ? "قريب المريض" : "Emergency Contact")}
                </p>
                <p className="text-xs font-mono opacity-90" dir="ltr">
                  {data.emergencyPhone}
                </p>
              </div>
              <div className="h-11 w-11 rounded-full bg-white/20 flex items-center justify-center">
                <Phone className="h-5 w-5" />
              </div>
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
