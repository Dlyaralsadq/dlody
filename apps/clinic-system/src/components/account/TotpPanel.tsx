"use client";

import { useEffect, useState } from "react";
import { ShieldCheck } from "lucide-react";
import { beginTotp, confirmTotp, disableTotp, getTotpStatus } from "@/app/actions/totp";

export default function TotpPanel({ locale }: { locale: string }) {
  const ar = locale === "ar";
  const [enabled, setEnabled] = useState(false);
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [secret, setSecret] = useState("");
  const [qr, setQr] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void getTotpStatus().then((status) => setEnabled(status.enabled));
  }, []);

  async function start() {
    setError("");
    setBusy(true);
    const result = await beginTotp(password);
    setBusy(false);
    if (!result.success) {
      const code = "error" in result ? result.error : "";
      setError(code === "bad_password" ? (ar ? "كلمة السر الحالية غير صحيحة" : "Current password is incorrect") : (ar ? "تعذر البدء" : "Could not start"));
      return;
    }
    setSecret(result.secret);
    setQr(result.qrDataUrl);
  }

  async function confirm() {
    setError("");
    setBusy(true);
    const result = await confirmTotp(code);
    setBusy(false);
    if (!result.success) {
      setError(ar ? "الرمز غير صحيح" : "That code is not correct");
      return;
    }
    setEnabled(true);
    setSecret("");
    setQr("");
    setCode("");
    setPassword("");
  }

  async function turnOff() {
    setError("");
    setBusy(true);
    const result = await disableTotp(password, code);
    setBusy(false);
    if (!result.success) {
      setError(ar ? "كلمة السر أو الرمز غير صحيح" : "Password or code is incorrect");
      return;
    }
    setEnabled(false);
    setCode("");
    setPassword("");
  }

  return (
    <section className="rounded-2xl border border-white/10 bg-white/5 p-4 space-y-3">
      <div className="flex items-center gap-2">
        <ShieldCheck className="h-4 w-4 text-indigo-300" />
        <h2 className="text-sm font-bold text-white">{ar ? "التحقق بخطوتين" : "Two-step sign-in"}</h2>
      </div>
      <p className="text-xs leading-relaxed text-slate-300">
        {ar
          ? "اختياري. بعد التفعيل، الدخول يطلب رمزاً من تطبيق المصادقة بالإضافة إلى كلمة السر. الحسابات التي لم تفعّله تدخل كما هي."
          : "Optional. After you turn it on, sign-in asks for an authenticator code as well as the password. Accounts that leave it off sign in as they do now."}
      </p>
      {error && <p className="text-xs text-rose-300">{error}</p>}
      {enabled ? (
        <div className="space-y-2">
          <p className="text-xs font-semibold text-emerald-300">{ar ? "مفعّل على هذا الحساب" : "On for this account"}</p>
          <input
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder={ar ? "كلمة السر الحالية" : "Current password"}
            className="form-input"
            autoComplete="current-password"
          />
          <input
            value={code}
            onChange={(event) => setCode(event.target.value)}
            inputMode="numeric"
            placeholder={ar ? "رمز التطبيق" : "App code"}
            className="form-input"
            autoComplete="one-time-code"
          />
          <button type="button" disabled={busy} onClick={() => void turnOff()} className="rounded-xl bg-white/10 px-3 py-2 text-xs font-bold text-white disabled:opacity-50">
            {ar ? "إيقاف التحقق بخطوتين" : "Turn off two-step sign-in"}
          </button>
        </div>
      ) : qr ? (
        <div className="space-y-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={qr} alt="" className="h-40 w-40 rounded-xl bg-white p-2" />
          <p className="break-all text-[11px] text-slate-400" dir="ltr">{secret}</p>
          <input
            value={code}
            onChange={(event) => setCode(event.target.value)}
            inputMode="numeric"
            placeholder={ar ? "الرمز من التطبيق للتأكيد" : "Code from the app to confirm"}
            className="form-input"
            autoComplete="one-time-code"
          />
          <button type="button" disabled={busy} onClick={() => void confirm()} className="rounded-xl bg-indigo-600 px-3 py-2 text-xs font-bold text-white disabled:opacity-50">
            {ar ? "تأكيد التفعيل" : "Confirm"}
          </button>
        </div>
      ) : (
        <div className="space-y-2">
          <input
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder={ar ? "كلمة السر الحالية" : "Current password"}
            className="form-input"
            autoComplete="current-password"
          />
          <button type="button" disabled={busy || password.length < 1} onClick={() => void start()} className="rounded-xl bg-indigo-600 px-3 py-2 text-xs font-bold text-white disabled:opacity-50">
            {ar ? "بدء التفعيل" : "Start setup"}
          </button>
        </div>
      )}
    </section>
  );
}
