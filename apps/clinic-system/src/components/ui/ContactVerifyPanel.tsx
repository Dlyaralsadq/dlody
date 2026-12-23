"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Mail, Phone, MessageSquare, CheckCircle2, AtSign, Lock } from "lucide-react";
import {
  requestContactVerification,
  confirmContactVerification,
  type ContactVerifyPurpose,
} from "@/app/actions/contactVerification";
import { updateAccountUsername } from "@/app/actions/register";

type Step = "idle" | "code" | "done";

export default function ContactVerifyPanel({
  locale,
  initialEmail,
  initialPhone,
  initialUsername,
  emailVerified,
  phoneVerified,
  emailCodeSent = false,
  emailOnly = false,
  refreshOnEmailVerified = false,
}: {
  locale: string;
  initialEmail?: string | null;
  initialPhone?: string | null;
  initialUsername?: string | null;
  emailVerified: boolean;
  phoneVerified: boolean;
  emailCodeSent?: boolean;
  /** Hide phone confirmation. Used before the account opens. */
  emailOnly?: boolean;
  /** Reload so the server can send the person to the username step. */
  refreshOnEmailVerified?: boolean;
}) {
  const ar = locale === "ar";
  const router = useRouter();
  const [email, setEmail] = useState(initialEmail ?? "");
  const [phone, setPhone] = useState(initialPhone ?? "");
  const [emailDone, setEmailDone] = useState(emailVerified);
  const [phoneDone, setPhoneDone] = useState(phoneVerified);
  const [username, setUsername] = useState(initialUsername ?? "");
  const [savedUsername, setSavedUsername] = useState(initialUsername ?? "");
  const [savingUser, setSavingUser] = useState(false);
  const [userError, setUserError] = useState("");
  const [userSavedMsg, setUserSavedMsg] = useState(false);

  async function saveUsername() {
    setUserError("");
    setUserSavedMsg(false);
    setSavingUser(true);
    try {
      const r = await updateAccountUsername(username, locale);
      if (!r.success) {
        const errMap: Record<string, string> = {
          invalid_username: ar
            ? "استخدم 3 إلى 24 حرفاً/رقماً (يبدأ بحرف إنجليزي)"
            : "Use 3–24 letters/digits starting with an English letter",
          username_taken: ar
            ? "اسم المستخدم محجوز مسبقاً — اختر اسماً آخر"
            : "Username is already taken",
          email_unverified: ar
            ? "يجب تأكيد بريدك الإلكتروني أولاً"
            : "Confirm your email first",
        };
        setUserError(errMap[r.error ?? ""] ?? (ar ? "تعذر حفظ اسم المستخدم" : "Could not save username"));
        return;
      }
      setSavedUsername(r.username ?? username.trim().replace(/^@/, ""));
      setUsername(r.username ?? username.trim().replace(/^@/, ""));
      setUserSavedMsg(true);
      router.refresh();
    } finally {
      setSavingUser(false);
    }
  }

  return (
    <div className="space-y-4">
      {!emailOnly && (
      <VerifyBlock
        locale={locale}
        purpose="phone"
        title={ar ? "تأكيد رقم الهاتف" : "Confirm phone"}
        hint={
          ar
            ? "سنرسل رمز تأكيد عبر رسالة واتساب إلى رقمك"
            : "We'll send a verification code to your number on WhatsApp"
        }
        value={phone}
        onValueChange={setPhone}
        verified={phoneDone}
        onVerified={() => setPhoneDone(true)}
        inputType="tel"
        placeholder="07XXXXXXXXX"
        Icon={Phone}
        channelIcon={MessageSquare}
      />
      )}
      <VerifyBlock
        locale={locale}
        purpose="email"
        title={ar ? "تأكيد البريد الإلكتروني" : "Verify email"}
        hint={
          ar
            ? "سنرسل رمز تأكيد من 6 أرقام إلى هذا البريد، صالح لمدة 10 دقائق"
            : "We'll email a 6-digit code to this address, valid for 10 minutes"
        }
        value={email}
        onValueChange={setEmail}
        verified={emailDone}
        onVerified={(redirectTo) => {
          setEmailDone(true);
          if (refreshOnEmailVerified) {
            window.location.assign(redirectTo || `/${locale}/choose-username`);
          }
        }}
        inputType="email"
        placeholder="name@gmail.com"
        startAtCode={emailCodeSent}
        Icon={Mail}
        channelIcon={Mail}
      />

      {/* Username Login Block — Unlocks automatically once email is verified */}
      {!emailOnly && (
        <div className="rounded-2xl border border-white/8 bg-white/3 p-4 space-y-3">
          <div className="flex items-start gap-2.5">
            {emailDone ? (
              <AtSign className="h-4 w-4 text-sky-400 shrink-0 mt-0.5" />
            ) : (
              <Lock className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
            )}
            <div className="flex-1">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <p className="text-sm font-semibold text-white">
                  {ar ? "اسم المستخدم لتسجيل الدخول" : "Sign-In Username"}
                </p>
                {emailDone && savedUsername && (
                  <span className="rounded-full bg-emerald-500/12 border border-emerald-500/25 px-2.5 py-0.5 text-[11px] font-bold text-emerald-400" dir="ltr">
                    @{savedUsername}
                  </span>
                )}
              </div>
              <p className="text-xs text-white/45 mt-0.5">
                {emailDone
                  ? ar
                    ? "بريدك الإلكتروني مؤكد — يمكنك الآن تسجيل الدخول إما باسم المستخدم هذا أو ببريدك الإلكتروني."
                    : "Your email is verified — you can sign in using either this username or your email."
                  : ar
                    ? "أكّد بريدك الإلكتروني أعلاه أولاً لتفعيل تسجيل الدخول عن طريق اسم المستخدم."
                    : "Confirm your email above first to unlock sign-in by username."}
              </p>
            </div>
          </div>

          {emailDone && (
            <>
              {userError && (
                <div className="rounded-xl border border-rose-500/20 bg-rose-500/10 px-3 py-2 text-xs text-rose-400">
                  {userError}
                </div>
              )}
              {userSavedMsg && (
                <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-400">
                  {ar
                    ? `تم حفظ اسم المستخدم (@${savedUsername}) — يمكنك تسجيل الدخول به الآن`
                    : `Saved (@${savedUsername}) — you can sign in with it anytime`}
                </div>
              )}
              <div className="flex flex-col sm:flex-row gap-2">
                <div className="relative flex-1">
                  <AtSign className="absolute inset-y-0 start-3.5 my-auto h-4 w-4 text-white/25" />
                  <input
                    type="text"
                    dir="ltr"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="form-input ps-10 pe-4"
                    placeholder="dr.ahmed"
                  />
                </div>
                <button
                  type="button"
                  disabled={savingUser || username.trim().replace(/^@/, "").length < 3 || username.trim().replace(/^@/, "") === savedUsername}
                  onClick={saveUsername}
                  className="rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold px-5 py-2.5 disabled:opacity-45 transition-colors shrink-0"
                >
                  {savingUser ? "…" : ar ? "حفظ اسم المستخدم" : "Save Username"}
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}

function VerifyBlock({
  locale,
  purpose,
  title,
  hint,
  value,
  onValueChange,
  verified,
  onVerified,
  inputType,
  placeholder,
  Icon,
  channelIcon: ChannelIcon,
  startAtCode = false,
}: {
  locale: string;
  purpose: ContactVerifyPurpose;
  title: string;
  hint: string;
  value: string;
  onValueChange: (v: string) => void;
  verified: boolean;
  onVerified: (redirectTo?: string) => void;
  inputType: "email" | "tel";
  placeholder: string;
  Icon: typeof Mail;
  channelIcon: typeof Mail;
  startAtCode?: boolean;
}) {
  const ar = locale === "ar";
  const [step, setStep] = useState<Step>(verified ? "done" : startAtCode ? "code" : "idle");
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [devCode, setDevCode] = useState<{ code: string; reason: string } | null>(null);
  const [hintDest, setHintDest] = useState("");

  const errMap: Record<string, string> = {
    unauthorized: ar ? "يجب تسجيل الدخول أولاً" : "Please sign in first",
    rate_limited: ar ? "طلبات كثيرة — حاول لاحقاً" : "Too many requests — try later",
    email_required: ar ? "أدخل بريداً صالحاً" : "Enter a valid email",
    unreal_email: ar ? "هذا البريد غير حقيقي أو لا يستقبل الرسائل" : "This email is not a real inbox",
    email_check_failed: ar ? "تعذر التحقق من نطاق البريد. حاول مرة أخرى" : "Could not check this email domain. Try again",
    phone_required: ar ? "أدخل رقماً صالحاً" : "Enter a valid phone number",
    delivery_failed: ar
      ? "تعذر إرسال الرمز. حاول لاحقاً"
      : "Could not send the code. Try again later",
    email_taken: ar ? "البريد مستخدم مسبقاً" : "Email already in use",
    phone_taken: ar ? "الرقم مستخدم مسبقاً" : "Phone already in use",
    invalid_code: ar ? "رمز غير صحيح أو منتهٍ" : "Invalid or expired code",
    too_many_attempts: ar ? "محاولات كثيرة — اطلب رمزاً جديداً" : "Too many attempts — request a new code",
  };

  async function sendCode() {
    setError("");
    setLoading(true);
    try {
      const r = await requestContactVerification(purpose, locale, value.trim() || undefined);
      if (!r.success) {
        setError(errMap[r.error ?? ""] ?? (ar ? "تعذر الإرسال" : "Could not send"));
        return;
      }
      setHintDest(r.destinationHint ?? "");
      setDevCode(r.devCode ? { code: r.devCode, reason: r.devReason ?? "" } : null);
      setStep("code");
    } finally {
      setLoading(false);
    }
  }

  async function confirm() {
    setError("");
    setLoading(true);
    try {
      const r = await confirmContactVerification(purpose, code, locale);
      if (!r.success) {
        setError(errMap[r.error ?? ""] ?? (ar ? "رمز غير صحيح" : "Invalid code"));
        return;
      }
      setStep("done");
      onVerified(r.redirectTo);
    } catch {
      setError(ar ? "تعذر التأكيد. حاول مرة أخرى" : "Could not confirm. Try again");
    } finally {
      setLoading(false);
    }
  }

  if (step === "done" || verified) {
    return (
      <div className="rounded-2xl border border-emerald-500/25 bg-emerald-500/8 p-4 flex items-start gap-3">
        <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0 mt-0.5" />
        <div>
          <p className="text-sm font-semibold text-emerald-300">{title}</p>
          <p className="text-xs text-emerald-400/80 mt-0.5">
            {ar ? "تم التأكيد بنجاح" : "Verified successfully"}
            {value ? ` · ${value}` : ""}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-white/8 bg-white/3 p-4 space-y-3">
      <div className="flex items-start gap-2">
        <ChannelIcon className="h-4 w-4 text-indigo-400 shrink-0 mt-0.5" />
        <div>
          <p className="text-sm font-semibold text-white">{title}</p>
          <p className="text-xs text-white/40 mt-0.5">{hint}</p>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-500/20 bg-rose-500/10 px-3 py-2 text-xs text-rose-400">
          {error}
        </div>
      )}

      {step === "idle" && (
        <>
          <div className="relative">
            <Icon className="absolute inset-y-0 start-3.5 my-auto h-4 w-4 text-white/25" />
            <input
              type={inputType}
              dir="ltr"
              value={value}
              onChange={(e) => onValueChange(e.target.value)}
              className="form-input ps-10 pe-4"
              placeholder={placeholder}
            />
          </div>
          <button
            type="button"
            disabled={loading || !value.trim()}
            onClick={sendCode}
            className="w-full rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold py-2.5 disabled:opacity-50 transition-colors"
          >
            {loading
              ? ar
                ? "جاري الإرسال…"
                : "Sending…"
              : purpose === "phone"
                ? ar
                  ? "إرسال رمز واتساب"
                  : "Send WhatsApp code"
                : ar
                  ? "إرسال رمز إلى البريد"
                  : "Email me a code"}
          </button>
        </>
      )}

      {step === "code" && (
        <>
          <p className="text-xs text-white/45">
            {purpose === "phone"
              ? ar
                ? `أدخل الرمز المرسل عبر واتساب إلى ${hintDest || "هاتفك"}`
                : `Enter the WhatsApp code sent to ${hintDest || "your phone"}`
              : ar
                ? `أدخل الرمز المرسل إلى ${hintDest || "بريدك"}`
                : `Enter the code sent to ${hintDest || "your email"}`}
          </p>
          {devCode && (
            <div className="rounded-xl border border-amber-500/25 bg-amber-500/10 px-3 py-2.5 text-xs text-amber-300 space-y-1.5">
              <p>{devCode.reason}</p>
              <p className="text-center text-xl font-black tracking-[0.35em] text-amber-200" dir="ltr">
                {devCode.code}
              </p>
            </div>
          )}
          <input
            type="text"
            inputMode="numeric"
            maxLength={6}
            dir="ltr"
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
            className="form-input text-center text-lg tracking-[0.4em] font-bold"
            placeholder="••••••"
          />
          <div className="flex gap-2">
            <button
              type="button"
              disabled={loading || code.length !== 6}
              onClick={confirm}
              className="flex-1 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold py-2.5 disabled:opacity-50"
            >
              {loading ? (ar ? "…" : "…") : ar ? "تأكيد" : "Confirm"}
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={sendCode}
              className="rounded-xl border border-white/10 px-3 text-xs text-white/50 hover:text-white/80"
            >
              {ar ? "إعادة إرسال" : "Resend"}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
