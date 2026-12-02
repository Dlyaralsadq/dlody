"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { AtSign, Lock, Eye, EyeOff, ArrowRight } from "lucide-react";
import { patientLoginAction } from "@/app/actions/patientAuth";

export default function PatientLoginForm({ locale }: { locale: string }) {
  const ar = locale === "ar";
  const router = useRouter();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPwd, setShowPwd] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const fd = new FormData(e.currentTarget);
      fd.set("locale", locale);
      const result = await patientLoginAction(fd);

      if (result && result.success && "redirectTo" in result && result.redirectTo) {
        router.push(result.redirectTo);
        router.refresh();
        return;
      }

      if (result && !result.success) {
        const errMap: Record<string, string> = {
          email_or_username_only: ar
            ? "سجّل الدخول بالبريد الإلكتروني أو باسم المستخدم (بعد تأكيد البريد)"
            : "Sign in with your email or username (once email is verified)",
          email_unverified_for_username: ar
            ? "يجب تأكيد بريدك الإلكتروني أولاً لتسجيل الدخول باسم المستخدم — سجّل الدخول ببريدك الإلكتروني لتأكيده"
            : "Confirm your email first to sign in with your username",
          staff_account: ar
            ? "هذا حساب طبيب/عيادة — يرجى تسجيل الدخول من بوابة الأطباء"
            : "This is a clinic/doctor account — please use Doctor Sign In",
          rate_limited: ar
            ? "محاولات كثيرة. انتظر ربع ساعة ثم أعد المحاولة"
            : "Too many attempts. Wait 15 minutes and try again",
        };
        setError(
          errMap[result.error ?? ""] ??
            (ar
              ? "البريد الإلكتروني / اسم المستخدم أو كلمة المرور غير صحيحة"
              : "Invalid email/username or password")
        );
        setLoading(false);
      }
    } catch {
      setError(ar ? "فشل الاتصال — أعد المحاولة" : "Connection failed — try again");
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <div className="rounded-xl border border-rose-500/20 bg-rose-500/10 px-4 py-3 text-xs text-rose-400">
          {error}
        </div>
      )}

      <div className="space-y-1.5">
        <label className="form-label">
          {ar ? "البريد الإلكتروني أو اسم المستخدم" : "Email or Username"}
        </label>
        <div className="relative">
          <AtSign className="absolute inset-y-0 start-3.5 my-auto h-4 w-4 text-white/25" />
          <input
            name="identifier"
            type="text"
            required
            dir="ltr"
            autoComplete="username"
            className="form-input ps-10 pe-4"
            placeholder="name@gmail.com / username"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <label className="form-label !mb-0">{ar ? "كلمة المرور" : "Password"}</label>
          <Link href={`/${locale}/forgot-password`} className="text-xs text-cyan-400 hover:underline font-semibold">
            {ar ? "نسيت كلمة المرور؟" : "Forgot password?"}
          </Link>
        </div>
        <div className="relative">
          <Lock className="absolute inset-y-0 start-3.5 my-auto h-4 w-4 text-white/25" />
          <input
            name="password"
            type={showPwd ? "text" : "password"}
            required
            autoComplete="current-password"
            className="form-input ps-10 pe-10"
            placeholder="••••••••"
          />
          <button
            type="button"
            onClick={() => setShowPwd(!showPwd)}
            className="absolute inset-y-0 end-3 my-auto text-white/25 hover:text-white/60"
          >
            {showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
      </div>

      <button
        type="submit"
        disabled={loading}
        className="w-full flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-sky-600 to-emerald-600 py-3 text-sm font-bold text-white shadow-lg disabled:opacity-50"
      >
        {loading ? (
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
        ) : (
          <>
            {ar ? "دخول" : "Sign in"}
            <ArrowRight className="h-4 w-4 rtl:rotate-180" />
          </>
        )}
      </button>
    </form>
  );
}
