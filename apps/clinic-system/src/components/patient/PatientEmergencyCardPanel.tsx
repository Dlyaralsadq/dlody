"use client";

import { useEffect, useState } from "react";
import { ShieldAlert, Printer, RefreshCw, ExternalLink, Check } from "lucide-react";
import Button from "@/components/ui/Button";
import {
  rotateEmergencyToken,
  updateEmergencyMedicalInfo,
} from "@/app/actions/smartPatientSuite";

export default function PatientEmergencyCardPanel({
  locale,
  userId,
  initialData,
}: {
  locale: string;
  userId: string;
  initialData: {
    name: string;
    bloodType: string | null;
    allergies: string | null;
    chronicConditions: string | null;
    currentMedications: string | null;
    emergencyContact: string | null;
    emergencyPhone: string | null;
    emergencyToken: string;
  };
}) {
  const ar = locale === "ar";
  const [token, setToken] = useState(initialData.emergencyToken);
  const [bloodType, setBloodType] = useState(initialData.bloodType ?? "");
  const [allergies, setAllergies] = useState(initialData.allergies ?? "");
  const [chronicConditions, setChronicConditions] = useState(initialData.chronicConditions ?? "");
  const [currentMedications, setCurrentMedications] = useState(initialData.currentMedications ?? "");
  const [emergencyContact, setEmergencyContact] = useState(initialData.emergencyContact ?? "");
  const [emergencyPhone, setEmergencyPhone] = useState(initialData.emergencyPhone ?? "");

  const [origin, setOrigin] = useState("https://tabibee.iq");
  const [saving, setSaving] = useState(false);
  const [savedToast, setSavedToast] = useState(false);
  const [rotating, setRotating] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      setOrigin(window.location.origin);
    }
  }, []);

  const emergencyUrl = `${origin}/${locale}/emergency/${token}`;
  const qrSrc = `https://api.qrserver.com/v1/create-qr-code/?size=180x180&margin=8&data=${encodeURIComponent(
    emergencyUrl
  )}`;

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const res = await updateEmergencyMedicalInfo(userId, {
      bloodType: bloodType || undefined,
      allergies: allergies || undefined,
      chronicConditions: chronicConditions || undefined,
      currentMedications: currentMedications || undefined,
      emergencyContact: emergencyContact || undefined,
      emergencyPhone: emergencyPhone || undefined,
    });
    setSaving(false);
    if (res.success) {
      setSavedToast(true);
      setTimeout(() => setSavedToast(false), 2500);
    }
  }

  async function handleRotateToken() {
    setRotating(true);
    const res = await rotateEmergencyToken(userId);
    setRotating(false);
    if (res.success && res.token) {
      setToken(res.token);
    }
  }

  function handlePrintCard() {
    const win = window.open("", "_blank", "width=520,height=640");
    if (!win) return;
    win.document.write(`
      <html dir="${ar ? "rtl" : "ltr"}">
        <head>
          <title>بطاقة الطوارئ الطبية — ${initialData.name}</title>
          <style>
            body { font-family: Tahoma, Arial, sans-serif; padding: 24px; display: flex; justify-content: center; }
            .card { width: 360px; border: 2px solid #e11d48; border-radius: 18px; overflow: hidden; }
            .hdr { background: #e11d48; color: #fff; padding: 12px 16px; display: flex; justify-content: space-between; align-items: center; }
            .bd { padding: 16px; font-size: 12px; line-height: 1.6; color: #0f172a; }
            .qr { text-align: center; margin: 12px 0; }
          </style>
        </head>
        <body>
          <div class="card">
            <div class="hdr">
              <strong>بطاقة الطوارئ الطبية — طبيبي</strong>
              <span>${bloodType || ""}</span>
            </div>
            <div class="bd">
              <div><strong>الاسم:</strong> ${initialData.name}</div>
              <div><strong>الحساسية:</strong> ${allergies || "لا يوجد"}</div>
              <div><strong>الأمراض المزمنة:</strong> ${chronicConditions || "لا يوجد"}</div>
              <div><strong>هاتف الطوارئ:</strong> ${emergencyContact || ""} ${emergencyPhone || ""}</div>
              <div class="qr"><img src="${qrSrc}" width="135" height="135" /></div>
              <div style="text-align:center;font-size:10px;color:#64748b;">امسح رمز QR بكاميرا الهاتف لعرض الملف الإسعافي الكامل</div>
            </div>
          </div>
          <script>window.onload = () => { setTimeout(() => window.print(), 350); };</script>
        </body>
      </html>
    `);
    win.document.close();
  }

  return (
    <div className="space-y-4">
      <div className="rounded-3xl border-2 border-rose-500/40 bg-gradient-to-br from-rose-950/50 via-[#151a26] to-[#111520] p-5 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="h-10 w-10 rounded-2xl bg-rose-500/20 flex items-center justify-center text-rose-400">
              <ShieldAlert className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-black text-white">
                {ar ? "بطاقة الطوارئ الطبية الذكية (QR Med-ID)" : "QR Emergency Med-ID Card"}
              </h2>
              <p className="text-xs text-rose-200/75 mt-0.5">
                {ar
                  ? "يمسحها المسعف أو طبيب الطوارئ بكاميرا الهاتف دون الحاجة لكلمة مرور."
                  : "Scannable by paramedics without login in emergencies."}
              </p>
            </div>
          </div>
          {bloodType && (
            <span dir="ltr" className="inline-flex flex-row items-center rounded-2xl bg-rose-600 px-3 py-1 text-sm font-black text-white">
              <span>{bloodType.replace("+", "").replace("-", "")}</span>
              {bloodType.endsWith("+") ? <span>+</span> : bloodType.endsWith("-") ? <span>-</span> : null}
            </span>
          )}
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-4 bg-black/25 rounded-2xl p-4 border border-white/10">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={qrSrc}
            alt="Emergency QR"
            width={132}
            height={132}
            className="rounded-2xl bg-white p-1.5 shrink-0"
          />
          <div className="flex-1 space-y-2 text-center sm:text-start">
            <p className="text-base font-black text-white">{initialData.name}</p>
            <p className="text-xs text-slate-300">
              {ar ? "الحساسية: " : "Allergies: "}
              <strong className="text-rose-300">{allergies || (ar ? "غير محددة" : "None")}</strong>
            </p>
            {emergencyPhone && (
              <p className="text-xs text-emerald-300" dir="ltr">
                SOS: {emergencyContact} ({emergencyPhone})
              </p>
            )}
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-1">
              <button
                type="button"
                onClick={handlePrintCard}
                className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 hover:bg-white/15 px-3 py-1.5 text-xs font-bold text-white transition"
              >
                <Printer className="h-3.5 w-3.5" />
                {ar ? "طباعة للمحفظة" : "Print Card"}
              </button>
              <a
                href={`/${locale}/emergency/${token}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-400/35 bg-rose-500/15 px-3 py-1.5 text-xs font-bold text-rose-200 hover:bg-rose-500/25 transition"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                {ar ? "معاينة صفحة المسعف" : "Preview ER Page"}
              </a>
              <button
                type="button"
                disabled={rotating}
                onClick={handleRotateToken}
                className="inline-flex items-center gap-1 rounded-xl border border-white/10 px-2.5 py-1.5 text-[11px] text-slate-400 hover:text-white transition"
                title={ar ? "إلغاء الرمز القديم وتوليد رمز QR جديد" : "Reset QR link"}
              >
                <RefreshCw className={`h-3 w-3 ${rotating ? "animate-spin" : ""}`} />
                {ar ? "تغيير الرمز" : "Reset QR"}
              </button>
            </div>
          </div>
        </div>
      </div>

      <form
        onSubmit={handleSave}
        className="rounded-2xl p-4 space-y-3.5"
        style={{ border: "1px solid var(--border)", background: "var(--bg-surface)" }}
      >
        <p className="text-xs font-bold" style={{ color: "var(--text-1)" }}>
          {ar
            ? "تحديث البيانات الإسعافية والحساسية (تظهر أيضاً لأطبائك لمنع تعارض الأدوية)"
            : "Update Emergency & Allergy Info"}
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="form-label">{ar ? "فصيلة الدم" : "Blood Type"}</label>
            <select
              dir="ltr"
              value={bloodType}
              onChange={(e) => setBloodType(e.target.value)}
              className="form-input w-full text-end"
            >
              <option value="">—</option>
              {["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"].map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="form-label">{ar ? "اسم قريب للطوارئ" : "Emergency Contact"}</label>
            <input
              value={emergencyContact}
              onChange={(e) => setEmergencyContact(e.target.value)}
              placeholder={ar ? "مثال: الوالد / الزوج" : "Name"}
              className="form-input w-full"
            />
          </div>
          <div>
            <label className="form-label">{ar ? "هاتف الطوارئ" : "Emergency Phone"}</label>
            <input
              dir="ltr"
              value={emergencyPhone}
              onChange={(e) => setEmergencyPhone(e.target.value)}
              placeholder="07XXXXXXXXX"
              className="form-input w-full"
            />
          </div>
        </div>

        <div>
          <label className="form-label">{ar ? "الحساسية الدوائية أو الغذائية (مهم جداً للطبيب والمسعف)" : "Allergies"}</label>
          <input
            value={allergies}
            onChange={(e) => setAllergies(e.target.value)}
            placeholder={ar ? "مثال: حساسية بنسلين (Penicillin)، أسبرين..." : "e.g. Penicillin, Aspirin"}
            className="form-input w-full"
          />
        </div>

        <div>
          <label className="form-label">{ar ? "الأمراض المزمنة أو العمليات السابقة" : "Chronic Conditions"}</label>
          <textarea
            rows={2}
            value={chronicConditions}
            onChange={(e) => setChronicConditions(e.target.value)}
            placeholder={ar ? "مثال: سكري النوع الثاني، ارتفاع ضغط الدم، ربو..." : "e.g. Type 2 Diabetes, Hypertension"}
            className="form-input w-full resize-none"
          />
        </div>

        <div>
          <label className="form-label">{ar ? "الأدوية المستمرة حالياً" : "Current Medications"}</label>
          <textarea
            rows={2}
            value={currentMedications}
            onChange={(e) => setCurrentMedications(e.target.value)}
            placeholder={ar ? "مثال: كلوكوفاج 1000 مساءً، كونكور 5 صباحاً..." : "Current daily meds"}
            className="form-input w-full resize-none"
          />
        </div>

        <div className="flex items-center justify-end gap-2">
          {savedToast && (
            <span className="text-xs text-emerald-400 flex items-center gap-1">
              <Check className="h-3.5 w-3.5" />
              {ar ? "تم حفظ البطاقة وتفعيل درع الحساسية!" : "Saved!"}
            </span>
          )}
          <Button type="submit" loading={saving}>
            {ar ? "حفظ البطاقة الإسعافية" : "Save Emergency Card"}
          </Button>
        </div>
      </form>
    </div>
  );
}
