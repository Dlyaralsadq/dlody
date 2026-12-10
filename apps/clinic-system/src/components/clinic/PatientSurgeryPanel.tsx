"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarPlus, CheckCheck, Scissors } from "lucide-react";
import TimeSlotSelect from "@/components/ui/TimeSlotSelect";
import { formatClinicTime } from "@/lib/timeFormat";
import {
  bookSurgery,
  bookSurgeryFollowUp,
  completeSurgery,
  listPatientSurgeries,
} from "@/app/actions/surgery";

type SurgeryRow = Awaited<ReturnType<typeof listPatientSurgeries>>[number];

function clinicDateLabel(date: Date | string, ar: boolean) {
  return new Date(date).toLocaleDateString(ar ? "ar-IQ" : "en-GB", {
    timeZone: "UTC",
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function PatientSurgeryPanel({
  doctorId,
  patientId,
  locale,
}: {
  doctorId: string;
  patientId: string;
  locale: string;
}) {
  const ar = locale === "ar";
  const router = useRouter();
  const [rows, setRows] = useState<SurgeryRow[]>([]);
  const [name, setName] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [duration, setDuration] = useState(60);
  const [prep, setPrep] = useState("");
  const [outcome, setOutcome] = useState<Record<string, string>>({});
  const [followDate, setFollowDate] = useState<Record<string, string>>({});
  const [followTime, setFollowTime] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function reload() {
    const data = await listPatientSurgeries(doctorId, patientId);
    setRows(data);
  }

  useEffect(() => {
    void reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doctorId, patientId]);

  function fail(code?: string) {
    if (code === "slot_taken") {
      setError(ar ? "هذا الوقت محجوز. اختر وقتاً آخر." : "That time is already booked.");
      return;
    }
    setError(ar ? "تعذر حفظ موعد العملية." : "Could not save the surgery appointment.");
  }

  async function submitBooking(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const result = await bookSurgery(doctorId, patientId, { name, date, time, duration, prep });
    setBusy(false);
    if (!result.success) {
      fail(result.error);
      return;
    }
    setName("");
    setTime("");
    setPrep("");
    await reload();
    router.refresh();
  }

  async function markDone(id: string) {
    setBusy(true);
    setError("");
    const result = await completeSurgery(doctorId, id, outcome[id]);
    setBusy(false);
    if (!result.success) {
      fail(result.error);
      return;
    }
    await reload();
    router.refresh();
  }

  async function bookFollow(id: string) {
    setBusy(true);
    setError("");
    const result = await bookSurgeryFollowUp(doctorId, id, {
      date: followDate[id] ?? "",
      time: followTime[id] ?? "",
    });
    setBusy(false);
    if (!result.success) {
      fail(result.error);
      return;
    }
    await reload();
    router.refresh();
  }

  const surgeries = rows.filter((row) => row.type === "surgery");

  return (
    <section className="space-y-3 rounded-2xl border border-amber-300/30 bg-amber-400/[0.06] p-4">
      <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-amber-200">
        <Scissors className="h-4 w-4" />
        {ar ? "العمليات" : "Surgeries"}
      </p>

      {error && (
        <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">{error}</p>
      )}

      <form onSubmit={submitBooking} className="grid gap-2 sm:grid-cols-2">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
          minLength={2}
          placeholder={ar ? "اسم العملية" : "Surgery name"}
          className="form-input text-sm sm:col-span-2"
        />
        <input
          type="date"
          value={date}
          onChange={(e) => { setDate(e.target.value); setTime(""); }}
          required
          className="form-input text-sm [color-scheme:dark]"
          dir="ltr"
        />
        <TimeSlotSelect
          doctorId={doctorId}
          date={date}
          locale={locale}
          value={time}
          onChange={setTime}
          required
          label={ar ? "الوقت" : "Time"}
          className="form-input text-sm"
        />
        <select
          value={duration}
          onChange={(e) => setDuration(Number(e.target.value))}
          className="form-input text-sm"
        >
          {[30, 60, 90, 120, 180].map((minutes) => (
            <option key={minutes} value={minutes}>
              {ar ? `${minutes} دقيقة` : `${minutes} min`}
            </option>
          ))}
        </select>
        <input
          value={prep}
          onChange={(e) => setPrep(e.target.value)}
          placeholder={ar ? "ملاحظة التحضير: صيام، مرافق..." : "Prep note"}
          className="form-input text-sm"
        />
        <button
          type="submit"
          disabled={busy}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-amber-500 px-3 py-2 text-sm font-semibold text-slate-950 disabled:opacity-60"
        >
          <CalendarPlus className="h-4 w-4" />
          {ar ? "حجز العملية في التقويم" : "Book on the calendar"}
        </button>
      </form>

      {surgeries.length === 0 ? (
        <p className="text-xs text-amber-100/60">{ar ? "لا توجد عمليات مسجّلة بعد." : "No surgeries yet."}</p>
      ) : (
        <div className="space-y-2">
          {surgeries.map((surgery) => {
            const done = surgery.status === "completed";
            const linked = rows.filter((row) => row.notes === `surgery:${surgery.id}`);
            return (
              <article key={surgery.id} className="space-y-2 rounded-xl border border-amber-300/25 bg-black/20 p-3">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-sm font-semibold text-white">{surgery.reason}</h3>
                  <span className="rounded-full bg-amber-400/15 px-2 py-0.5 text-[11px] font-semibold text-amber-200">
                    {done ? (ar ? "تمت العملية" : "Done") : (ar ? "محجوزة" : "Booked")}
                  </span>
                </div>
                <p className="text-xs text-amber-100/80">
                  {clinicDateLabel(surgery.date, ar)} · {formatClinicTime(surgery.date, ar)} · {surgery.duration} {ar ? "د" : "min"}
                </p>
                {surgery.notes && <p className="text-xs text-slate-300">{surgery.notes}</p>}
                {done && (
                  <p className="text-sm font-semibold text-amber-100">
                    {surgery.diagnosis || (ar ? `تمت عملية ${surgery.reason}` : `Completed: ${surgery.reason}`)}
                  </p>
                )}
                <div className="flex flex-wrap gap-1.5 text-[11px] font-semibold">
                  <span className="rounded-full bg-white/10 px-2 py-0.5 text-white">{ar ? "حُجزت" : "Booked"}</span>
                  <span className="rounded-full bg-white/10 px-2 py-0.5 text-white">{ar ? "يوم العملية" : "Surgery day"}</span>
                  <span className={`rounded-full px-2 py-0.5 ${done ? "bg-emerald-500/20 text-emerald-200" : "bg-white/5 text-slate-400"}`}>
                    {ar ? "تمت" : "Done"}
                  </span>
                  <span className={`rounded-full px-2 py-0.5 ${linked.length ? "bg-sky-500/20 text-sky-200" : "bg-white/5 text-slate-400"}`}>
                    {ar ? "متابعة" : "Follow-up"}
                  </span>
                </div>
                {linked.map((visit) => (
                  <p key={visit.id} className="text-xs text-sky-200">
                    {ar ? "متابعة" : "Follow-up"}: {clinicDateLabel(visit.date, ar)} · {formatClinicTime(visit.date, ar)}
                  </p>
                ))}
                {!done && (
                  <div className="flex flex-wrap gap-2">
                    <input
                      value={outcome[surgery.id] ?? ""}
                      onChange={(e) => setOutcome((prev) => ({ ...prev, [surgery.id]: e.target.value }))}
                      placeholder={ar ? "ملاحظة بعد العملية" : "Outcome note"}
                      className="form-input min-w-40 flex-1 text-xs"
                    />
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void markDone(surgery.id)}
                      className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-semibold text-white"
                    >
                      <CheckCheck className="h-3.5 w-3.5" />
                      {ar ? "تمت العملية" : "Mark done"}
                    </button>
                  </div>
                )}
                <div className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
                  <input
                    type="date"
                    value={followDate[surgery.id] ?? ""}
                    onChange={(e) => setFollowDate((prev) => ({ ...prev, [surgery.id]: e.target.value }))}
                    className="form-input text-xs [color-scheme:dark]"
                    dir="ltr"
                  />
                  <TimeSlotSelect
                    doctorId={doctorId}
                    date={followDate[surgery.id] ?? ""}
                    locale={locale}
                    value={followTime[surgery.id] ?? ""}
                    onChange={(value) => setFollowTime((prev) => ({ ...prev, [surgery.id]: value }))}
                    className="form-input text-xs"
                  />
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void bookFollow(surgery.id)}
                    className="rounded-xl border border-sky-400/40 px-3 py-2 text-xs font-semibold text-sky-200"
                  >
                    {ar ? "موعد المتابعة" : "Book follow-up"}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
