"use client";

import { useState } from "react";
import { BellPlus, CheckCircle2 } from "lucide-react";
import { joinDoctorWaitlist } from "@/app/actions/smartPatientSuite";

export default function WaitlistDropInButton({
  doctorId,
  locale,
  preferredDate,
}: {
  doctorId: string;
  locale: string;
  preferredDate?: string;
}) {
  const ar = locale === "ar";
  const [loading, setLoading] = useState(false);
  const [joined, setJoined] = useState(false);

  async function handleJoin() {
    setLoading(true);
    const res = await joinDoctorWaitlist({
      doctorId,
      preferredDate: preferredDate || undefined,
    });
    setLoading(false);
    if (res.success) {
      setJoined(true);
    }
  }

  if (joined) {
    return (
      <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/12 px-3.5 py-2.5 text-xs font-bold text-emerald-300 flex items-center justify-center gap-2">
        <CheckCircle2 className="h-4 w-4 shrink-0" />
        {ar
          ? "تم تفعيل رادار المقعد الشاغر! سننبّهك في حسابك فور إلغاء أي موعد قريب."
          : "Smart Waitlist active! You'll be alerted as soon as an earlier slot opens."}
      </div>
    );
  }

  return (
    <button
      type="button"
      disabled={loading}
      onClick={handleJoin}
      className="w-full flex items-center justify-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 hover:bg-amber-500/18 px-3.5 py-2.5 text-xs font-bold text-amber-300 transition disabled:opacity-50"
    >
      <BellPlus className="h-3.5 w-3.5" />
      {ar
        ? "المواعيد بعيدة أو ممتلئة؟ أبلغني فور توفر مقعد شاغر أقرب"
        : "Slots full? Notify me when an earlier slot opens"}
    </button>
  );
}
