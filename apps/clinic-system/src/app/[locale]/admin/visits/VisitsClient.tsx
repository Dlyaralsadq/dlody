"use client";

import { useState } from "react";
import { Globe, Download, TrendingUp } from "lucide-react";

type Period = "today" | "week" | "month" | "total";

type DayRow = { day: string; visits: number; installs: number };
type StatsPayload = {
  visitsByDay: Record<string, number>;
  installsByDay: Record<string, number>;
  visitTotal: number;
  installTotal: number;
  today: string;
};

function pad(n: number) { return String(n).padStart(2, "0"); }

function shiftDay(day: string, delta: number) {
  const [y, m, d] = day.split("-").map(Number);
  const next = new Date(Date.UTC(y, m - 1, d + delta));
  return `${next.getUTCFullYear()}-${pad(next.getUTCMonth() + 1)}-${pad(next.getUTCDate())}`;
}

function fmtDay(day: string, ar: boolean) {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString(ar ? "ar-IQ-u-nu-latn" : "en-GB", {
    weekday: "short", day: "numeric", month: "short", timeZone: "UTC",
  });
}

function computePeriod(period: Period, payload: StatsPayload) {
  const { visitsByDay, installsByDay, today, visitTotal, installTotal } = payload;

  if (period === "total") {
    return { visits: visitTotal, installs: installTotal, rows: [] as DayRow[] };
  }

  const days = period === "today" ? 1 : period === "week" ? 7 : 30;
  let visits = 0;
  let installs = 0;
  const rows: DayRow[] = [];
  for (let i = 0; i < days; i++) {
    const day = shiftDay(today, -i);
    const v = Number(visitsByDay[day] ?? 0);
    const ins = Number(installsByDay[day] ?? 0);
    visits += v;
    installs += ins;
    if (days > 1) rows.push({ day, visits: v, installs: ins });
  }
  rows.sort((a, b) => (a.day < b.day ? 1 : -1));
  return { visits, installs, rows };
}

export default function VisitsClient({ payload, ar }: { payload: StatsPayload; ar: boolean }) {
  const [period, setPeriod] = useState<Period>("today");
  const { visits, installs, rows } = computePeriod(period, payload);

  const periods: { id: Period; label: string }[] = [
    { id: "today", label: ar ? "اليوم" : "Today" },
    { id: "week",  label: ar ? "الأسبوع" : "Week" },
    { id: "month", label: ar ? "الشهر" : "Month" },
    { id: "total", label: ar ? "الإجمالي" : "All time" },
  ];

  const card = "rounded-2xl border p-5 flex flex-col gap-2";
  const cs = { borderColor: "var(--border)", background: "var(--bg-surface)" };

  return (
    <div className="space-y-6" dir={ar ? "rtl" : "ltr"}>
      {/* header */}
      <div>
        <h1 className="text-xl font-bold">{ar ? "زيارات الموقع وتحميل التطبيق" : "Site visits & app installs"}</h1>
        <p className="mt-1 text-sm" style={{ color: "var(--text-2)" }}>
          {ar
            ? "كل جهاز يُحسب مرة واحدة في اليوم. التحميل يُحسب مرة واحدة لكل جهاز طول العمر."
            : "Each device counts once per day. Installs count once per device for life."}
        </p>
      </div>

      {/* period selector */}
      <div
        className="flex gap-2 p-1 rounded-2xl border w-fit"
        style={{ borderColor: "var(--border)", background: "var(--bg-surface)" }}
      >
        {periods.map(({ id, label }) => (
          <button
            key={id}
            onClick={() => setPeriod(id)}
            className="px-4 py-1.5 rounded-xl text-sm font-medium transition-all"
            style={
              period === id
                ? { background: "var(--primary)", color: "#fff" }
                : { color: "var(--text-2)" }
            }
          >
            {label}
          </button>
        ))}
      </div>

      {/* stat cards */}
      <div className="grid grid-cols-2 gap-3">
        {/* visits */}
        <div className={card} style={cs}>
          <div className="flex items-center gap-2" style={{ color: "var(--text-2)" }}>
            <Globe className="h-4 w-4" />
            <span className="text-xs font-medium">{ar ? "زيارات الموقع" : "Site visits"}</span>
          </div>
          <p className="text-4xl font-black" dir="ltr">{visits.toLocaleString("en-US")}</p>
          <p className="text-xs" style={{ color: "var(--text-2)" }}>
            {period === "today"  && (ar ? "أجهزة مختلفة اليوم" : "Unique devices today")}
            {period === "week"   && (ar ? "أجهزة خلال آخر ٧ أيام" : "Devices in last 7 days")}
            {period === "month"  && (ar ? "أجهزة خلال آخر ٣٠ يوماً" : "Devices in last 30 days")}
            {period === "total"  && (ar ? "إجمالي الأجهزة منذ البداية" : "Total devices since launch")}
          </p>
        </div>

        {/* installs */}
        <div className={card} style={cs}>
          <div className="flex items-center gap-2" style={{ color: "var(--text-2)" }}>
            <Download className="h-4 w-4" />
            <span className="text-xs font-medium">{ar ? "تحميلات التطبيق" : "App installs"}</span>
          </div>
          <p className="text-4xl font-black" dir="ltr">{installs.toLocaleString("en-US")}</p>
          <p className="text-xs" style={{ color: "var(--text-2)" }}>
            {period === "today"  && (ar ? "تحميلات اليوم" : "Installs today")}
            {period === "week"   && (ar ? "تحميلات آخر ٧ أيام" : "Installs in last 7 days")}
            {period === "month"  && (ar ? "تحميلات آخر ٣٠ يوماً" : "Installs in last 30 days")}
            {period === "total"  && (ar ? "إجمالي التحميلات" : "Total installs")}
          </p>
        </div>
      </div>

      {/* daily breakdown table (not shown for today or total) */}
      {rows.length > 0 && (
        <div className="rounded-2xl border overflow-hidden" style={cs}>
          <div className="flex items-center gap-2 px-4 py-3 border-b" style={{ borderColor: "var(--border)" }}>
            <TrendingUp className="h-4 w-4" style={{ color: "var(--text-2)" }} />
            <p className="text-sm font-bold">
              {period === "week"
                ? (ar ? "تفاصيل الأسبوع" : "Daily breakdown — week")
                : (ar ? "تفاصيل الشهر" : "Daily breakdown — month")}
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-xs" style={{ color: "var(--text-2)", background: "var(--bg-surface)" }}>
                  {(ar ? ["اليوم", "الزيارات", "التحميلات"] : ["Day", "Visits", "Installs"]).map((h) => (
                    <th key={h} className="px-4 py-2.5 text-start font-semibold">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.day} className="border-t" style={{ borderColor: "var(--border)" }}>
                    <td className="px-4 py-2.5 font-semibold">{fmtDay(row.day, ar)}</td>
                    <td className="px-4 py-2.5" dir="ltr">{row.visits.toLocaleString("en-US")}</td>
                    <td className="px-4 py-2.5" dir="ltr">{row.installs.toLocaleString("en-US")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
