import { redirect } from "next/navigation";
import { requireAuth } from "@/lib/auth";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { getAdminInbox, getUnreadCount } from "@/app/actions/messages";
import { getSiteTrafficStats } from "@/lib/siteTraffic";

function fmtDay(day: string, ar: boolean) {
  const [year, month, date] = day.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, date)).toLocaleDateString(ar ? "ar-IQ-u-nu-latn" : "en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
}

export default async function AdminVisitsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const ar = locale === "ar";
  const session = await requireAuth(locale);
  if (session.role !== "admin") redirect(`/${locale}/doctor`);

  const [stats, messages, unreadCount] = await Promise.all([
    getSiteTrafficStats(),
    getAdminInbox(session.userId),
    getUnreadCount(session.userId),
  ]);

  const card = "rounded-2xl border p-4";
  const cardStyle = { borderColor: "var(--border)", background: "var(--bg-surface)" };
  const visitCards: Array<[string, number, string]> = [
    [ar ? "اليوم" : "Today", stats.visits.today, ar ? "أجهزة فتحت الموقع أو التطبيق اليوم" : "Devices that opened the site or app today"],
    [ar ? "البارحة" : "Yesterday", stats.visits.yesterday, ar ? "أجهزة أمس" : "Devices yesterday"],
    [ar ? "الشهر الماضي" : "Last month", stats.visits.lastMonth, ar ? "أجهزة مختلفة خلال الشهر السابق" : "Unique devices last month"],
    [ar ? "الإجمالي" : "All time", stats.visits.total, ar ? "كل الأجهزة منذ بدء العد" : "Every device since counting began"],
  ];
  const installCards: Array<[string, number, string]> = [
    [ar ? "اليوم" : "Today", stats.installs.today, ar ? "أجهزة حمّلت التطبيق اليوم" : "Devices that installed the app today"],
    [ar ? "البارحة" : "Yesterday", stats.installs.yesterday, ar ? "تحميلات أمس" : "Yesterday's installs"],
    [ar ? "الشهر الماضي" : "Last month", stats.installs.lastMonth, ar ? "تحميلات الشهر السابق" : "Installs last month"],
    [ar ? "الإجمالي" : "All time", stats.installs.total, ar ? "كل جهاز مرة واحدة طول العمر" : "Each device once for life"],
  ];

  return (
    <DashboardLayout locale={locale} userName={session.name} role="admin" userId={session.userId} messages={messages as never} unreadCount={unreadCount} supportUnread={unreadCount}>
      <div className="space-y-6" dir={ar ? "rtl" : "ltr"}>
        <div>
          <h1 className="text-xl font-bold">{ar ? "زيارات الموقع وتحميل التطبيق" : "Site visits & app installs"}</h1>
          <p className="mt-1 text-sm" style={{ color: "var(--text-2)" }}>
            {ar
              ? "كل جهاز يُحسب مرة واحدة في اليوم، سواء فتح الموقع أو فتح التطبيق. وتحميل التطبيق يُحسب مرة واحدة فقط لكل جهاز طول العمر."
              : "Each device is counted once per day, whether it opens the website or the app. An install is counted only once per device for life."}
          </p>
        </div>

        <div>
          <p className="mb-3 text-sm font-bold">{ar ? "زيارات الموقع" : "Website visits"}</p>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {visitCards.map(([label, value, note]) => (
              <div key={label} className={card} style={cardStyle}>
                <p className="text-xs" style={{ color: "var(--text-2)" }}>{label}</p>
                <p className="mt-1 text-2xl font-black" dir="ltr">{value.toLocaleString("en-US")}</p>
                <p className="mt-0.5 text-[11px]" style={{ color: "var(--text-2)" }}>{note}</p>
              </div>
            ))}
          </div>
        </div>

        <div>
          <p className="mb-3 text-sm font-bold">{ar ? "تحميل التطبيق" : "App installs"}</p>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {installCards.map(([label, value, note]) => (
              <div key={label} className={card} style={cardStyle}>
                <p className="text-xs" style={{ color: "var(--text-2)" }}>{label}</p>
                <p className="mt-1 text-2xl font-black" dir="ltr">{value.toLocaleString("en-US")}</p>
                <p className="mt-0.5 text-[11px]" style={{ color: "var(--text-2)" }}>{note}</p>
              </div>
            ))}
          </div>
        </div>

        <div className={`${card} overflow-x-auto`} style={cardStyle}>
          <p className="mb-3 text-sm font-bold">{ar ? "باقي الأيام" : "Other days"}</p>
          <table className="w-full min-w-[420px] text-sm">
            <thead>
              <tr className="text-xs" style={{ color: "var(--text-2)" }}>
                {(ar ? ["اليوم", "زيارات الموقع", "تحميل التطبيق"] : ["Day", "Site visits", "App installs"]).map((h) => (
                  <th key={h} className="pb-2 text-start font-semibold">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {stats.otherDays.map((row) => (
                <tr key={row.day} className="border-t" style={{ borderColor: "var(--border)" }}>
                  <td className="py-2.5 font-semibold">{fmtDay(row.day, ar)}</td>
                  <td className="py-2.5" dir="ltr">{row.visits.toLocaleString("en-US")}</td>
                  <td className="py-2.5" dir="ltr">{row.installs.toLocaleString("en-US")}</td>
                </tr>
              ))}
              {stats.otherDays.length === 0 && (
                <tr>
                  <td colSpan={3} className="py-6 text-center text-xs" style={{ color: "var(--text-2)" }}>
                    {ar ? "لا توجد أيام سابقة بعد" : "No earlier days yet"}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </DashboardLayout>
  );
}
