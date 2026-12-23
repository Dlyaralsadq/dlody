"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Crown, Check, X, Loader2, ArrowUpCircle, RefreshCw, ArrowDownCircle,
  CalendarClock, MapPin, Rss, Eye, Users, CalendarDays, BarChart3, UserPlus, Send, CreditCard, Sparkles,
} from "lucide-react";
import { requestPlanChange, type PlanRequest, type CheckoutPricing } from "@/app/actions/subscription";
import { startSubscriptionCheckout, verifyReturnedOrder, type CheckoutTier } from "@/app/actions/payments";
import { BASIC_PLAN_FREE, isOpenEndedBasic } from "@/lib/planPhase";

type Plan = "basic" | "full" | null;

function formatUsd(n: number) {
  return `$${n.toLocaleString("en-US")}`;
}

export default function SubscriptionManager({
  plan,
  expiresAt,
  pricing,
  locale,
  onlinePaymentEnabled = false,
  returnRef = null,
}: {
  plan: Plan;
  expiresAt: string | null;
  pricing: CheckoutPricing;
  locale: string;
  onlinePaymentEnabled?: boolean;
  returnRef?: string | null;
}) {
  const ar = locale === "ar";
  const router = useRouter();
  const [pending, setPending] = useState<PlanRequest | null>(null);
  const [payingTier, setPayingTier] = useState<CheckoutTier | null>(null);
  const [sent, setSent] = useState<PlanRequest | null>(null);
  const [note, setNote] = useState("");
  const [confirm, setConfirm] = useState<PlanRequest | null>(null);
  const [error, setError] = useState("");
  const [verifyState, setVerifyState] = useState<"idle" | "checking" | "paid" | "pending" | "failed">(
    returnRef ? "checking" : "idle"
  );

  useEffect(() => {
    if (!returnRef) return;
    let cancelled = false;

    async function check(attempt = 0) {
      const res = await verifyReturnedOrder(returnRef!);
      if (cancelled) return;
      if (res.status === "paid") {
        setVerifyState("paid");
        router.refresh();
      } else if (res.status === "pending" && attempt < 3) {
        setTimeout(() => check(attempt + 1), 2500);
      } else {
        setVerifyState(res.status);
      }
    }

    void check();
    return () => {
      cancelled = true;
    };
  }, [returnRef, router]);

  const expiry = expiresAt ? new Date(expiresAt) : null;
  const active = !!plan && !!expiry && expiry > new Date();
  const daysLeft = expiry ? Math.max(0, Math.ceil((expiry.getTime() - Date.now()) / 86_400_000)) : 0;
  const totalDays = daysLeft > 31 ? 365 : 30;
  const pct = active ? Math.min(100, Math.round((daysLeft / totalDays) * 100)) : 0;

  const features = [
    { icon: MapPin, ar: "موقع العيادة على الخريطة", en: "Clinic on the map", basic: true },
    { icon: Rss, ar: "المنشورات والقصص", en: "Posts & stories", basic: true },
    { icon: Eye, ar: "الظهور للمرضى", en: "Visible to patients", basic: true },
    { icon: CalendarDays, ar: "المواعيد والتقويم", en: "Appointments & calendar", basic: false },
    { icon: Users, ar: "ملفات المرضى", en: "Patient records", basic: false },
    { icon: BarChart3, ar: "التقارير", en: "Reports", basic: false },
    { icon: UserPlus, ar: "حساب السكرتير", en: "Secretary account", basic: false },
  ];

  const labels: Record<PlanRequest, { ar: string; en: string }> = {
    upgrade_monthly: { ar: "الترقية للكاملة — شهري", en: "Upgrade to Full — monthly" },
    upgrade_yearly: { ar: "الترقية للكاملة — سنوي", en: "Upgrade to Full — yearly" },
    renew_basic: { ar: "تجديد الأساسية", en: "Renew Basic" },
    renew_full: { ar: "تجديد الكاملة", en: "Renew Full" },
    downgrade_basic: { ar: "التحويل للأساسية", en: "Switch to Basic" },
  };

  async function handleCheckout(tier: CheckoutTier) {
    setPayingTier(tier);
    setError("");
    const r = await startSubscriptionCheckout(tier, locale);
    if (r.success) {
      window.location.href = r.checkoutUrl;
      return;
    }
    setPayingTier(null);
    setError(
      ar
        ? "تعذّر فتح بوابة الدفع الإلكتروني حالياً، حاول مجدداً أو أرسل طلباً للإدارة"
        : "Could not start electronic payment right now. Try again or contact admin."
    );
  }

  async function submit(req: PlanRequest) {
    setPending(req);
    setError("");
    const r = await requestPlanChange(req, note);
    setPending(null);
    if (r.success) {
      setSent(req);
      setConfirm(null);
      setNote("");
    } else {
      setError(ar ? "تعذّر إرسال الطلب، حاول لاحقاً" : "Could not send the request, try later");
    }
  }

  const planName =
    plan === "basic"
      ? ar ? "الخطة الأساسية" : "Basic plan"
      : plan === "full"
        ? ar ? "الخطة الكاملة" : "Full plan"
        : ar ? "بدون اشتراك" : "No plan";
  const accent = !active ? "245,158,11" : plan === "basic" ? "245,158,11" : "16,185,129";

  return (
    <div className="space-y-4">
      {pricing.founder && (
        <div className="rounded-2xl border border-amber-400/40 bg-amber-400/10 px-4 py-3 text-sm text-amber-100">
          {ar
            ? `أنت من أول 100 طبيب. كل تجديد للخطة الكاملة بخصم 40%: ${formatUsd(pricing.monthlyPrice)} شهرياً بدل ${formatUsd(pricing.regularMonthlyPrice)}.`
            : `You are one of the first 100 doctors. Every full-plan renewal is 40% off: ${formatUsd(pricing.monthlyPrice)} monthly instead of ${formatUsd(pricing.regularMonthlyPrice)}.`}
        </div>
      )}
      {verifyState === "checking" && (
        <div
          className="flex items-center gap-2.5 rounded-2xl px-4 py-3 text-xs text-indigo-300"
          style={{ background: "rgba(99,102,241,.1)", border: "1px solid rgba(99,102,241,.3)" }}
        >
          <Loader2 size={15} className="animate-spin shrink-0" />
          {ar ? "جاري التحقق من عملية الدفع وتفعيل اشتراكك..." : "Verifying your payment and activating your plan..."}
        </div>
      )}
      {verifyState === "paid" && (
        <div
          className="flex items-center gap-2.5 rounded-2xl px-4 py-3 text-xs font-semibold text-emerald-300"
          style={{ background: "rgba(16,185,129,.12)", border: "1px solid rgba(16,185,129,.35)" }}
        >
          <Sparkles size={15} className="shrink-0 text-emerald-400" />
          {ar
            ? "تم الدفع بنجاح وتفعيل اشتراكك تلقائياً! جميع ميزات خطتك متاحة الآن."
            : "Payment confirmed! Your subscription has been activated automatically."}
        </div>
      )}
      {verifyState === "failed" && (
        <div
          className="flex items-center gap-2.5 rounded-2xl px-4 py-3 text-xs text-rose-300"
          style={{ background: "rgba(244,63,94,.1)", border: "1px solid rgba(244,63,94,.3)" }}
        >
          <X size={15} className="shrink-0" />
          {ar ? "لم تكتمل عملية الدفع — يمكنك المحاولة مجدداً في أي وقت." : "Payment was not completed — you can try again anytime."}
        </div>
      )}

      {/* Current plan */}
      <div
        className="relative overflow-hidden rounded-3xl p-5"
        style={{
          background: `linear-gradient(135deg, rgba(${accent},.14), rgba(${accent},.03))`,
          border: `1px solid rgba(${accent},.28)`,
        }}
      >
        <div className="pointer-events-none absolute -end-10 -top-10 h-36 w-36 rounded-full" style={{ background: `rgba(${accent},.10)` }} />
        <div className="relative flex items-start gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl" style={{ background: `rgba(${accent},.18)` }}>
            <Crown size={22} style={{ color: `rgb(${accent})` }} />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[11px] font-medium" style={{ color: "var(--text-3)" }}>{ar ? "خطتك الحالية" : "Current plan"}</p>
            <p className="text-lg font-black mt-0.5" style={{ color: "var(--text-1)" }}>
              {planName}
              {plan === "basic" && <span className="ms-2 text-sm font-bold" style={{ color: `rgb(${accent})` }}>{BASIC_PLAN_FREE ? (ar ? "مجاناً" : "Free") : "$10"}</span>}
            </p>
            {expiry && !(plan === "basic" && isOpenEndedBasic(expiry)) && (
              <p className="mt-1 flex items-center gap-1.5 text-xs" style={{ color: "var(--text-3)" }}>
                <CalendarClock size={12} />
                {active
                  ? (ar ? `ينتهي ${expiry.toLocaleDateString("ar-IQ")} — متبقي ${daysLeft} يوم` : `Expires ${expiry.toLocaleDateString("en-GB")} — ${daysLeft} days left`)
                  : (ar ? `انتهى في ${expiry.toLocaleDateString("ar-IQ")}` : `Expired on ${expiry.toLocaleDateString("en-GB")}`)}
              </p>
            )}
            {plan === "basic" && expiry && isOpenEndedBasic(expiry) && (
              <p className="mt-1 text-xs" style={{ color: "var(--text-3)" }}>
                {ar ? "الخطة الأساسية مجانية" : "The basic plan is free"}
              </p>
            )}
          </div>
        </div>
        {active && (
          <div className="relative mt-4 h-1.5 w-full overflow-hidden rounded-full" style={{ background: "rgba(255,255,255,.08)" }}>
            <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, background: `rgb(${accent})` }} />
          </div>
        )}
      </div>

      {/* Feature comparison */}
      <div className="rounded-3xl overflow-hidden" style={{ border: "1px solid var(--border)", background: "var(--bg-card)" }}>
        <div className="grid grid-cols-[1fr_72px_72px] items-center px-4 py-3 text-[11px] font-semibold" style={{ borderBottom: "1px solid var(--border)", color: "var(--text-3)" }}>
          <span>{ar ? "الميزة" : "Feature"}</span>
          <span className={`text-center ${plan === "basic" ? "text-amber-400" : ""}`}>{ar ? "أساسية" : "Basic"}</span>
          <span className={`text-center ${plan === "full" ? "text-emerald-400" : ""}`}>{ar ? "كاملة" : "Full"}</span>
        </div>
        {features.map(({ icon: Icon, ...f }, i) => (
          <div key={f.en} className="grid grid-cols-[1fr_72px_72px] items-center px-4 py-2.5 text-xs"
            style={i > 0 ? { borderTop: "1px solid var(--border)" } : undefined}>
            <span className="flex items-center gap-2" style={{ color: "var(--text-2)" }}>
              <Icon size={13} className="opacity-60" />{ar ? f.ar : f.en}
            </span>
            <span className="flex justify-center">{f.basic ? <Check size={14} className="text-amber-400" /> : <X size={14} className="opacity-25" />}</span>
            <span className="flex justify-center"><Check size={14} className="text-emerald-400" /></span>
          </div>
        ))}
      </div>

      {/* Online Instant Checkout (when Wayl is configured) */}
      {onlinePaymentEnabled && (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between px-1">
            <p className="text-xs font-semibold flex items-center gap-1.5" style={{ color: "var(--text-1)" }}>
              <CreditCard size={14} className="text-emerald-400" />
              {ar ? "اشتراك وتجديد فوري — دفع إلكتروني" : "Instant checkout — Pay online"}
            </p>
            <span className="text-[10px]" style={{ color: "var(--text-3)" }}>
              {ar ? "زين كاش • كي كارد • فيزا / ماستركارد" : "ZainCash • QiCard • Visa / MC"}
            </span>
          </div>

          <div className={`grid gap-2.5 ${BASIC_PLAN_FREE ? "sm:grid-cols-2" : "sm:grid-cols-3"}`}>
            {([
              ...(BASIC_PLAN_FREE ? [] : [{
                tier: "basic_monthly" as const,
                title: ar ? "الخطة الأساسية" : "Basic plan",
                price: "$10",
                sub: ar ? "شهر واحد — خريطة ومنشورات" : "1 month — map & posts",
                accentCss: "245,158,11",
              }]),
              {
                tier: "full_monthly" as const,
                title: ar ? "الكاملة — شهري" : "Full — Monthly",
                price: formatUsd(pricing.monthlyPrice),
                sub: ar ? "شهر واحد — إدارة العيادة كاملة" : "1 month — full clinic",
                accentCss: "99,102,241",
              },
              {
                tier: "full_yearly" as const,
                title: ar ? "الكاملة — سنوي" : "Full — Yearly",
                price: formatUsd(pricing.yearlyPrice),
                sub: ar ? "12 شهراً — تفعيل فوري" : "12 months — instant activation",
                accentCss: "16,185,129",
              },
            ]).map((item) => {
              const loading = payingTier === item.tier;
              return (
                <button
                  key={item.tier}
                  type="button"
                  disabled={!!payingTier}
                  onClick={() => handleCheckout(item.tier)}
                  className="flex flex-col justify-between rounded-2xl p-4 text-start transition hover:-translate-y-0.5 disabled:opacity-60"
                  style={{
                    background: `linear-gradient(135deg, rgba(${item.accentCss},.15), rgba(${item.accentCss},.04))`,
                    border: `1px solid rgba(${item.accentCss},.32)`,
                  }}
                >
                  <div>
                    <span className="block text-xs font-bold" style={{ color: `rgb(${item.accentCss})` }}>
                      {item.title}
                    </span>
                    <span className="block text-base font-black mt-1" style={{ color: "var(--text-1)" }} dir="ltr">
                      {item.price}
                    </span>
                    <span className="block text-[11px] mt-0.5" style={{ color: "var(--text-3)" }}>
                      {item.sub}
                    </span>
                  </div>
                  <span
                    className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold text-white"
                    style={{ background: `rgb(${item.accentCss})` }}
                  >
                    {loading ? <Loader2 size={13} className="animate-spin" /> : <CreditCard size={13} />}
                    {loading ? (ar ? "جاري التحويل..." : "Redirecting...") : (ar ? "ادفع وفعّل الآن" : "Pay & activate")}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Manual admin request (primary when Wayl isn't configured yet; secondary option otherwise) */}
      <div className="space-y-2.5">
        <p className="text-xs font-semibold px-1" style={{ color: "var(--text-3)" }}>
          {onlinePaymentEnabled
            ? (ar ? "أو إرسال طلب يدوي للإدارة" : "Or request manual activation")
            : (ar ? "إدارة الاشتراك" : "Manage subscription")}
        </p>

        {plan !== "full" && (
          <div className="grid gap-2.5 sm:grid-cols-2">
            {([
              { req: "upgrade_monthly" as const, price: formatUsd(pricing.monthlyPrice), per: ar ? "/ شهر" : "/ month" },
              { req: "upgrade_yearly" as const, price: formatUsd(pricing.yearlyPrice), per: ar ? "/ سنة" : "/ year" },
            ]).map(({ req, price, per }) => (
              <button key={req} type="button" onClick={() => setConfirm(req)}
                className="group flex items-center gap-3 rounded-2xl p-4 text-start transition hover:-translate-y-0.5"
                style={{ background: "linear-gradient(135deg, rgba(16,185,129,.16), rgba(99,102,241,.10))", border: "1px solid rgba(16,185,129,.3)" }}>
                <ArrowUpCircle size={22} className="shrink-0 text-emerald-400" />
                <span className="flex-1 min-w-0">
                  <span className="block text-sm font-bold" style={{ color: "var(--text-1)" }}>{ar ? labels[req].ar : labels[req].en}</span>
                  <span className="block text-xs mt-0.5 text-emerald-300/80"><span dir="ltr">{price}</span> <span className="opacity-60">{per}</span></span>
                </span>
              </button>
            ))}
          </div>
        )}

        <div className="grid gap-2.5 sm:grid-cols-2">
          {plan && !(BASIC_PLAN_FREE && plan === "basic") && (
            <button type="button" onClick={() => setConfirm(plan === "basic" ? "renew_basic" : "renew_full")}
              className="flex items-center gap-3 rounded-2xl p-4 text-start transition hover:bg-white/5"
              style={{ border: "1px solid var(--border)", background: "var(--bg-card)" }}>
              <RefreshCw size={18} className="shrink-0 text-indigo-400" />
              <span>
                <span className="block text-sm font-semibold" style={{ color: "var(--text-1)" }}>{ar ? "تجديد الاشتراك" : "Renew subscription"}</span>
                <span className="block text-[11px] mt-0.5" style={{ color: "var(--text-3)" }}>
                  {plan === "basic"
                    ? (ar ? "$10 / شهر — تمديد نفس الخطة" : "$10 / month — extend plan")
                    : (ar ? `${formatUsd(pricing.monthlyPrice)} / شهر — تمديد نفس الخطة` : `${formatUsd(pricing.monthlyPrice)} / month — extend plan`)}
                </span>
              </span>
            </button>
          )}
          {plan === "full" && !BASIC_PLAN_FREE && (
            <button type="button" onClick={() => setConfirm("downgrade_basic")}
              className="flex items-center gap-3 rounded-2xl p-4 text-start transition hover:bg-white/5"
              style={{ border: "1px solid var(--border)", background: "var(--bg-card)" }}>
              <ArrowDownCircle size={18} className="shrink-0 text-amber-400" />
              <span>
                <span className="block text-sm font-semibold" style={{ color: "var(--text-1)" }}>{ar ? "التحويل للأساسية" : "Switch to Basic"}</span>
                <span className="block text-[11px] mt-0.5" style={{ color: "var(--text-3)" }}>{ar ? "$10 / شهر — خريطة ومنشورات" : "$10 / month — map & posts"}</span>
              </span>
            </button>
          )}
          {!plan && !BASIC_PLAN_FREE && (
            <button type="button" onClick={() => setConfirm("renew_basic")}
              className="flex items-center gap-3 rounded-2xl p-4 text-start transition hover:bg-white/5"
              style={{ border: "1px solid rgba(48,176,248,.3)", background: "rgba(48,176,248,.06)" }}>
              <Crown size={18} className="shrink-0 text-amber-400" />
              <span>
                <span className="block text-sm font-semibold" style={{ color: "var(--text-1)" }}>{ar ? "الاشتراك بالأساسية" : "Get Basic"}</span>
                <span className="block text-[11px] mt-0.5" style={{ color: "var(--text-3)" }}>$10 / {ar ? "شهر" : "month"}</span>
              </span>
            </button>
          )}
        </div>

        {sent && (
          <div className="flex items-start gap-2 rounded-2xl px-4 py-3 text-xs text-emerald-300" style={{ background: "rgba(16,185,129,.08)", border: "1px solid rgba(16,185,129,.25)" }}>
            <Check size={14} className="mt-0.5 shrink-0" />
            {ar
              ? `تم إرسال طلب "${labels[sent].ar}" إلى الإدارة. سيتم التواصل معك لإتمام الدفع ثم التفعيل.`
              : `Your "${labels[sent].en}" request was sent. The admin will contact you to complete payment and activate it.`}
          </div>
        )}
        {error && <p className="text-xs text-rose-400 px-1">{error}</p>}
      </div>

      {/* Confirm sheet */}
      {confirm && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setConfirm(null)} />
          <div className="relative w-full sm:max-w-sm sm:mx-4 rounded-t-3xl sm:rounded-3xl p-5 space-y-4"
            style={{ background: "var(--bg-card-raised, #131726)", border: "1px solid var(--border)" }}>
            <div>
              <p className="text-base font-bold" style={{ color: "var(--text-1)" }}>{ar ? labels[confirm].ar : labels[confirm].en}</p>
              <p className="text-xs mt-1 leading-relaxed" style={{ color: "var(--text-3)" }}>
                {ar
                  ? "سيصل طلبك إلى مدير النظام، وبعد تأكيد الدفع يتم تفعيل التغيير على حسابك مباشرة."
                  : "Your request goes to the admin. Once payment is confirmed, the change is applied to your account."}
              </p>
            </div>
            <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} maxLength={300}
              placeholder={ar ? "ملاحظة اختيارية (طريقة الدفع، وقت التواصل...)" : "Optional note (payment method, best time to call...)"}
              className="w-full rounded-2xl px-3 py-2.5 text-sm outline-none resize-none"
              style={{ background: "var(--bg-input)", border: "1px solid var(--border)", color: "var(--text-1)" }} />
            <div className="flex gap-2">
              <button type="button" onClick={() => setConfirm(null)}
                className="flex-1 rounded-xl py-2.5 text-sm font-semibold transition hover:bg-white/5"
                style={{ border: "1px solid var(--border)", color: "var(--text-2)" }}>
                {ar ? "إلغاء" : "Cancel"}
              </button>
              <button type="button" onClick={() => submit(confirm)} disabled={!!pending}
                className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-indigo-600 py-2.5 text-sm font-bold text-white hover:bg-indigo-500 disabled:opacity-50 transition">
                {pending ? <Loader2 size={15} className="animate-spin" /> : <Send size={15} />}
                {ar ? "إرسال الطلب" : "Send request"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
