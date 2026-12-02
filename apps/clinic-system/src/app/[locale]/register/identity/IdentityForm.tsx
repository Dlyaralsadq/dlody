"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { submitDoctorIdentity } from "@/app/actions/doctorLaunch";

export default function IdentityForm({
  locale,
  doctorName,
}: {
  locale: string;
  doctorName: string;
}) {
  const ar = locale === "ar";
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState<{ email: string; launched: boolean } | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    const form = e.currentTarget;
    e.preventDefault();
    setLoading(true);
    setError("");
    const result = await submitDoctorIdentity(new FormData(form));
    if (result.success) {
      setDone({ email: result.email ?? "", launched: !!result.launched });
      setLoading(false);
      return;
    }
    const msgs: Record<string, string> = {
      missing_application: ar ? "ابدأ التسجيل من جديد. انتهت صلاحية هذه الصفحة." : "Start registration again. This page expired.",
      national_id_required: ar ? "أرفق صورة الهوية الشخصية" : "Attach the national ID",
      license_required: ar ? "أرفق صورة الترخيص أو هوية النقابة" : "Attach the medical license",
      file_type: ar ? "الملف يجب أن يكون صورة أو PDF" : "Use an image or PDF",
      file_size: ar ? "حجم الملف أكبر من 8 ميغابايت" : "File is larger than 8 MB",
      file_failed: ar ? "تعذر حفظ الوثائق. حاول مرة أخرى" : "Could not store the documents. Try again",
    };
    setError(msgs[result.error ?? ""] ?? (ar ? "حدث خطأ، حاول مجدداً" : "An error occurred"));
    setLoading(false);
  }

  if (done) {
    return (
      <div className="flex flex-col items-center text-center py-6">
        <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-full border border-emerald-500/30 bg-emerald-500/15">
          <CheckCircle2 size={40} className="text-emerald-400" />
        </div>
        <h2 className="mb-2 text-xl font-black text-white">{ar ? "تم استلام طلبك" : "Application received"}</h2>
        <p className="mb-6 max-w-sm text-sm leading-7 text-white/70">
          {done.launched
            ? (ar
              ? `لا يُفتح شيء الآن. بعد مراجعة الهوية نرسل إلى ${done.email} تفعيل 90 يوماً مجاناً من الخطة الأساسية والظهور على الخريطة.`
              : `Nothing is open yet. After review we email ${done.email} to start 90 free days on the basic plan and the map.`)
            : (ar
              ? `لا يُفتح شيء الآن. سنعلمك فور الإطلاق على ${done.email}، ولك 90 يوماً مجاناً من الخطة الأساسية والظهور على الخريطة.`
              : `Nothing is open yet. We will email ${done.email} at launch, with 90 free days on the basic plan and a place on the map.`)}
        </p>
        <button type="button" onClick={() => router.push(`/${locale}`)} className="rounded-2xl bg-sky-500 px-6 py-3 text-sm font-bold text-white">
          {ar ? "العودة إلى طبيبي" : "Back to Tabibee"}
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <p className="text-sm leading-7 text-white/70">
        {ar
          ? `د. ${doctorName}، ارفع الهوية الشخصية وهوية النقابة أو إجازة المزاولة. يراهما مدير النظام فقط، ولا يظهران للمرضى.`
          : `Dr. ${doctorName}, upload your national ID and medical license. Only the system admin can see them.`}
      </p>
      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-500/20 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
          <AlertCircle size={15} className="shrink-0" />
          {error}
        </div>
      )}
      <div>
        <label className="form-label">{ar ? "الهوية الشخصية *" : "National ID *"}</label>
        <input name="nationalId" type="file" required accept="image/jpeg,image/png,image/webp,application/pdf" className="block w-full text-xs text-white/70 file:me-3 file:rounded-lg file:border-0 file:bg-white/10 file:px-3 file:py-2 file:text-white" />
      </div>
      <div>
        <label className="form-label">{ar ? "هوية النقابة أو إجازة المزاولة *" : "Medical license *"}</label>
        <input name="license" type="file" required accept="image/jpeg,image/png,image/webp,application/pdf" className="block w-full text-xs text-white/70 file:me-3 file:rounded-lg file:border-0 file:bg-white/10 file:px-3 file:py-2 file:text-white" />
      </div>
      <button type="submit" disabled={loading} className="mt-2 flex w-full items-center justify-center gap-2 rounded-2xl bg-sky-500 py-3.5 text-sm font-bold text-white disabled:opacity-50">
        {loading
          ? <><span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />{ar ? "جارٍ الإرسال..." : "Sending..."}</>
          : ar ? "إرسال الوثائق" : "Send documents"}
      </button>
    </form>
  );
}
