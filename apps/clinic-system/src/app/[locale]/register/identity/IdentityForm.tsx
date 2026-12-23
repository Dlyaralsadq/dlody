"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { submitDoctorIdentity } from "@/app/actions/doctorLaunch";

const ACCEPT = "image/jpeg,image/png,image/webp,application/pdf";

function UploadButton({
  name,
  label,
  ar,
}: {
  name: string;
  label: string;
  ar: boolean;
}) {
  const [fileName, setFileName] = useState("");
  return (
    <label className="flex cursor-pointer flex-col gap-1 rounded-2xl border border-white/12 bg-white/[0.04] px-4 py-3 text-sm text-white hover:border-sky-400/40">
      <span className="font-bold">{label}</span>
      <span className="text-xs text-white/45">{fileName || (ar ? "اختر صورة" : "Choose an image")}</span>
      <input
        name={name}
        type="file"
        required
        accept={ACCEPT}
        className="sr-only"
        onChange={(e) => setFileName(e.target.files?.[0]?.name ?? "")}
      />
    </label>
  );
}

function WaitNotes({ ar }: { ar: boolean }) {
  return (
    <div className="space-y-2 text-sm leading-7 text-white/75">
      <p>{ar ? "يجب الانتظار إلى أن يتم التحقق من الهوية." : "Please wait until the identity check is finished."}</p>
      <p>{ar ? "بعد قبول الهوية الموحدة وهوية النقابة تظهر عيادتك للمرضى." : "Once the unified ID and syndicate card are accepted, your clinic appears to patients."}</p>
    </div>
  );
}

export default function IdentityForm({
  locale,
}: {
  locale: string;
}) {
  const ar = locale === "ar";
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    const form = e.currentTarget;
    e.preventDefault();
    setLoading(true);
    setError("");
    const result = await submitDoctorIdentity(new FormData(form));
    if (result.success) {
      setDone(true);
      setLoading(false);
      return;
    }
    const msgs: Record<string, string> = {
      missing_application: ar ? "ابدأ التسجيل من جديد. انتهت صلاحية هذه الصفحة." : "Start registration again. This page expired.",
      email_unverified: ar ? "أكّد بريدك أولاً ثم ارفع الهوية." : "Confirm your email first, then upload the ID.",
      national_id_front_required: ar ? "ارفع وجه الهوية الموحدة" : "Upload the front of the ID",
      national_id_back_required: ar ? "ارفع ظهر الهوية الموحدة" : "Upload the back of the ID",
      syndicate_front_required: ar ? "ارفع وجه هوية النقابة" : "Upload the front of the syndicate card",
      syndicate_back_required: ar ? "ارفع ظهر هوية النقابة" : "Upload the back of the syndicate card",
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
        <h2 className="mb-4 text-xl font-black text-white">{ar ? "تم استلام الوثائق" : "Documents received"}</h2>
        <WaitNotes ar={ar} />
        <button type="button" onClick={() => router.push(`/${locale}`)} className="mt-6 rounded-2xl bg-sky-500 px-6 py-3 text-sm font-bold text-white">
          {ar ? "العودة إلى طبيبي" : "Back to Tabibee"}
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <WaitNotes ar={ar} />
      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-500/20 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
          <AlertCircle size={15} className="shrink-0" />
          {error}
        </div>
      )}
      <fieldset className="space-y-3">
        <legend className="mb-2 text-sm font-bold text-white">{ar ? "الهوية الموحدة" : "Unified ID"}</legend>
        <UploadButton name="nationalIdFront" label={ar ? "رفع وجه الهوية" : "Upload the front of the ID"} ar={ar} />
        <UploadButton name="nationalIdBack" label={ar ? "رفع ظهر الهوية" : "Upload the back of the ID"} ar={ar} />
      </fieldset>
      <fieldset className="space-y-3">
        <legend className="mb-2 text-sm font-bold text-white">{ar ? "هوية النقابة" : "Syndicate card"}</legend>
        <UploadButton name="syndicateFront" label={ar ? "رفع وجه هوية النقابة" : "Upload the front of the syndicate card"} ar={ar} />
        <UploadButton name="syndicateBack" label={ar ? "رفع ظهر هوية النقابة" : "Upload the back of the syndicate card"} ar={ar} />
      </fieldset>
      <button type="submit" disabled={loading} className="mt-2 flex w-full items-center justify-center gap-2 rounded-2xl bg-sky-500 py-3.5 text-sm font-bold text-white disabled:opacity-50">
        {loading
          ? <><span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />{ar ? "جارٍ الإرسال..." : "Sending..."}</>
          : ar ? "إرسال الوثائق" : "Send documents"}
      </button>
    </form>
  );
}
