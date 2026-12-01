import { redirect } from "next/navigation";
import { getSession, getAuthenticatedRedirectPath } from "@/lib/auth";
import Link from "next/link";
import {
  Stethoscope,
  User,
  MapPin,
  CalendarDays,
  Bell,
  Shield,
  Search,
  ChevronRight,
  CheckCircle2,
  Star,
  Clock,
  Activity,
} from "lucide-react";

export default async function LocaleRootPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const session = await getSession();

  if (session) {
    const dest = await getAuthenticatedRedirectPath(session, locale);
    if (dest) redirect(dest);
    redirect(`/api/session/clear?next=/${locale}`);
  }

  const ar = locale === "ar";

  const features = [
    {
      icon: MapPin,
      accent: "#0284c7",
      bg: "#e0f2fe",
      titleAr: "خريطة الأطباء التفاعلية",
      titleEn: "Interactive Doctors Map",
      descAr:
        "اكتشف الأطباء المعتمدين في محافظتك على خريطة ذكية تعرض الموقع الدقيق للعيادة والمسافة الفعلية وأوقات الدوام.",
      descEn:
        "Explore verified doctors in your governorate on a live map with exact clinic locations, distance, and working hours.",
    },
    {
      icon: CalendarDays,
      accent: "#0ea5e9",
      bg: "#e0f7fa",
      titleAr: "حجز فوري ومؤكد للمواعيد",
      titleEn: "Instant Confirmed Booking",
      descAr:
        "احجز موعدك في ثوانٍ معدودة واحصل على تأكيد فوري ورقم الحجز مع تنبيهات ذكية قبل موعد الزيارة.",
      descEn:
        "Book your appointment in seconds with instant confirmation, queue ticket, and automated visit reminders.",
    },
    {
      icon: Bell,
      accent: "#0891b2",
      bg: "#cffafe",
      titleAr: "طابور ذكي وتحديثات لحظية",
      titleEn: "Live Smart Queue & Alerts",
      descAr:
        "تابع دورك في العيادة مباشرة عبر هاتفك أو شاشة الانتظار الذكية وتلقَّ إشعاراً فورياً عند اقتراب دورك.",
      descEn:
        "Track your live turn from your phone or the clinic waiting screen with real-time notifications.",
    },
    {
      icon: Shield,
      accent: "#2563eb",
      bg: "#dbeafe",
      titleAr: "ملف طبي رقمي متكامل وآمن",
      titleEn: "Unified Digital Medical Record",
      descAr:
        "حفظ التشخيصات والوصفات وصور الأشعة والتحاليل المختبرية وملفات PDF بخصوصية تامة وسهولة وصول.",
      descEn:
        "Diagnoses, prescriptions, imaging, lab tests, and PDF reports organized securely in one medical record.",
    },
    {
      icon: Search,
      accent: "#0d9488",
      bg: "#ccfbf1",
      titleAr: "مجتمع ومحتوى طبي موثوق",
      titleEn: "Verified Medical Community",
      descAr:
        "تابع النصائح والمنشورات والقصص اليومية من نخبة الأطباء المعتمدين في مختلف التخصصات الطبية.",
      descEn:
        "Follow daily medical insights, posts, and stories published directly by board-verified specialists.",
    },
    {
      icon: Stethoscope,
      accent: "#0369a1",
      bg: "#e0f2fe",
      titleAr: "نظام تشغيل شامل للعيادات",
      titleEn: "Complete Clinic Operating System",
      descAr:
        "للأطباء والسكرتارية: إدارة الاستقبال، الفحوصات التخصصية، شاشة الانتظار، الأرشيف، والتقارير المالية.",
      descEn:
        "For doctors and staff: reception desk, specialty diagnostic workflows, TV queue screen, archive, and analytics.",
    },
  ];

  const steps = [
    {
      num: ar ? "٠١" : "01",
      titleAr: "اختر بوابتك في ثوانٍ",
      titleEn: "Choose Your Portal",
      descAr: "سجّل كمريض للبحث والحجز الفوري، أو كطبيب لتفعيل عيادتك الرقمية المتكاملة.",
      descEn: "Sign in as a patient to book instantly, or as a doctor to launch your digital clinic.",
    },
    {
      num: ar ? "٠٢" : "02",
      titleAr: "تصفّح الخريطة أو خصّص عيادتك",
      titleEn: "Explore or Configure",
      descAr: "ابحث بالتخصص والمحافظة والمنطقة، أو اضبط مواعيد دوامك وطاقم الاستقبال بمرونة كاملة.",
      descEn: "Filter specialists by governorate and map pin, or customize your clinic schedule and staff.",
    },
    {
      num: ar ? "٠٣" : "03",
      titleAr: "تجربة رعاية متصلة بالكامل",
      titleEn: "Seamless Connected Care",
      descAr: "من لحظة الحجز والطابور الذكي وحتى التشخيص وحفظ التحاليل والوصفات في ملفك الطبي.",
      descEn: "From booking and live queue tracking to consultation, lab attachments, and digital records.",
    },
  ];

  return (
    <div
      className="min-h-screen overflow-x-hidden selection:bg-sky-500/20 selection:text-sky-900"
      style={{ background: "#f7fbff", color: "#0f172a" }}
      dir={ar ? "rtl" : "ltr"}
    >
      {/* ════════════════════════════════════════════════════════════
          GLOBAL FLAGSHIP HEADER — Borderless 3D Brand Mark
      ════════════════════════════════════════════════════════════ */}
      <header className="sticky top-0 z-50 border-b border-sky-900/[0.06] bg-white/80 backdrop-blur-2xl">
        <div className="mx-auto flex h-18 max-w-7xl items-center justify-between gap-4 px-4 sm:px-8 py-3">
          {/* Brand Logo — Floating cleanly with ZERO border or circle */}
          <Link href={`/${locale}`} className="group flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/branding/logo-opt1-cutout.webp"
              alt="Tabibee"
              draggable={false}
              className="h-10 w-10 sm:h-11 sm:w-11 object-contain select-none transition-transform duration-300 group-hover:scale-105"
              style={{ filter: "drop-shadow(0 6px 14px rgba(2, 132, 199, 0.22))" }}
            />
            <div className="flex flex-col">
              <span className="text-lg sm:text-xl font-black tracking-tight text-slate-900 leading-none">
                {ar ? "طبيبي" : "Tabibee"}
              </span>
              <span className="text-[10px] font-semibold text-sky-700/80 mt-0.5 hidden sm:block">
                {ar ? "المنصة الطبية الرقمية" : "Digital Health Platform"}
              </span>
            </div>
          </Link>

          {/* Center Navigation Links (Desktop) */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-semibold text-slate-600">
            <a href="#features" className="hover:text-sky-600 transition-colors">
              {ar ? "المميزات" : "Features"}
            </a>
            <a href="#how-it-works" className="hover:text-sky-600 transition-colors">
              {ar ? "كيف يعمل" : "How it Works"}
            </a>
            <a href="#portals" className="hover:text-sky-600 transition-colors">
              {ar ? "للأطباء والمرضى" : "Portals"}
            </a>
          </nav>

          {/* Actions & Language Switcher */}
          <div className="flex items-center gap-2.5">
            <div className="flex items-center rounded-full bg-slate-100/90 p-0.5 border border-slate-200/80">
              <Link
                href="/ar"
                className={`text-[11px] font-bold px-2.5 py-1 rounded-full transition ${
                  locale === "ar"
                    ? "bg-white text-sky-700 shadow-xs"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                العربية
              </Link>
              <Link
                href="/en"
                className={`text-[11px] font-bold px-2.5 py-1 rounded-full transition ${
                  locale === "en"
                    ? "bg-white text-sky-700 shadow-xs"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                EN
              </Link>
            </div>

            <Link
              href={`/${locale}/login`}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold text-slate-700 hover:text-sky-700 hover:bg-sky-50/80 border border-slate-200/90 bg-white transition"
            >
              <Stethoscope size={14} className="text-sky-600" />
              {ar ? "دخول الأطباء" : "Doctor Login"}
            </Link>

            <Link
              href={`/${locale}/patient`}
              className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:brightness-105"
              style={{
                background: "linear-gradient(135deg, #0284c7 0%, #0ea5e9 60%, #06b6d4 100%)",
                boxShadow: "0 6px 18px rgba(2, 132, 199, 0.24)",
              }}
            >
              {ar ? "ابدأ الآن" : "Get Started"}
            </Link>
          </div>
        </div>
      </header>

      {/* ════════════════════════════════════════════════════════════
          INTERNATIONAL FLAGSHIP HERO SECTION
          Luminous Pearl-Sky Canvas + Unboxed 3D Brand Sculpture
      ════════════════════════════════════════════════════════════ */}
      <section
        className="relative overflow-hidden pt-10 pb-20 sm:pt-16 sm:pb-28 lg:pt-20 lg:pb-32"
        style={{
          background:
            "radial-gradient(1100px 640px at 50% 0%, #e4f3fe 0%, #f3f9ff 52%, #ffffff 100%)",
        }}
      >
        {/* Soft atmospheric light blooms — zero circles/rings/borders */}
        <div className="pointer-events-none absolute inset-0" aria-hidden>
          <div
            className="absolute -top-32 end-[-8%] h-[560px] w-[560px] rounded-full blur-[130px]"
            style={{ background: "rgba(56, 189, 248, 0.20)" }}
          />
          <div
            className="absolute top-1/3 start-[-10%] h-[460px] w-[460px] rounded-full blur-[130px]"
            style={{ background: "rgba(14, 165, 233, 0.12)" }}
          />
        </div>

        <div className="relative z-10 mx-auto max-w-7xl px-5 sm:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 items-center gap-12 lg:gap-8">
            {/* ── Editorial Copy Column (7 cols on Desktop, order-2 on mobile so Sculpture shines immediately) ── */}
            <div className="lg:col-span-7 flex flex-col items-center lg:items-start text-center lg:text-start order-2 lg:order-1">
              <div className="inline-flex items-center gap-2 rounded-full bg-white/90 px-3.5 py-1.5 text-xs font-bold text-sky-800 shadow-xs border border-sky-200/70 mb-6">
                <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                {ar
                  ? "المنصة الطبية الرقمية المتكاملة في العراق · ١٨ محافظة"
                  : "Iraq's Connected Digital Healthcare Ecosystem · 18 Governorates"}
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-[3.85rem] font-black tracking-tight text-slate-950 leading-[1.12]">
                {ar ? (
                  <>
                    نبض الرعاية الصحية،
                    <span
                      className="block mt-1.5"
                      style={{
                        background:
                          "linear-gradient(135deg, #0369a1 0%, #0284c7 48%, #06b6d4 100%)",
                        WebkitBackgroundClip: "text",
                        WebkitTextFillColor: "transparent",
                        backgroundClip: "text",
                      }}
                    >
                      بتجربة رقمية عالمية.
                    </span>
                  </>
                ) : (
                  <>
                    Modern Healthcare,
                    <span
                      className="block mt-1.5"
                      style={{
                        background:
                          "linear-gradient(135deg, #0369a1 0%, #0284c7 48%, #06b6d4 100%)",
                        WebkitBackgroundClip: "text",
                        WebkitTextFillColor: "transparent",
                        backgroundClip: "text",
                      }}
                    >
                      Designed Around You.
                    </span>
                  </>
                )}
              </h1>

              <p className="mt-5 text-base sm:text-lg text-slate-600 max-w-xl leading-relaxed font-medium">
                {ar
                  ? "تجمع منصة طبيبي المرضى بأمهر الأطباء والعيادات المعتمدة في جميع محافظات العراق عبر خريطة تفاعلية دقيقة، حجز فوري، طابور انتظار ذكي، وملف طبي إلكتروني متكامل."
                  : "Tabibee connects patients with verified specialists and clinics across Iraq through a precision map, instant booking, live smart queue, and unified electronic medical records."}
              </p>

              {/* Dual Primary & Secondary CTAs */}
              <div className="mt-8 flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 w-full sm:w-auto">
                <Link
                  href={`/${locale}/patient`}
                  className="group inline-flex items-center justify-center gap-2.5 rounded-2xl px-7 py-4 text-base font-bold text-white transition-all duration-200 hover:-translate-y-0.5 hover:brightness-105"
                  style={{
                    background:
                      "linear-gradient(135deg, #0369a1 0%, #0284c7 52%, #06b6d4 100%)",
                    boxShadow: "0 14px 34px rgba(2, 132, 199, 0.30)",
                  }}
                >
                  <User size={19} className="stroke-[2.3]" />
                  {ar ? "أنا مريض — احجز موعدك" : "I'm a Patient — Book Now"}
                  <ChevronRight
                    size={17}
                    className={`transition-transform duration-200 ${
                      ar
                        ? "rotate-180 group-hover:-translate-x-1"
                        : "group-hover:translate-x-1"
                    }`}
                  />
                </Link>

                <Link
                  href={`/${locale}/login`}
                  className="inline-flex items-center justify-center gap-2.5 rounded-2xl bg-white px-7 py-4 text-base font-bold text-slate-800 border border-slate-200/90 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-sky-300 hover:text-sky-800"
                >
                  <Stethoscope size={19} className="text-sky-600" />
                  {ar ? "أنا طبيب / موظف عيادة" : "Doctor / Clinic Staff"}
                </Link>
              </div>

              {/* Trust Metrics Bar */}
              <div className="mt-10 pt-8 border-t border-slate-200/80 grid grid-cols-3 gap-6 sm:gap-10 w-full max-w-lg">
                {[
                  {
                    value: ar ? "+٢,٥٠٠" : "2,500+",
                    label: ar ? "طبيب وعيادة" : "Doctors & Clinics",
                  },
                  {
                    value: ar ? "١٨" : "18",
                    label: ar ? "محافظة عراقية" : "Governorates",
                  },
                  {
                    value: ar ? "٢٤/٧" : "24/7",
                    label: ar ? "حجز وتنبيهات فورية" : "Instant Booking",
                  },
                ].map(({ value, label }) => (
                  <div key={label} className="flex flex-col">
                    <span className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                      {value}
                    </span>
                    <span className="text-xs font-semibold text-slate-500 mt-0.5">
                      {label}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* ── 3D Brand Sculpture Showcase Column (5 cols on Desktop, order-1 on mobile) ── */}
            <div className="lg:col-span-5 relative flex items-center justify-center order-1 lg:order-2 py-2 sm:py-6">
              {/* Soft Luminous Sky Aura behind the 3D Sculpture (Zero borders, zero circles) */}
              <div
                className="pointer-events-none absolute h-72 w-72 sm:h-96 sm:w-96 blur-[75px]"
                style={{
                  background:
                    "radial-gradient(circle, rgba(56, 189, 248, 0.34) 0%, rgba(2, 132, 199, 0.12) 58%, transparent 78%)",
                }}
                aria-hidden
              />

              <div className="relative flex items-center justify-center w-full max-w-[430px]">
                {/* THE CHOSEN DESIGN #1 SCULPTURE — Completely Free, Borderless, Circle-Free in Open Space */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/branding/logo-opt1-cutout.webp"
                  alt={ar ? "شعار طبيبي" : "Tabibee Emblem"}
                  draggable={false}
                  className="relative z-10 w-56 h-56 sm:w-80 sm:h-80 lg:w-[360px] lg:h-[360px] object-contain select-none transition-transform duration-500 hover:scale-[1.03]"
                  style={{
                    filter:
                      "drop-shadow(0 28px 44px rgba(3, 105, 161, 0.24)) drop-shadow(0 8px 18px rgba(14, 165, 233, 0.16))",
                  }}
                />

                {/* Floating Frosted Glass UI Card 1 — Verified Doctor & Instant Slot (Desktop/Tablet) */}
                <div
                  className="hidden sm:flex items-center gap-3 rounded-2xl bg-white/88 backdrop-blur-xl px-4 py-3 shadow-[0_18px_40px_rgba(15,23,42,0.09)] border border-white/90 absolute -top-2 -start-4 z-20"
                >
                  <div
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white"
                    style={{ background: "linear-gradient(135deg, #0284c7, #06b6d4)" }}
                  >
                    <Activity size={18} />
                  </div>
                  <div className="text-start">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-extrabold text-slate-900">
                        {ar ? "حجز مؤكد فوري" : "Instant Confirmed Slot"}
                      </span>
                      <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-amber-500">
                        <Star size={10} className="fill-amber-400 text-amber-400" /> 4.9
                      </span>
                    </div>
                    <p className="text-[11px] font-medium text-slate-500">
                      {ar ? "٣٩ تخصصاً طبياً معتمداً" : "39 Verified Medical Specialties"}
                    </p>
                  </div>
                </div>

                {/* Floating Frosted Glass UI Card 2 — Smart Live Clinic Queue (Desktop/Tablet) */}
                <div
                  className="hidden sm:flex items-center gap-3 rounded-2xl bg-white/90 backdrop-blur-xl px-4 py-3 shadow-[0_18px_40px_rgba(15,23,42,0.09)] border border-white/90 absolute -bottom-3 -end-2 z-20"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 font-black text-sm border border-emerald-200/70">
                    #04
                  </div>
                  <div className="text-start">
                    <p className="text-xs font-extrabold text-slate-900">
                      {ar ? "الطابور الذكي المباشر" : "Smart Live Queue"}
                    </p>
                    <p className="text-[11px] font-medium text-emerald-600 flex items-center gap-1">
                      <Clock size={11} />
                      {ar ? "تحديث لحظي بدون انتظار" : "Real-time turn tracking"}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ════════════════════════════════════════════════════════════
          BENTO FEATURES GRID
      ════════════════════════════════════════════════════════════ */}
      <section id="features" className="py-20 sm:py-24 px-5 sm:px-8 bg-white border-t border-slate-100">
        <div className="mx-auto max-w-7xl">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <span className="inline-block text-xs font-extrabold tracking-wider uppercase text-sky-600 bg-sky-50 px-3.5 py-1 rounded-full border border-sky-100 mb-3">
              {ar ? "لماذا طبيبي؟" : "Why Tabibee?"}
            </span>
            <h2 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
              {ar
                ? "منظومة صحية متكاملة بمعايير عالمية"
                : "A Complete Healthcare Ecosystem"}
            </h2>
            <p className="mt-3 text-sm sm:text-base text-slate-500 leading-relaxed">
              {ar
                ? "صُممت كل أداة في طبيبي لتمنح المريض تجربة حجز ورعاية سلسة، وتمنح الطبيب إدارة عيادة ذكية وعالية الكفاءة."
                : "Every detail is engineered to give patients effortless access to care and empower doctors with smart clinic tools."}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map(({ icon: Icon, accent, bg, titleAr, titleEn, descAr, descEn }) => (
              <div
                key={titleEn}
                className="group rounded-3xl p-7 bg-slate-50/70 hover:bg-white border border-slate-200/75 hover:border-sky-200 transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_20px_44px_rgba(2,132,199,0.08)]"
              >
                <div
                  className="flex h-13 w-13 items-center justify-center rounded-2xl mb-5 transition-transform duration-300 group-hover:scale-105"
                  style={{ background: bg }}
                >
                  <Icon size={24} style={{ color: accent }} />
                </div>
                <h3 className="text-lg font-extrabold text-slate-900 mb-2">
                  {ar ? titleAr : titleEn}
                </h3>
                <p className="text-sm leading-relaxed text-slate-600">
                  {ar ? descAr : descEn}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ════════════════════════════════════════════════════════════
          HOW IT WORKS — 3 Seamless Steps
      ════════════════════════════════════════════════════════════ */}
      <section
        id="how-it-works"
        className="py-20 sm:py-24 px-5 sm:px-8 border-t border-slate-200/70"
        style={{
          background: "linear-gradient(180deg, #f4f9ff 0%, #edf6ff 100%)",
        }}
      >
        <div className="mx-auto max-w-6xl">
          <div className="text-center max-w-xl mx-auto mb-16">
            <span className="inline-block text-xs font-extrabold tracking-wider uppercase text-sky-700 bg-white px-3.5 py-1 rounded-full border border-sky-200/70 mb-3">
              {ar ? "كيف يعمل؟" : "How It Works"}
            </span>
            <h2 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
              {ar ? "ثلاث خطوات بسيطة وواضحة" : "Three Simple Steps"}
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
            {steps.map(({ num, titleAr, titleEn, descAr, descEn }) => (
              <div
                key={num}
                className="relative rounded-3xl bg-white p-7 border border-sky-100 shadow-[0_10px_30px_rgba(2,132,199,0.05)]"
              >
                <span
                  className="inline-flex h-12 w-12 items-center justify-center rounded-2xl text-base font-black text-white mb-5"
                  style={{
                    background: "linear-gradient(135deg, #0284c7 0%, #06b6d4 100%)",
                    boxShadow: "0 8px 20px rgba(2, 132, 199, 0.24)",
                  }}
                >
                  {num}
                </span>
                <h3 className="text-lg font-extrabold text-slate-900 mb-2">
                  {ar ? titleAr : titleEn}
                </h3>
                <p className="text-sm leading-relaxed text-slate-600">
                  {ar ? descAr : descEn}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ════════════════════════════════════════════════════════════
          FOR PATIENTS & FOR DOCTORS — Flagship Dual Portals
      ════════════════════════════════════════════════════════════ */}
      <section id="portals" className="py-20 sm:py-24 px-5 sm:px-8 bg-white border-t border-slate-200/60">
        <div className="mx-auto max-w-7xl grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* For Patients — Luminous Sky Card */}
          <div
            className="rounded-[2rem] p-8 sm:p-10 relative overflow-hidden border border-sky-200/80 flex flex-col justify-between"
            style={{
              background: "linear-gradient(145deg, #f0f9ff 0%, #e0f2fe 100%)",
            }}
          >
            <div>
              <div className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-sky-600 shadow-sm border border-sky-100 mb-6">
                <User size={26} />
              </div>
              <h3 className="text-2xl sm:text-3xl font-black text-slate-900 mb-2.5">
                {ar ? "بوابة المرضى" : "For Patients"}
              </h3>
              <p className="text-sm sm:text-base text-slate-600 mb-7">
                {ar
                  ? "اعثر على الطبيب الأنسب في محافظتك واحجز موعدك بضغطة زر."
                  : "Find the right specialist in your governorate and book with confidence."}
              </p>
              <ul className="space-y-3.5 mb-9">
                {[
                  ar
                    ? "بحث ذكي بالاسم أو التخصص الدقيق أو المحافظة"
                    : "Smart search by doctor name, specialty, or governorate",
                  ar
                    ? "خريطة تفاعلية تعرض موقع العيادة الدقيق وأقرب الأطباء إليك"
                    : "Interactive clinic map showing exact locations near you",
                  ar
                    ? "استعراض السيرة الطبية والمنشورات وأسعار الكشفية بوضوح"
                    : "Transparent consultation fees, profiles, and medical posts",
                  ar
                    ? "متابعة رقم الدور في العيادة وحفظ ملفك الطبي الرقمي"
                    : "Live queue tracking and personal digital medical history",
                ].map((item) => (
                  <li key={item} className="flex items-start gap-3 text-sm font-medium text-slate-700">
                    <CheckCircle2 size={18} className="text-sky-600 shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <Link
                href={`/${locale}/patient`}
                className="inline-flex items-center gap-2 rounded-2xl px-7 py-3.5 text-sm font-bold text-white transition hover:brightness-105"
                style={{
                  background: "linear-gradient(135deg, #0284c7 0%, #06b6d4 100%)",
                  boxShadow: "0 10px 24px rgba(2, 132, 199, 0.25)",
                }}
              >
                {ar ? "دخول بوابة المرضى" : "Explore Patient Portal"}
                <ChevronRight size={16} className={ar ? "rotate-180" : ""} />
              </Link>
            </div>
          </div>

          {/* For Doctors & Clinics — Executive Royal Sapphire Card */}
          <div
            className="rounded-[2rem] p-8 sm:p-10 relative overflow-hidden text-white flex flex-col justify-between"
            style={{
              background:
                "linear-gradient(145deg, #071936 0%, #0b2954 55%, #0c3b6e 100%)",
              boxShadow: "0 24px 60px rgba(7, 25, 54, 0.18)",
            }}
          >
            <div
              className="pointer-events-none absolute -top-20 -end-20 h-64 w-64 rounded-full blur-3xl"
              style={{ background: "rgba(56, 189, 248, 0.18)" }}
              aria-hidden
            />
            <div className="relative">
              <div className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-white/10 text-cyan-300 border border-white/15 mb-6">
                <Stethoscope size={26} />
              </div>
              <h3 className="text-2xl sm:text-3xl font-black text-white mb-2.5">
                {ar ? "للأطباء والعيادات" : "For Doctors & Clinics"}
              </h3>
              <p className="text-sm sm:text-base text-sky-100/80 mb-7">
                {ar
                  ? "نظام متكامل لإدارة عيادتك باحترافية وتوسيع حضورك الرقمي أمام المرضى."
                  : "An executive operating system to run your clinic smoothly and grow your practice."}
              </p>
              <ul className="space-y-3.5 mb-9">
                {[
                  ar
                    ? "إدارة الطابور المباشر، الاستقبال، وشاشة انتظار تلفزيونية ذكية"
                    : "Live queue desk, reception workflow, and smart TV waiting display",
                  ar
                    ? "إرسال للفحوصات التخصصية ورفع صور الأشعة والتحاليل وملفات PDF"
                    : "Specialty test holds plus lab images, scans, and PDF attachments",
                  ar
                    ? "صفحة رسمية للعيادة على الخريطة ونشر مقالات وقصص طبية"
                    : "Verified map profile plus medical posts, stories, and shareable link",
                  ar
                    ? "أرشيف كامل للزيارات وتقارير مالية وإحصائيات دقيقة"
                    : "Complete visit archive, financial reports, and performance insights",
                ].map((item) => (
                  <li key={item} className="flex items-start gap-3 text-sm font-medium text-sky-50/90">
                    <CheckCircle2 size={18} className="text-cyan-300 shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="relative flex flex-wrap gap-3">
              <Link
                href={`/${locale}/register`}
                className="inline-flex items-center gap-2 rounded-2xl px-7 py-3.5 text-sm font-bold text-slate-950 transition hover:brightness-105"
                style={{
                  background: "linear-gradient(135deg, #38bdf8 0%, #2dd4bf 100%)",
                }}
              >
                {ar ? "سجّل عيادتك الآن" : "Register Your Clinic"}
                <ChevronRight size={16} className={ar ? "rotate-180" : ""} />
              </Link>
              <Link
                href={`/${locale}/login`}
                className="inline-flex items-center gap-2 rounded-2xl px-6 py-3.5 text-sm font-bold text-white bg-white/10 hover:bg-white/15 border border-white/15 transition"
              >
                {ar ? "تسجيل الدخول" : "Staff Sign In"}
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ════════════════════════════════════════════════════════════
          CLOSING BRAND STATEMENT & PRESTIGE FOOTER
      ════════════════════════════════════════════════════════════ */}
      <section
        className="py-18 sm:py-22 px-5 sm:px-8 border-t border-sky-100"
        style={{
          background: "radial-gradient(800px 380px at 50% 0%, #e6f4fe 0%, #f8fbff 100%)",
        }}
      >
        <div className="mx-auto max-w-2xl text-center flex flex-col items-center">
          {/* Borderless 3D Emblem */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/branding/logo-opt1-cutout.webp"
            alt=""
            draggable={false}
            className="h-20 w-20 sm:h-24 sm:w-24 object-contain select-none mb-5"
            style={{ filter: "drop-shadow(0 14px 26px rgba(2, 132, 199, 0.22))" }}
          />
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900 mb-3">
            {ar ? "طبيبي — الرعاية الصحية أقرب إليك" : "Tabibee — Healthcare Closer to You"}
          </h2>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed mb-8">
            {ar
              ? "منصة طبية رقمية عراقية تربط المرضى بالأطباء والعيادات في جميع المحافظات بأعلى معايير الموثوقية والسهولة والأمان."
              : "An Iraqi digital health platform connecting patients with verified doctors and clinics across every governorate."}
          </p>
          <div className="flex flex-col sm:flex-row gap-3.5 justify-center w-full sm:w-auto">
            <Link
              href={`/${locale}/patient`}
              className="inline-flex items-center justify-center gap-2 rounded-2xl px-8 py-3.5 text-sm font-bold text-white transition hover:brightness-105"
              style={{
                background: "linear-gradient(135deg, #0284c7 0%, #06b6d4 100%)",
                boxShadow: "0 10px 26px rgba(2, 132, 199, 0.24)",
              }}
            >
              <User size={17} />
              {ar ? "ابدأ كمريض" : "Start as Patient"}
            </Link>
            <Link
              href={`/${locale}/login`}
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-white px-8 py-3.5 text-sm font-bold text-slate-800 border border-slate-200 hover:border-sky-300 transition"
            >
              <Stethoscope size={17} className="text-sky-600" />
              {ar ? "دخول الطاقم الطبي" : "Medical Staff Login"}
            </Link>
          </div>
        </div>
      </section>

      <footer className="bg-white border-t border-slate-200/80 px-5 py-7 text-center">
        <div className="mx-auto max-w-7xl flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/branding/logo-opt1-cutout.webp"
              alt=""
              className="h-7 w-7 object-contain"
            />
            <span className="text-sm font-black text-slate-800">
              {ar ? "طبيبي" : "Tabibee"}
            </span>
            <span className="text-xs text-slate-400">
              &copy; 2026 · {ar ? "جميع الحقوق محفوظة" : "All rights reserved"}
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-5 text-xs font-semibold text-slate-500">
            <Link href="/ar" className="hover:text-sky-600 transition">
              العربية
            </Link>
            <Link href="/en" className="hover:text-sky-600 transition">
              English
            </Link>
            <Link href={`/${locale}/patient`} className="hover:text-sky-600 transition">
              {ar ? "بوابة المريض" : "Patient Portal"}
            </Link>
            <Link href={`/${locale}/login`} className="hover:text-sky-600 transition">
              {ar ? "دخول الأطباء" : "Doctor Login"}
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
