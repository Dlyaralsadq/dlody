"use client";

import { useState } from "react";
import { Share2, Copy, Check, ExternalLink, X, Send, MessageCircle } from "lucide-react";

export default function ShareDoctorProfileButton({
  doctorId,
  doctorName,
  locale,
  variant = "pill",
}: {
  doctorId: string;
  doctorName: string;
  locale: string;
  variant?: "pill" | "icon" | "card";
}) {
  const ar = locale === "ar";
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const path = `/${locale}/d/${doctorId}`;
  const getFullUrl = () =>
    typeof window !== "undefined" ? `${window.location.origin}${path}` : `https://tabibee.com${path}`;

  async function copyUrl() {
    try {
      await navigator.clipboard.writeText(getFullUrl());
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2400);
    } catch {
      /* ignore */
    }
  }

  async function nativeShare() {
    const url = getFullUrl();
    try {
      if (typeof navigator !== "undefined" && navigator.share) {
        await navigator.share({
          title: doctorName,
          text: ar ? `الملف الشخصي وحجز المواعيد — ${doctorName}` : `${doctorName} — Profile & Appointments`,
          url,
        });
      } else {
        await copyUrl();
      }
    } catch {
      /* dismissed */
    }
  }

  const fullUrl = typeof window !== "undefined" ? `${window.location.origin}${path}` : `https://tabibee.com${path}`;
  const shareText = ar ? `تابع واحجز موعدك لدى ${doctorName} على منصة طبيبي:` : `Follow & book with ${doctorName} on Tabibee:`;
  const encodedUrl = encodeURIComponent(fullUrl);
  const encodedMsg = encodeURIComponent(`${shareText}\n${fullUrl}`);

  const trigger =
    variant === "icon" ? (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="shrink-0 flex h-9 w-9 items-center justify-center rounded-full border border-white/10 text-white/70 hover:text-white hover:bg-white/8 transition"
        title={ar ? "مشاركة الملف الشخصي" : "Share profile"}
        aria-label={ar ? "مشاركة الملف الشخصي" : "Share profile"}
      >
        <Share2 size={16} />
      </button>
    ) : variant === "card" ? (
      <div
        className="flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4"
        style={{
          background: "linear-gradient(135deg, rgba(99,102,241,0.12), rgba(139,92,246,0.06))",
          border: "1px solid rgba(99,102,241,0.28)",
        }}
      >
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold" style={{ color: "var(--text-1)" }}>
            {ar ? "رابط ملفك الشخصي لمنصات التواصل" : "Your public link for social media"}
          </p>
          <p className="text-[11px] mt-0.5 truncate" style={{ color: "var(--text-3)" }}>
            {ar
              ? "ضعه في البايو على إنستغرام أو تيك توك أو فيسبوك أو واتساب"
              : "Paste in your Instagram, TikTok, Facebook, or WhatsApp bio"}
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={copyUrl}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-indigo-500 transition"
          >
            {copied ? <Check size={13} /> : <Copy size={13} />}
            {copied ? (ar ? "تم النسخ" : "Copied") : (ar ? "نسخ الرابط" : "Copy link")}
          </button>
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="inline-flex items-center justify-center h-8 w-8 rounded-xl border border-indigo-400/30 text-indigo-300 hover:bg-indigo-500/15 transition"
            title={ar ? "خيارات المشاركة" : "Share options"}
          >
            <Share2 size={14} />
          </button>
        </div>
      </div>
    ) : (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-500/30 bg-indigo-500/12 px-3 py-2 text-xs font-semibold text-indigo-300 hover:bg-indigo-500/20 transition"
      >
        <Share2 size={13} />
        {ar ? "مشاركة الرابط" : "Share link"}
      </button>
    );

  return (
    <>
      {trigger}

      {open && (
        <div className="fixed inset-0 z-[9500] flex items-end sm:items-center justify-center" dir={ar ? "rtl" : "ltr"}>
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setOpen(false)} />

          <div
            className="relative z-10 w-full sm:max-w-md sm:mx-4 rounded-t-3xl sm:rounded-3xl p-5 space-y-4"
            style={{ background: "var(--bg-card-raised, #131726)", border: "1px solid var(--border)" }}
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold" style={{ color: "var(--text-1)" }}>
                  {ar ? "مشاركة الملف الشخصي" : "Share profile"}
                </h3>
                <p className="text-xs mt-0.5" style={{ color: "var(--text-3)" }}>
                  {ar
                    ? "أضف الرابط في بايو إنستغرام، تيك توك، فيسبوك أو أرسله عبر واتساب"
                    : "Add to your Instagram, TikTok, or Facebook bio, or share directly"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-white/8 transition"
                style={{ color: "var(--text-3)" }}
              >
                <X size={16} />
              </button>
            </div>

            {/* URL box */}
            <div
              className="flex items-center gap-2 rounded-2xl p-2.5"
              style={{ background: "var(--bg-input)", border: "1px solid var(--border)" }}
            >
              <span dir="ltr" className="flex-1 truncate px-2 text-xs font-mono" style={{ color: "var(--text-2)" }}>
                {fullUrl}
              </span>
              <button
                type="button"
                onClick={copyUrl}
                className={`shrink-0 inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold text-white transition ${
                  copied ? "bg-emerald-600" : "bg-indigo-600 hover:bg-indigo-500"
                }`}
              >
                {copied ? <Check size={13} /> : <Copy size={13} />}
                {copied ? (ar ? "تم النسخ ✓" : "Copied ✓") : (ar ? "نسخ" : "Copy")}
              </button>
            </div>

            {/* Social quick-share grid */}
            <div className="grid grid-cols-2 gap-2.5">
              <a
                href={`https://wa.me/?text=${encodedMsg}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 py-2.5 text-xs font-bold text-emerald-300 hover:bg-emerald-500/18 transition"
              >
                <MessageCircle size={14} />
                {ar ? "واتساب" : "WhatsApp"}
              </a>
              <a
                href={`https://t.me/share/url?url=${encodedUrl}&text=${encodeURIComponent(shareText)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 rounded-2xl border border-sky-500/30 bg-sky-500/10 py-2.5 text-xs font-bold text-sky-300 hover:bg-sky-500/18 transition"
              >
                <Send size={14} />
                {ar ? "تيليغرام" : "Telegram"}
              </a>
              <a
                href={`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 rounded-2xl border border-blue-500/30 bg-blue-500/10 py-2.5 text-xs font-bold text-blue-300 hover:bg-blue-500/18 transition"
              >
                Facebook
              </a>
              <button
                type="button"
                onClick={nativeShare}
                className="flex items-center justify-center gap-2 rounded-2xl py-2.5 text-xs font-bold transition hover:bg-white/8"
                style={{ border: "1px solid var(--border)", color: "var(--text-1)" }}
              >
                <Share2 size={14} />
                {ar ? "تطبيقات أخرى" : "More apps"}
              </button>
            </div>

            <a
              href={path}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold text-indigo-400 hover:text-indigo-300 transition"
            >
              <ExternalLink size={13} />
              {ar ? "معاينة الصفحة العامة كما يراها المتابعون" : "Preview public profile page"}
            </a>
          </div>
        </div>
      )}
    </>
  );
}
