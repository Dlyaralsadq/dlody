"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import { User, Phone, Lock, Stethoscope, AlertCircle, Eye, EyeOff, MapPin } from "lucide-react";
import { arabicToEnglish } from "@/lib/transliterate";
import { beginDoctorApplication } from "@/app/actions/doctorLaunch";
import { isStrongPassword, weakPasswordMessage } from "@/lib/passwordPolicy";
import PasswordStrength from "@/components/account/PasswordStrength";

const MapPicker = dynamic(() => import("@/components/ui/MapPicker"), { ssr: false });

interface Specialty { id: string; name: string; nameAr: string; }

export default function DoctorRegisterForm({
  specialties,
  locale,
}: {
  specialties: Specialty[];
  locale: string;
}) {
  const ar = locale === "ar";
  const router = useRouter();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [pwdValue, setPwdValue] = useState("");
  const [nameAr, setNameAr] = useState("");
  const [nameEn, setNameEn] = useState("");
  const [showMap, setShowMap] = useState(true);
  const [mapData, setMapData] = useState<{ lat: number | null; lng: number | null; address: string }>({
    lat: null, lng: null, address: ""
  });

  function handleNameAr(v: string) {
    setNameAr(v);
    const eng = arabicToEnglish(v);
    if (eng) setNameEn(eng);
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    const form = e.currentTarget;
    e.preventDefault();
    setLoading(true);
    setError("");

    const fd = new FormData(form);
    const pwd = String(fd.get("password") ?? "");
    const pwd2 = String(fd.get("password2") ?? "");
    if (!isStrongPassword(pwd)) {
      setError(weakPasswordMessage(ar));
      setLoading(false);
      return;
    }
    if (pwd !== pwd2) {
      setError(ar ? "كلمتا المرور غير متطابقتين" : "Passwords do not match");
      setLoading(false);
      return;
    }
    if (!mapData.lat || !mapData.lng) {
      setError(ar ? "حدّد موقع العيادة على الخريطة" : "Place the clinic on the map");
      setLoading(false);
      return;
    }
    fd.set("lat", String(mapData.lat));
    fd.set("lng", String(mapData.lng));
    fd.set("address", mapData.address);
    fd.set("locale", locale);

    const result = await beginDoctorApplication(fd);
    if (result.success) {
      router.push(result.redirectTo ?? `/${locale}/verify-contact?sent=email`);
      return;
    }
    const msgs: Record<string, { ar: string; en: string }> = {
      phone_taken: { ar: "رقم الهاتف مسجّل مسبقاً", en: "Phone already registered" },
      email_required: { ar: "البريد الإلكتروني مطلوب", en: "Email is required" },
      email_taken: { ar: "البريد مسجّل مسبقاً", en: "Email already registered" },
      invalid_email: { ar: "بريد غير صالح", en: "Invalid email" },
      unreal_email: { ar: "هذا البريد غير حقيقي أو لا يستقبل الرسائل. استخدم بريدك الفعلي", en: "This email is not a real inbox. Use an address that can receive mail" },
      email_check_failed: { ar: "تعذر التحقق من نطاق البريد. حاول مرة أخرى", en: "Could not check this email domain. Try again" },
      invalid_phone: { ar: "رقم هاتف غير صالح", en: "Invalid phone" },
      invalid_specialty: { ar: "التخصص غير صحيح", en: "Invalid specialty" },
      password_mismatch: { ar: "كلمتا المرور غير متطابقتين", en: "Passwords do not match" },
      weak_password: { ar: weakPasswordMessage(true), en: weakPasswordMessage(false) },
      name_required: { ar: "اكتب الاسم الثلاثي", en: "Enter your full name" },
      map_required: { ar: "حدّد موقع العيادة على الخريطة", en: "Place the clinic on the map" },
      national_id_required: { ar: "أرفق صورة الهوية الشخصية", en: "Attach the national ID" },
      license_required: { ar: "أرفق صورة الترخيص أو هوية النقابة", en: "Attach the medical license" },
      file_type: { ar: "الملف يجب أن يكون صورة أو PDF", en: "Use an image or PDF" },
      file_size: { ar: "حجم الملف أكبر من 8 ميغابايت", en: "File is larger than 8 MB" },
      file_failed: { ar: "تعذر حفظ الوثائق. حاول مرة أخرى", en: "Could not store the documents. Try again" },
      save_failed: { ar: "تعذر حفظ الطلب. حاول مرة أخرى", en: "Could not save the application. Try again" },
    };
    setError((msgs[result.error ?? ""] ?? { ar: "حدث خطأ، حاول مجدداً", en: "An error occurred" })[ar ? "ar" : "en"]);
    setLoading(false);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-500/20 bg-rose-500/10 px-4 py-3 text-sm text-rose-400">
          <AlertCircle size={15} className="shrink-0" />
          {error}
        </div>
      )}

      {/* Names */}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="form-label">{ar ? "الاسم بالعربي *" : "Arabic name *"}</label>
          <div className="relative">
            <input
              name="nameAr" required dir="rtl"
              value={nameAr}
              onChange={(e) => handleNameAr(e.target.value)}
              placeholder="د. أحمد محمد"
              className="w-full rounded-xl border border-white/10 bg-[#0c1121] ps-4 pe-9 py-2.5 text-sm text-white placeholder:text-white/20 focus:outline-none focus:border-indigo-500/50"
            />
            <User size={13} className="pointer-events-none absolute end-3 top-1/2 -translate-y-1/2 text-white/25" />
          </div>
        </div>
        <div>
          <label className="form-label">{ar ? "الاسم بالإنجليزي" : "English name"}</label>
          <div className="relative">
            <input
              name="name" dir="ltr"
              value={nameEn}
              onChange={(e) => setNameEn(e.target.value)}
              placeholder="Dr. Ahmed Mohammed"
              className="w-full rounded-xl border border-white/10 bg-[#0c1121] ps-4 pe-9 py-2.5 text-sm text-white placeholder:text-white/20 focus:outline-none focus:border-indigo-500/50"
            />
            <User size={13} className="pointer-events-none absolute end-3 top-1/2 -translate-y-1/2 text-white/25" />
          </div>
        </div>
      </div>

      {/* Specialty */}
      <div>
        <label className="form-label">{ar ? "التخصص *" : "Specialty *"}</label>
        <div className="relative">
          <select
            name="specialtyId" required
            className="w-full appearance-none rounded-xl border border-white/10 bg-[#0c1121] ps-4 pe-9 py-2.5 text-sm text-white focus:outline-none focus:border-indigo-500/50"
          >
            <option value="">{ar ? "اختر التخصص" : "Choose specialty"}</option>
            {specialties.map((s) => (
              <option key={s.id} value={s.id}>{ar ? s.nameAr : s.name}</option>
            ))}
          </select>
          <Stethoscope size={13} className="pointer-events-none absolute end-3 top-1/2 -translate-y-1/2 text-white/25" />
        </div>
      </div>

      {/* Phone */}
      <div>
        <label className="form-label">{ar ? "رقم الهاتف *" : "Phone *"}</label>
        <div className="relative">
          <input
            name="phone" required type="tel" dir="ltr"
            placeholder="07XXXXXXXXX"
            className="w-full rounded-xl border border-white/10 bg-[#0c1121] ps-4 pe-9 py-2.5 text-sm text-white placeholder:text-white/20 focus:outline-none focus:border-indigo-500/50"
          />
          <Phone size={13} className="pointer-events-none absolute end-3 top-1/2 -translate-y-1/2 text-white/25" />
        </div>
        <p className="mt-1 text-[11px] text-white/30">{ar ? "للتواصل مع العيادة، وليس لتسجيل الدخول" : "For the clinic to reach you. Sign-in uses email"}</p>
      </div>

      {/* Email */}
      <div>
        <label className="form-label">{ar ? "البريد الإلكتروني *" : "Email *"}</label>
        <div className="relative">
          <input
            name="email" type="email" required dir="ltr"
            placeholder="name@gmail.com"
            className="w-full rounded-xl border border-white/10 bg-[#0c1121] ps-4 pe-9 py-2.5 text-sm text-white placeholder:text-white/20 focus:outline-none focus:border-indigo-500/50"
          />
          <User size={13} className="pointer-events-none absolute end-3 top-1/2 -translate-y-1/2 text-white/25" />
        </div>
        <p className="mt-1 text-[11px] text-white/30">{ar ? "نرسل إليه رمز التحقق بعد التسجيل." : "We send a verification code to this address after registration."}</p>
      </div>

      {/* Location */}
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label className="form-label !mb-0">{ar ? "موقع العيادة على الخريطة *" : "Clinic location on map *"}</label>
          <button type="button" onClick={() => setShowMap(!showMap)}
            className="text-xs text-indigo-400 hover:text-indigo-300 transition flex items-center gap-1">
            <MapPin size={11} />
            {showMap ? (ar ? "إخفاء" : "Hide") : (ar ? "تحديد الموقع" : "Set location")}
          </button>
        </div>
        {mapData.address && (
          <p className="text-xs text-white/50 mb-2 flex items-center gap-1">
            <MapPin size={10} className="text-indigo-400 shrink-0" />
            {mapData.address.slice(0, 80)}{mapData.address.length > 80 ? "..." : ""}
          </p>
        )}
        {showMap && (
          <MapPicker
            lat={mapData.lat}
            lng={mapData.lng ?? undefined}
            address={mapData.address}
            locale={locale}
            autoLocate={!mapData.lat}
            onChange={(lat, lng, address) => setMapData({ lat, lng, address })}
          />
        )}
        {!showMap && (
          <input
            name="address"
            value={mapData.address}
            onChange={(e) => setMapData({ ...mapData, address: e.target.value })}
            placeholder={ar ? "بغداد — الكرادة — شارع ..." : "Baghdad — Karrada — ..."}
            className="w-full rounded-xl border border-white/10 bg-[#0c1121] px-4 py-2.5 text-sm text-white placeholder:text-white/20 focus:outline-none focus:border-indigo-500/50"
          />
        )}
      </div>

      {/* Fee + Hours */}
      <div className="grid grid-cols-3 gap-2">
        <div>
          <label className="form-label">{ar ? "سعر الكشفية (د.ع)" : "Fee (IQD)"}</label>
          <input name="fee" type="number" min="0" placeholder="50000"
            className="w-full rounded-xl border border-white/10 bg-[#0c1121] px-3 py-2.5 text-sm text-white placeholder:text-white/20 focus:outline-none focus:border-indigo-500/50" />
        </div>
        <div>
          <label className="form-label">{ar ? "من" : "From"}</label>
          <input name="from" type="time"
            className="w-full rounded-xl border border-white/10 bg-[#0c1121] px-3 py-2.5 text-sm text-white focus:outline-none focus:border-indigo-500/50 [color-scheme:dark]" />
        </div>
        <div>
          <label className="form-label">{ar ? "إلى" : "To"}</label>
          <input name="to" type="time"
            className="w-full rounded-xl border border-white/10 bg-[#0c1121] px-3 py-2.5 text-sm text-white focus:outline-none focus:border-indigo-500/50 [color-scheme:dark]" />
        </div>
      </div>

      <hr className="border-white/8" />

      {/* Passwords */}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="form-label">{ar ? "كلمة المرور *" : "Password *"}</label>
          <div className="relative">
            <input
              name="password" required type={showPwd ? "text" : "password"}
              value={pwdValue} onChange={(e) => setPwdValue(e.target.value)}
              minLength={8} autoComplete="new-password"
              placeholder="••••••••"
              className="w-full rounded-xl border border-white/10 bg-[#0c1121] ps-4 pe-9 py-2.5 text-sm text-white placeholder:text-white/20 focus:outline-none focus:border-indigo-500/50"
            />
            <button type="button" onClick={() => setShowPwd(!showPwd)}
              className="absolute end-3 top-1/2 -translate-y-1/2 text-white/25 hover:text-white/60">
              {showPwd ? <EyeOff size={13} /> : <Eye size={13} />}
            </button>
          </div>
        </div>
        <div>
          <label className="form-label">{ar ? "تأكيد كلمة المرور *" : "Confirm password *"}</label>
          <div className="relative">
            <input
              name="password2" required type={showPwd ? "text" : "password"}
              minLength={8} autoComplete="new-password"
              placeholder="••••••••"
              className="w-full rounded-xl border border-white/10 bg-[#0c1121] ps-4 pe-9 py-2.5 text-sm text-white placeholder:text-white/20 focus:outline-none focus:border-indigo-500/50"
            />
            <Lock size={13} className="pointer-events-none absolute end-3 top-1/2 -translate-y-1/2 text-white/25" />
          </div>
        </div>
      </div>
      <PasswordStrength password={pwdValue} ar={ar} />

      {/* Submit */}
      <button
        type="submit" disabled={loading}
        className="w-full flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-indigo-600 to-violet-600 py-3.5 text-sm font-bold text-white shadow-lg shadow-indigo-950/50 hover:opacity-90 disabled:opacity-50 transition mt-2"
      >
        {loading
          ? <><span className="h-4 w-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />{ar ? "جارٍ الحفظ..." : "Saving..."}</>
          : ar ? "متابعة إلى تأكيد البريد" : "Continue to email confirmation"
        }
      </button>
    </form>
  );
}
