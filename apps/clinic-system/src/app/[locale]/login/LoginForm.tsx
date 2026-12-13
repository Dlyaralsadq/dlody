"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import Link from "next/link";

import { loginAction } from "@/app/actions/auth";

import { Eye, EyeOff, Lock, AtSign, ArrowRight } from "lucide-react";

import Alert from "@/components/ui/Alert";

import Button from "@/components/ui/Button";



export default function LoginForm({ locale }: { locale: string }) {
  const router = useRouter();

  const [error, setError] = useState("");

  const [loading, setLoading] = useState(false);

  const [showPwd, setShowPwd] = useState(false);
  const [ticket, setTicket] = useState("");

  const ar = locale === "ar";



  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {

    e.preventDefault();

    setError("");

    setLoading(true);



    try {

      const formData = new FormData(e.currentTarget);

      formData.set("locale", locale);
      if (ticket) formData.set("ticket", ticket);

      const result = await loginAction(formData);

      if (result && !result.success && result.error === "totp_required" && result.ticket) {
        setTicket(result.ticket);
        setError(ar ? "أدخل رمز التحقق من تطبيق المصادقة" : "Enter the code from your authenticator app");
        setLoading(false);
        return;
      }

      if (result && result.success && "redirectTo" in result && result.redirectTo) {
        router.push(result.redirectTo);
        router.refresh();
        return;
      }

      if (result && !result.success) {

        const errMap: Record<string, string> = {

          invalid_credentials: ar

            ? "البريد الإلكتروني / اسم المستخدم أو كلمة المرور غير صحيحة"

            : "Invalid email/username or password",

          email_or_username_only: ar

            ? "سجّل الدخول بالبريد الإلكتروني أو باسم المستخدم (بعد تأكيد البريد)"

            : "Sign in with your email or username (once email is verified)",

          email_unverified_for_username: ar

            ? "يجب تأكيد بريدك الإلكتروني أولاً لتسجيل الدخول باسم المستخدم — سجّل الدخول ببريدك الإلكتروني لتأكيده"

            : "Confirm your email first to sign in by username — sign in with your email address",

          suspended: ar ? "الحساب موقوف — تواصل مع الإدارة" : "Account suspended — contact admin",

          account_incomplete: ar ? "الحساب غير مكتمل — تواصل مع الإدارة" : "Account incomplete — contact admin",
          rate_limited: ar
            ? "محاولات كثيرة. انتظر ربع ساعة ثم أعد المحاولة"
            : "Too many attempts. Wait 15 minutes and try again",
          totp_invalid: ar ? "رمز التحقق غير صحيح أو انتهت مهلته" : "The verification code is wrong or expired",

        };

        setError(errMap[result.error ?? ""] ?? (ar ? "فشل تسجيل الدخول" : "Login failed"));

        setLoading(false);

      }

    } catch {

      setError(ar ? "فشل الاتصال — أعد المحاولة" : "Connection failed — try again");

      setLoading(false);

    }

  };



  return (

    <form onSubmit={handleSubmit} className="space-y-4">

      {error && <Alert variant="error">{error}</Alert>}



      <div className="space-y-1">

        <label className="form-label">{ar ? "البريد الإلكتروني أو اسم المستخدم" : "Email or Username"}</label>

        <div className="relative">

          <AtSign className="form-input-icon" />

          <input

            name="username"

            type="text"

            required

            autoComplete="username"

            dir="ltr"

            className="form-input form-input-with-icon"

            placeholder="name@gmail.com / dr.ahmed"

          />

        </div>

      </div>



      <div className="space-y-1">

        <div className="flex items-center justify-between">

          <label className="form-label !mb-0">{ar ? "كلمة المرور" : "Password"}</label>

          <Link href={`/${locale}/forgot-password`} className="text-xs text-indigo-400 hover:underline font-medium">

            {ar ? "نسيت كلمة المرور؟" : "Forgot password?"}

          </Link>

        </div>

        <div className="relative">

          <Lock className="form-input-icon" />

          <input

            name="password"

            type={showPwd ? "text" : "password"}

            required

            autoComplete="current-password"

            className="form-input form-input-with-icon pe-10"

            placeholder="••••••••"

          />

          <button

            type="button"

            onClick={() => setShowPwd(!showPwd)}

            className="absolute inset-y-0 end-3 my-auto text-app-3 hover:text-app-1 transition-colors"

          >

            {showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}

          </button>

        </div>

      </div>



      {ticket && (
        <div className="space-y-1">
          <label className="form-label">{ar ? "رمز التحقق" : "Verification code"}</label>
          <input
            name="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            required
            className="form-input"
            placeholder="123456"
          />
        </div>
      )}

      <Button type="submit" loading={loading} fullWidth className="mt-2">

        {ar ? "تسجيل الدخول" : "Sign In"}

        {!loading && <ArrowRight className="h-4 w-4 rtl:rotate-180" />}

      </Button>

    </form>

  );

}

