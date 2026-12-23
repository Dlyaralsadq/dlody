"use client";

import { useState } from "react";
import { CreditCard, Loader2, Send, Check } from "lucide-react";
import { startSubscriptionCheckout, type CheckoutTier } from "@/app/actions/payments";
import { requestPlanChange, type PlanRequest, type CheckoutPricing } from "@/app/actions/subscription";
import { BASIC_PLAN_FREE } from "@/lib/planPhase";

function formatUsd(amount: number) {
  return `$${amount.toLocaleString("en-US")}`;
}

export default function SubscribePlanCards({
  locale,
  pricing,
  onlinePaymentEnabled,
  isDoctor,
  blockBasic,
  blockFull,
}: {
  locale: string;
  pricing: CheckoutPricing;
  onlinePaymentEnabled: boolean;
  isDoctor: boolean;
  blockBasic: boolean;
  blockFull: boolean;
}) {
  const ar = locale === "ar";
  const [busyTier, setBusyTier] = useState<CheckoutTier | null>(null);
  const [sentTier, setSentTier] = useState<CheckoutTier | null>(null);
  const [failedTier, setFailedTier] = useState<CheckoutTier | null>(null);
  const [error, setError] = useState("");

  const yearlyFull = pricing.monthlyPrice * 12;
  const yearlySave = yearlyFull - pricing.yearlyPrice;

  async function sendManualRequest(tier: CheckoutTier) {
    setBusyTier(tier);
    setError("");
    const reqMap: Record<CheckoutTier, PlanRequest> = {
      basic_monthly: "renew_basic",
      full_monthly: "upgrade_monthly",
      full_yearly: "upgrade_yearly",
    };
    const r = await requestPlanChange(reqMap[tier]);
    setBusyTier(null);
    if (r.success) {
      setSentTier(tier);
      setFailedTier(null);
    } else {
      setError(ar ? "تعذّر إرسال الطلب حالياً" : "Could not send request right now");
    }
  }

  async function choose(tier: CheckoutTier) {
    setBusyTier(tier);
    setError("");
    setFailedTier(null);

    if (onlinePaymentEnabled) {
      const r = await startSubscriptionCheckout(tier, locale);
      if (r.success) {
        window.location.href = r.checkoutUrl;
        return;
      }
      setBusyTier(null);
      setFailedTier(tier);
      setError(
        ar
          ? "بوابة الدفع الإلكتروني قيد التفعيل حالياً — يمكنك إرسال طلب تفعيل مباشر للإدارة بالأسفل"
          : "Online checkout is currently unavailable — you can send a direct activation request below."
      );
      return;
    }

    await sendManualRequest(tier);
  }

  return (
    <div className="mb-6 space-y-3">
      {pricing.founder && (
        <div className="rounded-2xl border border-amber-400/40 bg-amber-400/10 px-4 py-3 text-sm text-amber-100">
          {ar
            ? `أنت من أول 100 طبيب. خصم 40% في كل تجديد: ${formatUsd(pricing.monthlyPrice)} شهرياً بدل ${formatUsd(pricing.regularMonthlyPrice)}، و${formatUsd(pricing.yearlyPrice)} سنوياً بدل ${formatUsd(pricing.regularYearlyPrice)}.`
            : `You are one of the first 100 doctors. Every renewal is 40% off: ${formatUsd(pricing.monthlyPrice)} monthly instead of ${formatUsd(pricing.regularMonthlyPrice)}, and ${formatUsd(pricing.yearlyPrice)} yearly instead of ${formatUsd(pricing.regularYearlyPrice)}.`}
        </div>
      )}
      {isDoctor && (blockBasic || blockFull) && (
        <p className="rounded-2xl border border-emerald-400/30 bg-emerald-400/10 px-4 py-3 text-center text-xs text-emerald-100">
          {blockFull
            ? (ar ? "خطتك الكاملة مفعّلة حالياً. يمكنك التجديد بعد انتهائها، ولا تتوقف أيام الخريطة والمنشورات المجانية خلالها." : "Your full plan is active. Renew after it ends. Your free map and posts days keep counting meanwhile.")
            : (ar ? "الخطة الأساسية مفعّلة حالياً. يمكنك الترقية إلى الكاملة، وتستمر أيامها دون توقف." : "Your basic plan is active. You can upgrade to the full plan, and its days keep counting.")}
        </p>
      )}
      <div className="grid gap-3 sm:grid-cols-3">
        {/* $10 Basic */}
        <div className="rounded-2xl border border-amber-500/40 bg-amber-500/8 p-5 relative flex flex-col justify-between">
          <div>
            <span className="absolute top-3 end-3 rounded-full bg-amber-500/15 border border-amber-500/30 px-2 py-0.5 text-[10px] font-bold text-amber-300">
              {ar ? "أساسي" : "Basic"}
            </span>
            <p className="text-xs font-semibold text-amber-300">
              {ar ? "الحساب والخريطة والمنشورات" : "Account, map & posts"}
            </p>
            <p className="mt-2 text-3xl font-black text-white" dir="ltr">{BASIC_PLAN_FREE ? (ar ? "مجاناً" : "Free") : "$10"}</p>
            <p className="mt-1 text-xs text-white/40">
              {BASIC_PLAN_FREE ? (ar ? "طوال الوقت" : "Always free") : (ar ? "لمدة شهر واحد" : "For 1 month")}
            </p>
          </div>
          {isDoctor && (
            <button
              type="button"
              disabled={!!busyTier || blockBasic}
              onClick={() => choose("basic_monthly")}
              className="mt-4 flex w-full items-center justify-center gap-1.5 rounded-xl bg-amber-500 py-2.5 text-xs font-bold text-slate-950 hover:bg-amber-400 transition disabled:opacity-60"
            >
              {busyTier === "basic_monthly" ? (
                <Loader2 size={14} className="animate-spin" />
              ) : sentTier === "basic_monthly" ? (
                <Check size={14} />
              ) : onlinePaymentEnabled ? (
                <CreditCard size={14} />
              ) : (
                <Send size={14} />
              )}
              {BASIC_PLAN_FREE
                ? (ar ? "مفعّلة مجاناً" : "Included free")
                : sentTier === "basic_monthly"
                ? ar ? "تم إرسال الطلب ✓" : "Request sent ✓"
                : onlinePaymentEnabled
                  ? ar ? "اشترك وادفع الآن" : "Pay & subscribe"
                  : ar ? "طلب تفعيل الأساسية" : "Request Basic"}
            </button>
          )}
        </div>

        {/* Monthly */}
        <div className="rounded-2xl border border-white/10 bg-white/3 p-5 flex flex-col justify-between">
          <div>
            <p className="text-xs font-semibold text-white/45">
              {ar ? "اشتراك شهري — عيادة" : "Monthly — Clinic"}
            </p>
            <p className="mt-2 text-3xl font-black text-white" dir="ltr">{formatUsd(pricing.monthlyPrice)}</p>
            <p className="mt-1 text-xs text-white/40">{ar ? "يُدفع كل شهر" : "Billed every month"}</p>
          </div>
          {isDoctor && (
            <button
              type="button"
              disabled={!!busyTier || blockFull}
              onClick={() => choose("full_monthly")}
              className="mt-4 flex w-full items-center justify-center gap-1.5 rounded-xl bg-white/10 border border-white/15 py-2.5 text-xs font-bold text-white hover:bg-white/16 transition disabled:opacity-60"
            >
              {busyTier === "full_monthly" ? (
                <Loader2 size={14} className="animate-spin" />
              ) : sentTier === "full_monthly" ? (
                <Check size={14} />
              ) : onlinePaymentEnabled ? (
                <CreditCard size={14} />
              ) : (
                <Send size={14} />
              )}
              {sentTier === "full_monthly"
                ? ar ? "تم إرسال الطلب ✓" : "Request sent ✓"
                : onlinePaymentEnabled
                  ? ar ? "اشترك وادفع الآن" : "Pay & subscribe"
                  : ar ? "طلب الاشتراك الشهري" : "Request Monthly"}
            </button>
          )}
        </div>

        {/* Yearly */}
        <div className="rounded-2xl border border-indigo-500/40 bg-indigo-500/10 p-5 relative flex flex-col justify-between">
          <div>
            {yearlySave > 0 && (
              <span className="absolute top-3 end-3 rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                {ar ? `وفّر ${formatUsd(yearlySave)}` : `Save ${formatUsd(yearlySave)}`}
              </span>
            )}
            <p className="text-xs font-semibold text-indigo-300">
              {ar ? "اشتراك سنوي — عيادة" : "Yearly — Clinic"}
            </p>
            <p className="mt-2 text-3xl font-black text-white" dir="ltr">{formatUsd(pricing.yearlyPrice)}</p>
            <p className="mt-1 text-xs text-white/40">
              {ar ? "دفعة واحدة لمدة 12 شهراً" : "One payment for 12 months"}
              {yearlySave > 0 && (
                <span className="block mt-0.5 text-white/25 line-through" dir="ltr">
                  {formatUsd(yearlyFull)}
                </span>
              )}
            </p>
          </div>
          {isDoctor && (
            <button
              type="button"
              disabled={!!busyTier || blockFull}
              onClick={() => choose("full_yearly")}
              className="mt-4 flex w-full items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 py-2.5 text-xs font-bold text-white hover:opacity-95 transition disabled:opacity-60"
            >
              {busyTier === "full_yearly" ? (
                <Loader2 size={14} className="animate-spin" />
              ) : sentTier === "full_yearly" ? (
                <Check size={14} />
              ) : onlinePaymentEnabled ? (
                <CreditCard size={14} />
              ) : (
                <Send size={14} />
              )}
              {sentTier === "full_yearly"
                ? ar ? "تم إرسال الطلب ✓" : "Request sent ✓"
                : onlinePaymentEnabled
                  ? ar ? "اشترك وادفع الآن" : "Pay & subscribe"
                  : ar ? "طلب الاشتراك السنوي" : "Request Yearly"}
            </button>
          )}
        </div>
      </div>

      {onlinePaymentEnabled && isDoctor && (
        <p className="text-center text-[11px] text-emerald-300/80">
          {ar
            ? "دفع إلكتروني آمن عبر زين كاش • كي كارد • فيزا وماستركارد — يُفعَّل حسابك تلقائياً فور إتمام الدفع"
            : "Secure payment via ZainCash, QiCard, Visa & MasterCard — instant automatic activation"}
        </p>
      )}
      {error && (
        <div className="text-center space-y-2">
          <p className="text-xs text-amber-300">{error}</p>
          {failedTier && (
            <button
              type="button"
              disabled={!!busyTier}
              onClick={() => sendManualRequest(failedTier)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-400/35 bg-indigo-500/15 px-4 py-2 text-xs font-bold text-indigo-200 hover:bg-indigo-500/25 transition"
            >
              <Send size={13} />
              {ar ? "إرسال طلب تفعيل مباشر للإدارة" : "Send direct activation request"}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
