import { redirect } from "next/navigation";
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { getAdminInbox, getUnreadCount } from "@/app/actions/messages";
import { BASIC_PLAN_FREE, currentPlan, fullEndsAt, isOpenEndedBasic } from "@/lib/planPhase";
import { getUsdToIqdRate } from "@/lib/wayl";

const DAY = 86_400_000;

type Kind = "free_full" | "free_basic" | "paid_full" | "paid_basic" | "paid_full_free_tail" | "expired" | "none";

const KIND_LABEL: Record<Kind, { ar: string; en: string; color: string }> = {
  free_full: { ar: "مجاني — عيادة كاملة", en: "Free — full clinic", color: "#38bdf8" },
  free_basic: { ar: "مجاني — خريطة ومنشورات", en: "Free — map & posts", color: "#a78bfa" },
  paid_full: { ar: "مدفوع — كاملة", en: "Paid — full", color: "#10b981" },
  paid_basic: { ar: "مدفوع — أساسية", en: "Paid — basic", color: "#f59e0b" },
  paid_full_free_tail: { ar: "كاملة مدفوعة + أيام مجانية", en: "Paid full + free days", color: "#10b981" },
  expired: { ar: "منتهي", en: "Expired", color: "#ef4444" },
  none: { ar: "بدون اشتراك", en: "No subscription", color: "#94a3b8" },
};

function fmtIqd(n: number) {
  return `${Math.round(n).toLocaleString("en-US")} IQD`;
}
function fmtDate(d: Date | null | undefined, ar: boolean) {
  return d ? d.toLocaleDateString(ar ? "ar-IQ-u-nu-latn" : "en-GB") : "—";
}

function MethodBadge({ manual, ar }: { manual: boolean; ar: boolean }) {
  const color = manual ? "#f59e0b" : "#38bdf8";
  return (
    <span className="mt-0.5 inline-block rounded-full px-2 py-0.5 text-[10px] font-bold" style={{ color, background: `${color}22` }}>
      {manual ? (ar ? "دفع يدوي" : "Manual") : ar ? "دفع إلكتروني" : "Online"}
    </span>
  );
}

export default async function AdminSubscriptionsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const ar = locale === "ar";
  const session = await requireAuth(locale);
  if (session.role !== "admin") redirect(`/${locale}/doctor`);

  const now = new Date();
  const rate = getUsdToIqdRate();

  const [doctors, subs, paid, messages, unreadCount] = await Promise.all([
    prisma.doctor.findMany({
      where: { OR: [{ intakeStatus: null }, { intakeStatus: "live" }] },
      select: { id: true, nameAr: true, specialty: { select: { nameAr: true } } },
      orderBy: { nameAr: "asc" },
    }),
    prisma.doctorSubscription.findMany({ select: { doctorId: true, plan: true, expiresAt: true } }),
    prisma.subscriptionOrder.findMany({
      where: { status: "paid" },
      orderBy: { paidAt: "desc" },
      select: { id: true, doctorId: true, plan: true, months: true, amountIqd: true, provider: true, paymentMethod: true, paidAt: true, createdAt: true },
    }),
    getAdminInbox(session.userId),
    getUnreadCount(session.userId),
  ]);

  const subByDoctor = new Map(subs.map((s) => [s.doctorId, s]));
  const ordersByDoctor = new Map<string, typeof paid>();
  for (const o of paid) {
    const list = ordersByDoctor.get(o.doctorId) ?? [];
    list.push(o);
    ordersByDoctor.set(o.doctorId, list);
  }
  const nameOf = new Map(doctors.map((d) => [d.id, d.nameAr]));

  const rows = doctors.map((d) => {
    const sub = subByDoctor.get(d.id);
    const orders = ordersByDoctor.get(d.id) ?? [];
    const last = orders[0];
    const totalPaid = orders.reduce((s, o) => s + o.amountIqd, 0);
    let kind: Kind = "none";
    let fullLeft: number | null = null;
    let totalLeft: number | null = null;
    if (sub) {
      if (sub.expiresAt <= now) kind = "expired";
      else {
        const plan = currentPlan(sub.plan, sub.expiresAt, now);
        const fullEnd = fullEndsAt(sub.plan, sub.expiresAt);
        totalLeft = isOpenEndedBasic(sub.expiresAt)
          ? null
          : Math.ceil((sub.expiresAt.getTime() - now.getTime()) / DAY);
        if (fullEnd !== null && fullEnd > now.getTime()) fullLeft = Math.ceil((fullEnd - now.getTime()) / DAY);
        const isGift = sub.plan === "launch";
        if (isGift) kind = plan === "full" ? "free_full" : "free_basic";
        else if (sub.plan.startsWith("fx:")) {
          kind = orders.length === 0
            ? (plan === "full" ? "free_full" : "free_basic")
            : (plan === "full" ? "paid_full_free_tail" : "free_basic");
        }
        else if (orders.length === 0) kind = plan === "full" ? "free_full" : "free_basic"; // granted by the admin
        else kind = plan === "full" ? "paid_full" : "paid_basic";
      }
    }
    const onlineCount = orders.filter((o) => o.provider !== "manual").length;
    const manualCount = orders.length - onlineCount;
    return { id: d.id, name: d.nameAr, specialty: d.specialty.nameAr, onlineCount, manualCount, kind, fullLeft, totalLeft, last, totalPaid, payments: orders.length, expiresAt: sub?.expiresAt ?? null };
  });

  const count = (k: Kind[]) => rows.filter((r) => k.includes(r.kind)).length;
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const sum = (from?: Date) => paid.filter((o) => !from || (o.paidAt ?? o.createdAt) >= from).reduce((s, o) => s + o.amountIqd, 0);
  const online = paid.filter((o) => o.provider !== "manual");
  const manual = paid.filter((o) => o.provider === "manual");
  const onlineRevenue = online.reduce((s, o) => s + o.amountIqd, 0);
  const manualRevenue = manual.reduce((s, o) => s + o.amountIqd, 0);
  const totalRevenue = sum();
  const monthRevenue = sum(monthStart);

  const months: { label: string; total: number }[] = [];
  for (let i = 5; i >= 0; i--) {
    const start = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const end = new Date(now.getFullYear(), now.getMonth() - i + 1, 1);
    const total = paid.filter((o) => { const t = o.paidAt ?? o.createdAt; return t >= start && t < end; }).reduce((s, o) => s + o.amountIqd, 0);
    months.push({ label: start.toLocaleDateString(ar ? "ar-IQ-u-nu-latn" : "en-GB", { month: "short", year: "2-digit" }), total });
  }
  const maxMonth = Math.max(1, ...months.map((m) => m.total));
  const expiring = rows.filter((r) => (r.fullLeft !== null && r.fullLeft <= 7) || (r.totalLeft !== null && r.totalLeft <= 7)).length;

  const card = "rounded-2xl border p-4";
  const cardStyle = { borderColor: "var(--border)", background: "var(--bg-surface)" };
  const stats: Array<[string, string, string]> = [
    [ar ? "إجمالي الدخل" : "Total revenue", fmtIqd(totalRevenue), `≈ $${Math.round(totalRevenue / rate).toLocaleString("en-US")}`],
    [ar ? "دخل هذا الشهر" : "This month", fmtIqd(monthRevenue), `≈ $${Math.round(monthRevenue / rate).toLocaleString("en-US")}`],
    [ar ? "دفعات إلكترونية" : "Online payments", String(online.length), `${fmtIqd(onlineRevenue)}`],
    [ar ? "دفعات يدوية" : "Manual payments", String(manual.length), `${fmtIqd(manualRevenue)}`],
    [ar ? "اشتراكات مجانية فعّالة" : "Active free", String(count(["free_full", "free_basic"])), ar ? "الشهر المجاني أو منحة" : "Free month or grant"],
    [ar ? "اشتراكات مدفوعة فعّالة" : "Active paid", String(count(["paid_full", "paid_basic", "paid_full_free_tail"])), ar ? `${count(["paid_full", "paid_full_free_tail"])} كاملة، ${count(["paid_basic"])} أساسية` : `${count(["paid_full", "paid_full_free_tail"])} full, ${count(["paid_basic"])} basic`],
    [ar ? "تنتهي خلال 7 أيام" : "Ending in 7 days", String(expiring), ar ? "تحتاج تجديداً قريباً" : "Renewal due soon"],
    [ar ? "منتهية / بدون اشتراك" : "Expired / none", String(count(["expired", "none"])), BASIC_PLAN_FREE ? (ar ? "الخطة الأساسية تبقى مجاناً" : "Basic stays free") : (ar ? "لا يظهرون في الخريطة" : "Hidden from the map")],
  ];

  return (
    <DashboardLayout locale={locale} userName={session.name} role="admin" userId={session.userId} messages={messages as never} unreadCount={unreadCount} supportUnread={unreadCount}>
      <div className="space-y-6" dir={ar ? "rtl" : "ltr"}>
        <div>
          <h1 className="text-xl font-bold">{ar ? "الاشتراكات والدخل" : "Subscriptions & revenue"}</h1>
          <p className="mt-1 text-sm" style={{ color: "var(--text-2)" }}>
            {ar ? "حالة اشتراك كل طبيب، وما دفعه، وما بقي له، وإجمالي الدخل." : "Each doctor's plan, payments and days left, with total revenue."}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {stats.map(([label, value, note]) => (
            <div key={label} className={card} style={cardStyle}>
              <p className="text-xs" style={{ color: "var(--text-2)" }}>{label}</p>
              <p className="mt-1 text-xl font-black" dir="ltr">{value}</p>
              <p className="mt-0.5 text-[11px]" style={{ color: "var(--text-2)" }}>{note}</p>
            </div>
          ))}
        </div>

        <div className={card} style={cardStyle}>
          <p className="mb-3 text-sm font-bold">{ar ? "الدخل خلال آخر 6 أشهر" : "Revenue, last 6 months"}</p>
          <div className="flex items-end gap-3" style={{ height: 140 }} dir="ltr">
            {months.map((m) => (
              <div key={m.label} className="flex flex-1 flex-col items-center justify-end gap-1" style={{ height: "100%" }}>
                <span className="text-[10px]" style={{ color: "var(--text-2)" }}>{m.total ? Math.round(m.total / 1000) + "k" : "0"}</span>
                <div className="w-full rounded-t-md bg-sky-500" style={{ height: `${Math.max(3, (m.total / maxMonth) * 90)}px` }} />
                <span className="text-[10px]" style={{ color: "var(--text-2)" }}>{m.label}</span>
              </div>
            ))}
          </div>
        </div>

        <div className={`${card} overflow-x-auto`} style={cardStyle}>
          <p className="mb-3 text-sm font-bold">{ar ? "الأطباء" : "Doctors"}</p>
          <table className="w-full min-w-[720px] text-sm">
            <thead>
              <tr className="text-xs" style={{ color: "var(--text-2)" }}>
                {(ar
                  ? ["الطبيب", "الحالة", "المتبقي", "آخر دفعة", "تاريخ الدفع", "إجمالي المدفوع"]
                  : ["Doctor", "Status", "Left", "Last payment", "Paid on", "Total paid"]
                ).map((h) => <th key={h} className="pb-2 text-start font-semibold">{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const k = KIND_LABEL[r.kind];
                return (
                  <tr key={r.id} className="border-t" style={{ borderColor: "var(--border)" }}>
                    <td className="py-2.5">
                      <p className="font-semibold">{r.name}</p>
                      <p className="text-[11px]" style={{ color: "var(--text-2)" }}>{r.specialty}</p>
                    </td>
                    <td className="py-2.5"><span className="rounded-full px-2 py-0.5 text-[11px] font-bold" style={{ color: k.color, background: `${k.color}22` }}>{ar ? k.ar : k.en}</span></td>
                    <td className="py-2.5 text-xs">
                      {r.totalLeft === null && r.fullLeft === null ? (
                        r.kind === "free_basic" || r.kind === "paid_basic" ? (ar ? "الأساسية مجاناً" : "Basic is free") : "—"
                      ) : (
                        <>
                          {r.fullLeft !== null && <p>{ar ? `كاملة: ${r.fullLeft} يوم` : `Full: ${r.fullLeft} d`}</p>}
                          {r.totalLeft !== null && (
                            <>
                              <p style={{ color: "var(--text-2)" }}>{ar ? `الكل ينتهي بعد ${r.totalLeft} يوم` : `Ends in ${r.totalLeft} d`}</p>
                              <p className="text-[11px]" style={{ color: "var(--text-2)" }}>{fmtDate(r.expiresAt, ar)}</p>
                            </>
                          )}
                          {r.totalLeft === null && r.fullLeft !== null && (
                            <p style={{ color: "var(--text-2)" }}>{ar ? "بعدها الأساسية مجاناً" : "Then basic stays free"}</p>
                          )}
                        </>
                      )}
                    </td>
                    <td className="py-2.5 text-xs">
                      {r.last ? (
                        <>
                          <p dir="ltr">{`${r.last.plan === "basic" ? (ar ? "أساسية" : "Basic") : ar ? "كاملة" : "Full"} · ${r.last.months === 12 ? (ar ? "سنة" : "1 yr") : ar ? "شهر" : "1 mo"} · ${fmtIqd(r.last.amountIqd)}`}</p>
                          <MethodBadge manual={r.last.provider === "manual"} ar={ar} />
                        </>
                      ) : "—"}
                    </td>
                    <td className="py-2.5 text-xs">{fmtDate(r.last?.paidAt ?? r.last?.createdAt, ar)}</td>
                    <td className="py-2.5 text-xs">
                      {r.payments ? (
                        <>
                          <p className="font-bold" dir="ltr">{fmtIqd(r.totalPaid)}</p>
                          <p className="text-[11px]" style={{ color: "var(--text-2)" }}>
                            {ar ? `${r.onlineCount} إلكتروني، ${r.manualCount} يدوي` : `${r.onlineCount} online, ${r.manualCount} manual`}
                          </p>
                        </>
                      ) : "—"}
                    </td>
                  </tr>
                );
              })}
              {rows.length === 0 && (
                <tr><td colSpan={6} className="py-6 text-center text-xs" style={{ color: "var(--text-2)" }}>{ar ? "لا يوجد أطباء بعد" : "No doctors yet"}</td></tr>
              )}
            </tbody>
          </table>
        </div>

        <div className={`${card} overflow-x-auto`} style={cardStyle}>
          <p className="mb-3 text-sm font-bold">{ar ? "آخر المدفوعات" : "Recent payments"}</p>
          <table className="w-full min-w-[560px] text-sm">
            <tbody>
              {paid.slice(0, 20).map((o) => (
                <tr key={o.id} className="border-t first:border-t-0" style={{ borderColor: "var(--border)" }}>
                  <td className="py-2 font-semibold">{nameOf.get(o.doctorId) ?? "—"}</td>
                  <td className="py-2 text-xs">{o.plan === "basic" ? (ar ? "أساسية" : "Basic") : ar ? "كاملة" : "Full"} · {o.months === 12 ? (ar ? "سنة" : "1 yr") : ar ? "شهر" : "1 mo"}</td>
                  <td className="py-2 text-xs" dir="ltr">{fmtIqd(o.amountIqd)} <span style={{ color: "var(--text-2)" }}>(≈ ${Math.round(o.amountIqd / rate)})</span></td>
                  <td className="py-2 text-xs"><MethodBadge manual={o.provider === "manual"} ar={ar} /></td>
                  <td className="py-2 text-xs">{fmtDate(o.paidAt ?? o.createdAt, ar)}</td>
                </tr>
              ))}
              {paid.length === 0 && (
                <tr><td className="py-6 text-center text-xs" style={{ color: "var(--text-2)" }}>{ar ? "لا توجد مدفوعات بعد" : "No payments yet"}</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </DashboardLayout>
  );
}
