"use client";

import { Check, Circle } from "lucide-react";
import { passwordChecks, passwordStrength } from "@/lib/passwordPolicy";

/** Live hint under a "new password" field: strength bar plus the three rules. */
export default function PasswordStrength({ password, ar }: { password: string; ar: boolean }) {
  const level = passwordStrength(password);
  const checks = passwordChecks(password);
  const label = level === 0 ? "" : level === 1 ? (ar ? "ضعيفة" : "Weak") : level === 2 ? (ar ? "مقبولة" : "Good") : ar ? "قوية" : "Strong";
  const color = level === 1 ? "#ef4444" : level === 2 ? "#f59e0b" : "#10b981";
  const rules: Array<[boolean, string]> = [
    [checks.length, ar ? "8 أحرف على الأقل" : "At least 8 characters"],
    [checks.upper, ar ? "حرف إنجليزي كبير واحد على الأقل (A-Z)" : "One capital letter (A-Z)"],
    [checks.digit, ar ? "رقم واحد على الأقل (0-9)" : "One number (0-9)"],
    [checks.english && password.length > 0, ar ? "أحرف إنجليزية فقط (بدون عربي)" : "English characters only"],
  ];
  return (
    <div className="mt-2 space-y-1.5" aria-live="polite">
      <div className="flex items-center gap-2">
        <div className="flex flex-1 gap-1">
          {[1, 2, 3].map((n) => (
            <span key={n} className="h-1.5 flex-1 rounded-full" style={{ background: level >= n ? color : "rgba(148,163,184,0.25)" }} />
          ))}
        </div>
        <span className="min-w-12 text-[11px] font-bold" style={{ color: level ? color : "#94a3b8" }}>{label}</span>
      </div>
      <ul className="space-y-0.5 text-[11px]">
        {rules.map(([ok, text]) => (
          <li key={text} className="flex items-center gap-1.5" style={{ color: ok ? "#10b981" : "#94a3b8" }}>
            {ok ? <Check size={11} /> : <Circle size={9} />}
            {text}
          </li>
        ))}
      </ul>
    </div>
  );
}
