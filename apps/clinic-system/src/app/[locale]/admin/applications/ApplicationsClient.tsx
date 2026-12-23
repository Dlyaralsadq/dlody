"use client";

import { useState } from "react";
import { launchDoctorCohort, resendLaunchEmail, reviewDoctorApplication } from "@/app/actions/doctorLaunch";

export type ApplicationRow = {
  id: string;
  nameAr: string;
  email: string | null;
  phone: string | null;
  specialtyAr: string;
  clinicAddress: string | null;
  intakeStatus: string | null;
  launchNotifiedAt: string | null;
  createdAt: string;
};

const STATUS: Record<string, string> = {
  awaiting_identity: "بانتظار رفع الهوية",
  pending_review: "بانتظار المراجعة",
  approved: "مقبول وعلى الخريطة",
  rejected: "مرفوض",
  live: "على الخريطة",
};

export default function ApplicationsClient({
  rows,
  launched,
}: {
  rows: ApplicationRow[];
  launched: boolean;
}) {
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);

  async function run(id: string, task: () => Promise<{ success: boolean; error?: string; mailed?: boolean }>) {
    setBusy(id);
    setNotice("");
    const result = await task();
    setBusy("");
    if (result.error === "mail_failed") {
      setNotice("تم فتح العيادة، وتعذر إرسال البريد. أعد الإرسال بعد التأكد من إعداد البريد.");
      window.location.reload();
      return;
    }
    if (!result.success) {
      setNotice("تعذر تنفيذ الإجراء.");
      return;
    }
    if (result.mailed) setNotice("أُرسل البريد، وفُتح الحساب: 30 يوماً مجاناً ثم ينتهي الاشتراك ويُطلب التجديد والدفع.");
    window.location.reload();
  }

  async function launch() {
    setBusy("launch");
    setNotice("");
    const result = await launchDoctorCohort();
    setBusy("");
    if (!result.success) {
      setNotice("تعذر الإطلاق.");
      return;
    }
    setNotice(
      result.mailFailed
        ? `فُتحت ${result.opened} عيادة. وصل البريد إلى ${result.mailed}، وتعذر الإرسال إلى ${result.mailFailed}.`
        : `فُتحت ${result.opened} عيادة، ووصل البريد إلى ${result.mailed}.`
    );
    window.location.reload();
  }

  return (
    <div className="space-y-6" dir="rtl">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-white">طلبات الأطباء</h1>
          <p className="mt-1 text-sm text-white/50">
            {launched ? "بعد قبول الهوية تظهر عيادة الطبيب للمرضى." : "القبول لا يفتح العيادة بعد."}
          </p>
        </div>
        {!launched && (
          <button
            type="button"
            disabled={busy === "launch"}
            onClick={launch}
            className="rounded-2xl bg-sky-500 px-5 py-3 text-sm font-bold text-white disabled:opacity-50"
          >
            {busy === "launch" ? "جارٍ الإطلاق..." : "إطلاق المنصة وإرسال البريد"}
          </button>
        )}
      </div>

      {notice && <p className="rounded-xl border border-sky-400/30 bg-sky-500/10 px-4 py-3 text-sm text-sky-100">{notice}</p>}

      <div className="overflow-hidden rounded-2xl border border-white/10">
        <table className="w-full text-sm text-white/80">
          <thead className="bg-white/5 text-xs text-white/40">
            <tr>
              <th className="px-4 py-3 text-right font-medium">الطبيب</th>
              <th className="px-4 py-3 text-right font-medium">الحالة</th>
              <th className="px-4 py-3 text-right font-medium">الوثائق</th>
              <th className="px-4 py-3 text-right font-medium">قرار</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-white/40">لا طلبات بعد</td>
              </tr>
            )}
            {rows.map((row) => (
              <tr key={row.id} className="border-t border-white/8 align-top">
                <td className="px-4 py-4">
                  <p className="font-bold text-white">{row.nameAr}</p>
                  <p className="text-xs text-white/45">{row.specialtyAr}</p>
                  <p className="text-xs text-white/45" dir="ltr">{row.email}</p>
                  <p className="text-xs text-white/35">{row.clinicAddress}</p>
                </td>
                <td className="px-4 py-4">{STATUS[row.intakeStatus ?? ""] ?? row.intakeStatus}</td>
                <td className="px-4 py-4">
                  <button type="button" className="text-sky-300" onClick={() => setOpenId(openId === row.id ? null : row.id)}>
                    {openId === row.id ? "إخفاء" : "عرض الهوية وهوية النقابة"}
                  </button>
                  {openId === row.id && (
                    <div className="mt-3 grid gap-3 sm:grid-cols-2">
                      {[
                        ["national-id-front", "وجه الهوية"],
                        ["national-id-back", "ظهر الهوية"],
                        ["syndicate-front", "وجه هوية النقابة"],
                        ["syndicate-back", "ظهر هوية النقابة"],
                        ["license-front", "وجه الترخيص"],
                        ["license-back", "ظهر الترخيص"],
                      ].map(([kind, label]) => (
                        <a key={kind} className="block text-xs text-white/70" href={`/api/admin/credentials/${row.id}/${kind}`} target="_blank" rel="noreferrer">
                          <span className="mb-1 block underline">{label}</span>
                          <img alt={label} className="max-h-48 w-full rounded-xl border border-white/10 object-contain" src={`/api/admin/credentials/${row.id}/${kind}`} onError={(event) => { event.currentTarget.style.display = "none"; }} />
                        </a>
                      ))}
                    </div>
                  )}
                </td>
                <td className="px-4 py-4">
                  <div className="flex flex-col items-start gap-2">
                    {row.intakeStatus === "pending_review" || row.intakeStatus === "rejected" ? (
                      <button
                        type="button"
                        disabled={busy === row.id}
                        className="rounded-lg bg-emerald-500/15 px-3 py-1.5 text-emerald-300"
                        onClick={() => run(row.id, () => reviewDoctorApplication(row.id, "approved"))}
                      >
                        قبول
                      </button>
                    ) : null}
                    {row.intakeStatus === "pending_review" || row.intakeStatus === "approved" || row.intakeStatus === "awaiting_identity" ? (
                      <button
                        type="button"
                        disabled={busy === row.id}
                        className="rounded-lg bg-rose-500/15 px-3 py-1.5 text-rose-300"
                        onClick={() => run(row.id, () => reviewDoctorApplication(row.id, "rejected"))}
                      >
                        رفض
                      </button>
                    ) : null}
                    {row.intakeStatus === "live" && !row.launchNotifiedAt ? (
                      <button
                        type="button"
                        disabled={busy === row.id}
                        className="rounded-lg bg-sky-500/15 px-3 py-1.5 text-sky-200"
                        onClick={() => run(row.id, () => resendLaunchEmail(row.id))}
                      >
                        إعادة إرسال البريد
                      </button>
                    ) : null}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
