"use client";

import { useState, useMemo } from "react";
import { Globe, Download, ChevronDown } from "lucide-react";

type Period = "today" | "week" | "month" | "all";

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

function fmtDay(day: string, ar: boolean, short = false) {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString(ar ? "ar-IQ-u-nu-latn" : "en-GB", {
    weekday: short ? "short" : "long",
    day: "numeric",
    month: short ? "numeric" : "short",
    timeZone: "UTC",
  });
}

function daysRange(today: string, count: number) {
  return Array.from({ length: count }, (_, i) => shiftDay(today, -i));
}

// --- Tiny SVG bar chart ---
function BarChart({
  days,
  visitsByDay,
  installsByDay,
  ar,
}: {
  days: string[];
  visitsByDay: Record<string, number>;
  installsByDay: Record<string, number>;
  ar: boolean;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const reversed = [...days].reverse();
  const maxV = Math.max(1, ...reversed.map((d) => (visitsByDay[d] ?? 0) + (installsByDay[d] ?? 0)));
  const W = 540;
  const H = 160;
  const PAD = 24;
  const barW = Math.max(4, Math.floor((W - PAD * 2) / reversed.length) - 3);
  const gap = (W - PAD * 2 - barW * reversed.length) / Math.max(1, reversed.length - 1);

  return (
    <div style={{ overflowX: "auto" }}>
      <svg
        viewBox={`0 0 ${W} ${H + 24}`}
        style={{ width: "100%", minWidth: 280, maxWidth: W, display: "block" }}
      >
        {reversed.map((day, i) => {
          const v = visitsByDay[day] ?? 0;
          const ins = installsByDay[day] ?? 0;
          const total = v + ins;
          const hTotal = total > 0 ? Math.round((total / maxV) * H) : 0;
          const hVisit = total > 0 ? Math.round((v / maxV) * H) : 0;
          const hInst = hTotal - hVisit;
          const x = PAD + i * (barW + gap);
          const isHover = hover === i;
          return (
            <g key={day} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
              {/* install part (bottom, green) */}
              {hInst > 0 && (
                <rect
                  x={x} y={H - hTotal + (hTotal - hInst)}
                  width={barW} height={hInst}
                  rx={2}
                  fill="#10b981"
                  opacity={isHover ? 1 : 0.75}
                />
              )}
              {/* visit part (top, blue) */}
              {hVisit > 0 && (
                <rect
                  x={x} y={H - hTotal}
                  width={barW} height={hVisit}
                  rx={2}
                  fill="#0ea5e9"
                  opacity={isHover ? 1 : 0.75}
                />
              )}
              {hTotal === 0 && (
                <rect x={x} y={H - 2} width={barW} height={2} rx={1} fill="var(--border)" />
              )}
              {/* tooltip on hover */}
              {isHover && total > 0 && (
                <>
                  <rect
                    x={Math.min(x - 4, W - 90)}
                    y={H - hTotal - 36}
                    width={88}
                    height={30}
                    rx={6}
                    fill="var(--bg-surface)"
                    stroke="var(--border)"
                  />
                  <text
                    x={Math.min(x + barW / 2, W - 50)}
                    y={H - hTotal - 23}
                    textAnchor="middle"
                    fontSize={9}
                    fill="var(--text-2)"
                  >
                    {ar ? `زيارات ${v}` : `Visits ${v}`}
                  </text>
                  <text
                    x={Math.min(x + barW / 2, W - 50)}
                    y={H - hTotal - 12}
                    textAnchor="middle"
                    fontSize={9}
                    fill="#10b981"
                  >
                    {ar ? `تحميل ${ins}` : `Installs ${ins}`}
                  </text>
                </>
              )}
              {/* x-axis label — only show every Nth bar when crowded */}
              {(reversed.length <= 7 || i % Math.ceil(reversed.length / 7) === 0) && (
                <text
                  x={x + barW / 2}
                  y={H + 14}
                  textAnchor="middle"
                  fontSize={8.5}
                  fill="var(--text-2)"
                >
                  {fmtDay(day, ar, true).split(" ").slice(0, 2).join(" ")}
                </text>
              )}
            </g>
          );
        })}
      </svg>
      {/* legend */}
      <div className="flex gap-4 mt-1 text-xs" style={{ color: "var(--text-2)" }}>
        <span className="flex items-center gap-1">
          <span style={{ width: 10, height: 10, background: "#0ea5e9", display: "inline-block", borderRadius: 2 }} />
          {ar ? "زيارات" : "Visits"}
        </span>
        <span className="flex items-center gap-1">
          <span style={{ width: 10, height: 10, background: "#10b981", display: "inline-block", borderRadius: 2 }} />
          {ar ? "تحميلات" : "Installs"}
        </span>
      </div>
    </div>
  );
}

export default function VisitsClient({ payload, ar }: { payload: StatsPayload; ar: boolean }) {
  const [period, setPeriod] = useState<Period>("week");
  const [selectedDay, setSelectedDay] = useState<string>(payload.today);

  const { visitsByDay, installsByDay, today, visitTotal, installTotal } = payload;

  // past 60 days for the dropdown
  const allDays = useMemo(() => daysRange(today, 60), [today]);

  // period totals
  const periodDays = period === "today" ? 1 : period === "week" ? 7 : period === "month" ? 30 : null;
  const days = periodDays ? daysRange(today, periodDays) : allDays;

  const periodVisits = periodDays === null
    ? visitTotal
    : days.reduce((s, d) => s + (visitsByDay[d] ?? 0), 0);
  const periodInstalls = periodDays === null
    ? installTotal
    : days.reduce((s, d) => s + (installsByDay[d] ?? 0), 0);

  // selected single day
  const dayVisits = visitsByDay[selectedDay] ?? 0;
  const dayInstalls = installsByDay[selectedDay] ?? 0;

  const periods: { id: Period; label: string }[] = [
    { id: "today", label: ar ? "اليوم" : "Today" },
    { id: "week",  label: ar ? "الأسبوع" : "Week" },
    { id: "month", label: ar ? "الشهر" : "Month" },
    { id: "all",   label: ar ? "الكل" : "All" },
  ];

  const card = "rounded-2xl border p-5";
  const cs = { borderColor: "var(--border)", background: "var(--bg-surface)" };

  return (
    <div className="space-y-6" dir={ar ? "rtl" : "ltr"}>
      {/* header */}
      <div>
        <h1 className="text-xl font-bold">{ar ? "إحصائيات الزيارات" : "Traffic statistics"}</h1>
        <p className="mt-1 text-sm" style={{ color: "var(--text-2)" }}>
          {ar ? "كل جهاز يُحسب مرة واحدة في اليوم. التحميل مرة واحدة لكل جهاز طول العمر." : "Each device counted once per day. Install counted once per device for life."}
        </p>
      </div>

      {/* period filter */}
      <div className="flex gap-2 p-1 rounded-2xl border w-fit" style={cs}>
        {periods.map(({ id, label }) => (
          <button
            key={id}
            onClick={() => setPeriod(id)}
            className="px-4 py-1.5 rounded-xl text-sm font-medium transition-all"
            style={period === id ? { background: "var(--primary)", color: "#fff" } : { color: "var(--text-2)" }}
          >
            {label}
          </button>
        ))}
      </div>

      {/* period summary cards */}
      <div className="grid grid-cols-2 gap-3">
        <div className={card} style={cs}>
          <div className="flex items-center gap-2 mb-2" style={{ color: "var(--text-2)" }}>
            <Globe className="h-4 w-4" />
            <span className="text-xs font-medium">{ar ? "زيارات" : "Visits"}</span>
          </div>
          <p className="text-4xl font-black" dir="ltr">{periodVisits.toLocaleString("en-US")}</p>
        </div>
        <div className={card} style={cs}>
          <div className="flex items-center gap-2 mb-2" style={{ color: "var(--text-2)" }}>
            <Download className="h-4 w-4" />
            <span className="text-xs font-medium">{ar ? "تحميلات" : "Installs"}</span>
          </div>
          <p className="text-4xl font-black" dir="ltr">{periodInstalls.toLocaleString("en-US")}</p>
        </div>
      </div>

      {/* bar chart (shown for week / month / all) */}
      {period !== "today" && (
        <div className={card} style={cs}>
          <p className="text-sm font-bold mb-4">{ar ? "رسم بياني" : "Chart"}</p>
          <BarChart days={days.slice(0, period === "all" ? 60 : periodDays!)} visitsByDay={visitsByDay} installsByDay={installsByDay} ar={ar} />
        </div>
      )}

      {/* single-day picker */}
      <div className={card} style={cs}>
        <p className="text-sm font-bold mb-3">{ar ? "اختر يوماً محدداً" : "Pick a specific day"}</p>

        <div className="relative w-full max-w-xs">
          <select
            value={selectedDay}
            onChange={(e) => setSelectedDay(e.target.value)}
            className="w-full appearance-none rounded-xl border px-4 py-2.5 text-sm font-medium pr-10"
            style={{ borderColor: "var(--border)", background: "var(--bg-surface)", color: "var(--text-1)" }}
          >
            {allDays.map((d) => (
              <option key={d} value={d}>
                {fmtDay(d, ar)} {d === today ? (ar ? "— اليوم" : "— today") : ""}
              </option>
            ))}
          </select>
          <ChevronDown
            className="absolute top-1/2 -translate-y-1/2 h-4 w-4 pointer-events-none"
            style={{ [ar ? "left" : "right"]: "12px", color: "var(--text-2)" }}
          />
        </div>

        <div className="grid grid-cols-2 gap-3 mt-4">
          <div className="rounded-xl border p-4" style={cs}>
            <p className="text-xs mb-1" style={{ color: "var(--text-2)" }}>{ar ? "زيارات" : "Visits"}</p>
            <p className="text-3xl font-black" dir="ltr">{dayVisits.toLocaleString("en-US")}</p>
          </div>
          <div className="rounded-xl border p-4" style={cs}>
            <p className="text-xs mb-1" style={{ color: "var(--text-2)" }}>{ar ? "تحميلات" : "Installs"}</p>
            <p className="text-3xl font-black" dir="ltr">{dayInstalls.toLocaleString("en-US")}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
