import { redirect } from "next/navigation";
import { getSession, getAuthenticatedRedirectPath } from "@/lib/auth";
import Link from "next/link";
import LivingBrandEmblem from "@/components/ui/LivingBrandEmblem";
import ThemeToggle from "@/components/ui/ThemeToggle";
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

  // Distinct jewel accent palette — breaks monochrome blue while harmonizing with the brand mark
  const features = [
    {
      icon: MapPin,
      accent: "#38bdf8", // Sky Cyan
      titleAr: "خريطة الأطباء التفاعلية",
      titleEn: "Interactive Doctors Map",
      descAr:
        "اكتشف الأطباء المعتمدين في محافظتك على خريطة ذكية تعرض الموقع الدقيق للعيادة والمسافة الفعلية وأوقات الدوام.",
      descEn:
        "Explore verified doctors in your governorate on a live map with exact clinic locations, distance, and working hours.",
    },
    {
      icon: CalendarDays,
      accent: "#818cf8", // Soft Indigo-Violet
      titleAr: "حجز فوري ومؤكد للمواعيد",
      titleEn: "Instant Confirmed Booking",
      descAr:
        "احجز موعدك في ثوانٍ معدودة واحصل على تأكيد فوري ورقم الحجز مع تنبيهات ذكية قبل موعد الزيارة.",
      descEn:
        "Book your appointment in seconds with instant confirmation, queue ticket, and automated visit reminders.",
    },
    {
      icon: Bell,
      accent: "#30b0f8", // Warm Amber-Gold
      titleAr: "طابور ذكي وتحديثات لحظية",
      titleEn: "Live Smart Queue & Alerts",
      descAr:
        "تابع دورك في العيادة مباشرة عبر هاتفك أو شاشة الانتظار الذكية وتلقَّ إشعاراً فورياً عند اقتراب دورك.",
      descEn:
        "Track your live turn from your phone or the clinic waiting screen with real-time notifications.",
    },
    {
      icon: Shield,
      accent: "#10b981", // Emerald Mint
      titleAr: "ملف طبي رقمي لكل طبيب تزوره",
      titleEn: "Per-Doctor Live Medical Files",
      descAr:
        "يصل ملفك الطبي تلقائياً من عيادة كل طبيب تزوره ويتحدّث فوراً بالتشخيص والوصفات والتحاليل والأشعة.",
      descEn:
        "Automatically receive a dedicated live medical file from every doctor you visit, with prescriptions and labs.",
    },
    {
      icon: Search,
      accent: "#fb7185", // Warm Coral-Rose
      titleAr: "مجتمع ومحتوى طبي موثوق",
      titleEn: "Verified Medical Community",
      descAr:
        "تابع النصائح والمنشورات والقصص اليومية من نخبة الأطباء المعتمدين في مختلف التخصصات الطبية.",
      descEn:
        "Follow daily medical insights, posts, and stories published directly by board-verified specialists.",
    },
    {
      icon: Stethoscope,
      accent: "#2dd4bf", // Teal-Turquoise
      titleAr: "نظام تشغيل شامل للعيادات",
      titleEn: "Complete Clinic Operating System",
      descAr:
        "للأطباء والسكرتارية: إدارة الاستقبال، الفحوصات التخصصية، شاشة العرض الذكية، الأرشيف، والتقارير المالية.",
      descEn:
        "For doctors and staff: reception desk, specialty diagnostic workflows, smart display, archive, and analytics.",
    },
  ];

  const steps = [
    {
      num: ar ? "٠١" : "01",
      gradient: "linear-gradient(135deg, #0284c7 0%, #06b6d4 100%)",
      glow: "rgba(14, 165, 233, 0.26)",
      titleAr: "اختر بوابتك في ثوانٍ",
      titleEn: "Choose Your Portal",
      descAr: "سجّل كمريض للبحث والحجز الفوري، أو كطبيب لتفعيل عيادتك الرقمية المتكاملة.",
      descEn: "Sign in as a patient to book instantly, or as a doctor to launch your digital clinic.",
    },
    {
      num: ar ? "٠٢" : "02",
      gradient: "linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%)",
      glow: "rgba(99, 102, 241, 0.26)",
      titleAr: "تصفّح الخريطة أو خصّص عيادتك",
      titleEn: "Explore or Configure",
      descAr: "ابحث بالتخصص والمحافظة والمنطقة، أو اضبط مواعيد دوامك وطاقم الاستقبال بمرونة كاملة.",
      descEn: "Filter specialists by governorate and map pin, or customize your clinic schedule and staff.",
    },
    {
      num: ar ? "٠٣" : "03",
      gradient: "linear-gradient(135deg, #059669 0%, #14b8a6 100%)",
      glow: "rgba(16, 185, 129, 0.26)",
      titleAr: "تجربة رعاية وملف طبي متصل",
      titleEn: "Seamless Connected Care",
      descAr: "من لحظة الحجز والطابور الذكي وحتى إرسال وتحديث ملفك الطبي والوصفات تلقائياً في حسابك.",
      descEn: "From booking and live queue tracking to automatic delivery of your medical file and prescriptions.",
    },
  ];

  return (
    <div
      className="welcome-page-canvas relative min-h-screen overflow-x-hidden selection:bg-sky-500/20"
      style={{ color: "var(--text-1)" }}
      dir={ar ? "rtl" : "ltr"}
    >
      {/* ════════════════════════════════════════════════════════════
          CONTINUOUS OBSIDIAN-VELVET & STUDIO ATMOSPHERE (Zero Cutoffs)
      ════════════════════════════════════════════════════════════ */}
      <div className="welcome-ambient-backdrop pointer-events-none fixed inset-0 z-0" aria-hidden />

      {/* ════════════════════════════════════════════════════════════
          GLOBAL FLAGSHIP HEADER — Crisp Neutral Glass + Theme Toggle
      ════════════════════════════════════════════════════════════ */}
      <header className="welcome-header sticky top-0 z-50 backdrop-blur-2xl">
        <div className="mx-auto flex h-18 max-w-7xl items-center justify-between gap-3 px-4 sm:px-8 py-3">
          {/* Brand Logo */}
          <Link href={`/${locale}`} className="group flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/branding/logo-opt1-cutout.webp"
              alt="Tabibee"
              draggable={false}
              className="h-10 w-10 sm:h-11 sm:w-11 object-contain select-none transition-transform duration-300 group-hover:scale-105"
              style={{ filter: "drop-shadow(0 6px 14px rgba(14, 165, 233, 0.24))" }}
            />
            <div className="flex flex-col">
              <span className="text-lg sm:text-xl font-black tracking-tight text-app-1 leading-none">
                {ar ? "طبيبي" : "Tabibee"}
              </span>
              <span className="text-[10px] font-semibold text-app-3 mt-0.5 hidden sm:block">
                {ar ? "المنصة الطبية الرقمية" : "Digital Health Platform"}
              </span>
            </div>
          </Link>

          {/* Center Navigation Links (Desktop) */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-semibold text-app-2">
            <a href="#features" className="hover:text-app-1 transition-colors">
              {ar ? "المميزات" : "Features"}
            </a>
            <a href="#how-it-works" className="hover:text-app-1 transition-colors">
              {ar ? "كيف يعمل" : "How it Works"}
            </a>
            <a href="#portals" className="hover:text-app-1 transition-colors">
              {ar ? "للأطباء والمرضى" : "Portals"}
            </a>
          </nav>

          {/* Actions, Theme Switcher & Language Switcher */}
          <div className="flex items-center gap-2">
            <ThemeToggle locale={locale} compact />

            <div
              className="flex items-center rounded-full p-0.5 backdrop-blur-md"
              style={{
                background: "var(--bg-hover)",
                border: "1px solid var(--border)",
              }}
            >
              <Link
                href="/ar"
                className={`text-[11px] font-bold px-2.5 py-1 rounded-full transition ${
                  locale === "ar"
                    ? "bg-sky-600 text-white shadow-xs"
                    : "text-app-3 hover:text-app-1"
                }`}
              >
                العربية
              </Link>
              <Link
                href="/en"
                className={`text-[11px] font-bold px-2.5 py-1 rounded-full transition ${
                  locale === "en"
                    ? "bg-sky-600 text-white shadow-xs"
                    : "text-app-3 hover:text-app-1"
                }`}
              >
                EN
              </Link>
            </div>

            <Link
              href={`/${locale}/login`}
              className="welcome-bento-card hidden lg:inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold text-app-1 transition hover:opacity-95"
            >
              <Stethoscope size={14} className="text-indigo-400" />
              {ar ? "دخول الأطباء" : "Doctor Login"}
            </Link>

            <Link
              href={`/${locale}/patient`}
              className="inline-flex items-center gap-1.5 rounded-xl px-3.5 sm:px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:brightness-105"
              style={{
                background: "linear-gradient(135deg, #0284c7 0%, #0ea5e9 60%, #14b8a6 100%)",
                boxShadow: "0 6px 18px rgba(14, 165, 233, 0.25)",
              }}
            >
              {ar ? "ابدأ الآن" : "Get Started"}
            </Link>
          </div>
        </div>
      </header>

      {/* ════════════════════════════════════════════════════════════
          INTERNATIONAL FLAGSHIP HERO SECTION
          High-contrast Slate-Obsidian canvas makes the 3D Emblem pop
      ════════════════════════════════════════════════════════════ */}
      <section className="welcome-hero relative z-10">
        <div className="mx-auto max-w-7xl">
          <div className="welcome-hero-grid items-center">
            {/* ── Editorial Copy Column ── */}
            <div className="welcome-stack welcome-copy">
              <div className="welcome-bento-card welcome-pill inline-flex items-center gap-2.5 rounded-full text-xs font-bold text-app-1">
                <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                {ar
                  ? "المنصة الطبية الرقمية المتكاملة في العراق · ١٨ محافظة"
                  : "Iraq's Connected Digital Healthcare Ecosystem · 18 Governorates"}
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-[3.85rem] font-black tracking-tight text-app-1 leading-[1.12]">
                {ar ? (
                  <>
                    نبض الرعاية الصحية،
                    <span
                      className="block mt-1.5"
                      style={{
                        background:
                          "linear-gradient(135deg, #38bdf8 0%, #2dd4bf 55%, #818cf8 100%)",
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
                          "linear-gradient(135deg, #38bdf8 0%, #2dd4bf 55%, #818cf8 100%)",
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

              <p className="text-base sm:text-lg text-app-2 max-w-2xl leading-8 font-medium">
                {ar
                  ? "تجمع منصة طبيبي المرضى بأمهر الأطباء والعيادات المعتمدة في جميع محافظات العراق عبر خريطة تفاعلية دقيقة، حجز فوري، طابور انتظار ذكي، وملف طبي رقمي يصل إليك تلقائياً من كل طبيب تزوره."
                  : "Tabibee connects patients with verified specialists across Iraq through a precision map, instant booking, live smart queue, and automatic per-doctor medical files."}
              </p>

              {/* Dual Primary & Secondary CTAs — Distinct Contrast */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 w-full sm:w-auto">
                <Link
                  href={`/${locale}/patient`}
                  className="group inline-flex items-center justify-center gap-2.5 rounded-2xl px-7 py-4 text-base font-bold text-white transition-all duration-200 hover:-translate-y-0.5 hover:brightness-105"
                  style={{
                    background:
                      "linear-gradient(135deg, #0284c7 0%, #0ea5e9 52%, #10b981 100%)",
                    boxShadow: "0 14px 34px rgba(14, 165, 233, 0.28)",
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
                  className="welcome-bento-card inline-flex items-center justify-center gap-2.5 rounded-2xl px-7 py-4 text-base font-bold text-app-1 transition-all duration-200 hover:-translate-y-0.5"
                >
                  <Stethoscope size={19} className="text-indigo-400" />
                  {ar ? "أنا طبيب / موظف عيادة" : "Doctor / Clinic Staff"}
                </Link>
              </div>

              {/* Trust Metrics Bar with Subtle Semantic Color Accents */}
              <div
                className="grid grid-cols-3 gap-8 sm:gap-12 w-full max-w-xl pt-2"
                style={{ borderTop: "1px solid rgba(148, 163, 184, 0.14)" }}
              >
                {[
                  {
                    value: ar ? "+٢,٥٠٠" : "2,500+",
                    label: ar ? "طبيب وعيادة" : "Doctors & Clinics",
                    dot: "#38bdf8",
                  },
                  {
                    value: ar ? "١٨" : "18",
                    label: ar ? "محافظة عراقية" : "Governorates",
                    dot: "#10b981",
                  },
                  {
                    value: ar ? "٢٤/٧" : "24/7",
                    label: ar ? "حجز وتنبيهات فورية" : "Instant Booking",
                    dot: "#f59e0b",
                  },
                ].map(({ value, label, dot }) => (
                  <div key={label} className="flex flex-col">
                    <span className="text-2xl sm:text-3xl font-black text-app-1 tracking-tight">
                      {value}
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-app-2 mt-1">
                      <span className="h-1.5 w-1.5 rounded-full shrink-0" style={{ background: dot }} />
                      {label}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* ── 3D Brand Sculpture Showcase Column ── */}
            <div className="welcome-mark relative flex items-center justify-center py-8">
              <div className="relative flex items-center justify-center w-full max-w-[460px] py-10 sm:py-12">
                <LivingBrandEmblem variant="hero" />

                {/* Floating Glass Card 1 — Warm Gold Rating + Violet Pulse */}
                <div className="welcome-float-card hidden sm:flex items-center gap-3 rounded-2xl backdrop-blur-xl px-4 py-3 absolute top-0 start-0 sm:-start-2 z-20">
                  <div
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white"
                    style={{ background: "linear-gradient(135deg, #4f46e5, #0ea5e9)" }}
                  >
                    <Activity size={18} />
                  </div>
                  <div className="text-start">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-extrabold text-app-1">
                        {ar ? "حجز مؤكد فوري" : "Instant Confirmed Slot"}
                      </span>
                      <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-amber-400">
                        <Star size={10} className="fill-amber-400 text-amber-400" /> 4.9
                      </span>
                    </div>
                    <p className="text-[11px] font-medium text-app-2">
                      {ar ? "٣٩ تخصصاً طبياً معتمداً" : "39 Verified Medical Specialties"}
                    </p>
                  </div>
                </div>

                {/* Floating Glass Card 2 — Crisp Emerald Live File Indicator */}
                <div className="welcome-float-card hidden sm:flex items-center gap-3 rounded-2xl backdrop-blur-xl px-4 py-3 absolute bottom-0 end-0 sm:-end-2 z-20">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400 font-black text-sm border border-emerald-500/30">
                    #04
                  </div>
                  <div className="text-start">
                    <p className="text-xs font-extrabold text-app-1">
                      {ar ? "ملف طبي وطابور حيّ" : "Live File & Queue"}
                    </p>
                    <p className="text-[11px] font-medium text-emerald-400 flex items-center gap-1">
                      <Clock size={11} />
                      {ar ? "تحديث فوري من الطبيب" : "Synced automatically"}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="relative z-10 mx-auto max-w-5xl welcome-divider" />

      {/* ════════════════════════════════════════════════════════════
          BENTO FEATURES GRID — Neutral Graphite Cards + Multi-Jewel Icons
      ════════════════════════════════════════════════════════════ */}
      <section id="features" className="welcome-section relative z-10">
        <div className="mx-auto max-w-7xl welcome-stack" style={{ gap: "4.5rem" }}>
          <div className="welcome-stack text-center max-w-2xl mx-auto" style={{ gap: "1rem" }}>
            <span className="inline-block text-xs font-extrabold tracking-wider uppercase text-emerald-400 bg-emerald-500/10 px-3.5 py-1 rounded-full border border-emerald-500/25 mb-3">
              {ar ? "لماذا طبيبي؟" : "Why Tabibee?"}
            </span>
            <h2 className="text-3xl sm:text-4xl font-black text-app-1 tracking-tight">
              {ar
                ? "منظومة صحية متكاملة بمعايير عالمية"
                : "A Complete Healthcare Ecosystem"}
            </h2>
            <p className="mt-4 text-sm sm:text-base text-app-2 leading-8">
              {ar
                ? "صُممت كل أداة في طبيبي لتمنح المريض تجربة حجز ورعاية سلسة، وتمنح الطبيب إدارة عيادة ذكية وعالية الكفاءة."
                : "Every detail is engineered to give patients effortless access to care and empower doctors with smart clinic tools."}
            </p>
          </div>

          <div className="welcome-grid cols-3">
            {features.map(({ icon: Icon, accent, titleAr, titleEn, descAr, descEn }) => (
              <div
                key={titleEn}
                className="welcome-bento-card welcome-tile welcome-stack group rounded-3xl transition-all duration-300 hover:-translate-y-1"
                style={{ gap: "1.15rem" }}
              >
                <div
                  className="flex h-13 w-13 items-center justify-center rounded-2xl transition-transform duration-300 group-hover:scale-105"
                  style={{
                    background: `color-mix(in srgb, ${accent} 14%, transparent)`,
                    border: `1px solid color-mix(in srgb, ${accent} 28%, transparent)`,
                  }}
                >
                  <Icon size={24} style={{ color: accent }} />
                </div>
                <h3 className="text-lg font-extrabold text-app-1 mb-2">
                  {ar ? titleAr : titleEn}
                </h3>
                <p className="text-sm leading-relaxed text-app-2">
                  {ar ? descAr : descEn}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className="relative z-10 mx-auto max-w-5xl welcome-divider" />

      {/* ════════════════════════════════════════════════════════════
          HOW IT WORKS — 3 Distinct Jewel-Accented Steps
      ════════════════════════════════════════════════════════════ */}
      <section id="how-it-works" className="welcome-section relative z-10">
        <div className="mx-auto max-w-6xl welcome-stack" style={{ gap: "4.5rem" }}>
          <div className="welcome-stack text-center max-w-xl mx-auto" style={{ gap: "1rem" }}>
            <span className="inline-block text-xs font-extrabold tracking-wider uppercase text-amber-400 bg-amber-500/10 px-3.5 py-1 rounded-full border border-amber-500/25 mb-3">
              {ar ? "كيف يعمل؟" : "How It Works"}
            </span>
            <h2 className="text-3xl sm:text-4xl font-black text-app-1 tracking-tight">
              {ar ? "ثلاث خطوات بسيطة وواضحة" : "Three Simple Steps"}
            </h2>
            <p className="mt-4 text-sm sm:text-base text-app-2 leading-8">
              {ar ? "من اختيار البوابة حتى وصول الملف الطبي، بخطوات واضحة." : "From choosing a portal to receiving the medical file, in clear steps."}
            </p>
          </div>

          <div className="welcome-grid cols-3">
            {steps.map(({ num, gradient, glow, titleAr, titleEn, descAr, descEn }) => (
              <div key={num} className="welcome-bento-card welcome-tile welcome-stack relative rounded-3xl" style={{ gap: "1.15rem" }}>
                <span
                  className="inline-flex h-12 w-12 items-center justify-center rounded-2xl text-base font-black text-white mb-5"
                  style={{
                    background: gradient,
                    boxShadow: `0 8px 22px ${glow}`,
                  }}
                >
                  {num}
                </span>
                <h3 className="text-lg font-extrabold text-app-1 mb-2">
                  {ar ? titleAr : titleEn}
                </h3>
                <p className="text-sm leading-relaxed text-app-2">
                  {ar ? descAr : descEn}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className="relative z-10 mx-auto max-w-5xl welcome-divider" />

      {/* ════════════════════════════════════════════════════════════
          FOR PATIENTS (Emerald-Cyan) & FOR DOCTORS (Executive Indigo-Gold)
      ════════════════════════════════════════════════════════════ */}
      <section id="portals" className="welcome-section relative z-10">
        <div className="mx-auto max-w-7xl welcome-grid cols-2">
          {/* For Patients — Emerald & Sky Harmony */}
          <div className="welcome-patient-card welcome-frame welcome-stack rounded-[2rem] relative overflow-hidden justify-between" style={{ gap: "2.5rem" }}>
            <div className="welcome-stack" style={{ gap: "1.35rem" }}>
              <div className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-400 border border-emerald-500/25">
                <User size={26} />
              </div>
              <h3 className="text-2xl sm:text-3xl font-black text-app-1 mb-2.5">
                {ar ? "بوابة المرضى" : "For Patients"}
              </h3>
              <p className="text-sm sm:text-base text-app-2 leading-8">
                {ar
                  ? "اعثر على الطبيب الأنسب في محافظتك واحتفظ بملف طبي مستقل من كل طبيب تزوره."
                  : "Find the right specialist and maintain a live medical file for every doctor you visit."}
              </p>
              <ul className="welcome-stack" style={{ gap: "1.15rem" }}>
                {[
                  ar
                    ? "بحث ذكي بالاسم أو التخصص الدقيق أو المحافظة"
                    : "Smart search by doctor name, specialty, or governorate",
                  ar
                    ? "خريطة تفاعلية تعرض موقع العيادة الدقيق وأقرب الأطباء إليك"
                    : "Interactive clinic map showing exact locations near you",
                  ar
                    ? "ملف طبي خاص ومستقل لكل طبيب تزوره يتحدّث تلقائياً بعد كل كشف"
                    : "Dedicated per-doctor medical file automatically updated after visits",
                  ar
                    ? "عرض وتنزيل الوصفات والتحاليل والأشعة والتقارير بصيغة PDF"
                    : "View & download prescriptions, lab scans, and PDF reports",
                ].map((item) => (
                  <li key={item} className="flex items-start gap-3 text-sm font-medium text-app-1">
                    <CheckCircle2 size={18} className="text-emerald-400 shrink-0 mt-0.5" />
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
                  background: "linear-gradient(135deg, #059669 0%, #0ea5e9 100%)",
                  boxShadow: "0 10px 24px rgba(16, 185, 129, 0.24)",
                }}
              >
                {ar ? "دخول بوابة المرضى" : "Explore Patient Portal"}
                <ChevronRight size={16} className={ar ? "rotate-180" : ""} />
              </Link>
            </div>
          </div>

          {/* For Doctors & Clinics — Executive Royal Indigo & Warm Amber-Champagne Card */}
          <div
            className="theme-fixed-dark welcome-frame welcome-stack rounded-[2rem] relative overflow-hidden text-white justify-between border border-indigo-400/25"
            style={{
              gap: "2.5rem",
              background:
                "linear-gradient(145deg, #11152c 0%, #171d3c 55%, #121a33 100%)",
              boxShadow: "0 24px 60px rgba(0, 0, 0, 0.36)",
            }}
          >
            <div
              className="pointer-events-none absolute -top-20 -end-20 h-64 w-64 rounded-full blur-3xl"
              style={{ background: "rgba(129, 140, 248, 0.20)" }}
              aria-hidden
            />
            <div
              className="pointer-events-none absolute -bottom-24 -start-16 h-56 w-56 rounded-full blur-3xl"
              style={{ background: "rgba(48, 176, 248, 0.12)" }}
              aria-hidden
            />
            <div className="welcome-stack relative" style={{ gap: "1.35rem" }}>
              <div className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-500/15 text-indigo-300 border border-indigo-400/25">
                <Stethoscope size={26} />
              </div>
              <h3 className="text-2xl sm:text-3xl font-black text-white mb-2.5">
                {ar ? "للأطباء والعيادات" : "For Doctors & Clinics"}
              </h3>
              <p className="text-sm sm:text-base text-slate-300 leading-8">
                {ar
                  ? "سجّل عيادتك، أكّد بريدك، ثم ارفع الهوية الموحدة وهوية النقابة. بعد القبول يظهر ملفك للمرضى، ولك 30 يوماً مجاناً لإدارة العيادة الكاملة. بعدها ينتهي الاشتراك ويُطلب التجديد والدفع."
                  : "Register your clinic, confirm your email, then upload the unified ID and syndicate card. After approval patients can find you, and the first 30 days of full clinic management are free. After that the subscription ends and renewal is required."}
              </p>
              <ul className="welcome-stack" style={{ gap: "1.15rem" }}>
                {[
                  ar
                    ? "إدارة الطابور المباشر، الاستقبال، وشاشة عرض بانورامية ذكية"
                    : "Live queue desk, reception workflow, and panoramic smart display",
                  ar
                    ? "مزامنة تلقائية لملف المريض الطبي والوصفات والتحاليل بعد الكشف"
                    : "Automatic sync of patient medical records, prescriptions & labs",
                  ar
                    ? "صفحة رسمية للعيادة على الخريطة ونشر مقالات وقصص طبية"
                    : "Verified map profile plus medical posts, stories, and shareable link",
                  ar
                    ? "أرشيف كامل للزيارات وتقارير مالية وإحصائيات دقيقة"
                    : "Complete visit archive, financial reports, and performance insights",
                ].map((item) => (
                  <li key={item} className="flex items-start gap-3 text-sm font-medium text-slate-100">
                    <CheckCircle2 size={18} className="text-amber-400 shrink-0 mt-0.5" />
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
                  background: "linear-gradient(135deg, #4ec4ff 0%, #30b0f8 100%)",
                  boxShadow: "0 10px 24px rgba(48, 176, 248, 0.25)",
                }}
              >
                {ar ? "سجّل عيادتك" : "Register your clinic"}
                <ChevronRight size={16} className={ar ? "rotate-180" : ""} />
              </Link>
              <Link
                href={`/${locale}/login`}
                className="inline-flex items-center gap-2 rounded-2xl px-6 py-3.5 text-sm font-bold text-white bg-white/8 hover:bg-white/14 border border-white/14 transition"
              >
                {ar ? "تسجيل الدخول" : "Staff Sign In"}
              </Link>
            </div>
          </div>
        </div>
      </section>

      <div className="relative z-10 mx-auto max-w-5xl welcome-divider" />

      {/* ════════════════════════════════════════════════════════════
          CLOSING BRAND STATEMENT & SEAMLESS FOOTER
      ════════════════════════════════════════════════════════════ */}
      <section className="welcome-section relative z-10">
        <div className="welcome-stack mx-auto max-w-3xl items-center text-center" style={{ gap: "1.35rem" }}>
          <div>
            <LivingBrandEmblem variant="section" />
          </div>
          <p className="text-sm sm:text-base font-bold tracking-wide text-sky-400">
            {ar
              ? "المنصة الطبية الرقمية المتكاملة في العراق · ١٨ محافظة"
              : "Iraq's connected digital health platform · 18 governorates"}
          </p>
          <h2 className="text-2xl sm:text-3xl font-black text-app-1 mb-4">
            {ar ? "طبيبي — الرعاية الصحية أقرب إليك" : "Tabibee — Healthcare Closer to You"}
          </h2>
          <p className="text-sm sm:text-base text-app-2 leading-8 mb-10">
            {ar
              ? "منصة طبية رقمية عراقية تربط المرضى بالأطباء والعيادات في جميع المحافظات بأعلى معايير الموثوقية والسهولة والأمان."
              : "An Iraqi digital health platform connecting patients with verified doctors and clinics across every governorate."}
          </p>
          <div className="flex flex-col sm:flex-row gap-3.5 justify-center w-full sm:w-auto">
            <Link
              href={`/${locale}/patient`}
              className="inline-flex items-center justify-center gap-2 rounded-2xl px-8 py-3.5 text-sm font-bold text-white transition hover:brightness-105"
              style={{
                background: "linear-gradient(135deg, #0284c7 0%, #10b981 100%)",
                boxShadow: "0 10px 26px rgba(14, 165, 233, 0.24)",
              }}
            >
              <User size={17} />
              {ar ? "ابدأ كمريض" : "Start as Patient"}
            </Link>
            <Link
              href={`/${locale}/login`}
              className="welcome-bento-card inline-flex items-center justify-center gap-2 rounded-2xl px-8 py-3.5 text-sm font-bold text-app-1 transition"
            >
              <Stethoscope size={17} className="text-indigo-400" />
              {ar ? "دخول الطاقم الطبي" : "Medical Staff Login"}
            </Link>
          </div>
        </div>
      </section>

      <footer className="welcome-header relative z-10 px-5 py-7 text-center backdrop-blur-xl">
        <div className="mx-auto max-w-7xl flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/branding/logo-opt1-cutout.webp"
              alt=""
              className="h-7 w-7 object-contain"
            />
            <span className="text-sm font-black text-app-1">
              {ar ? "طبيبي" : "Tabibee"}
            </span>
            <span className="text-xs text-app-3">
              &copy; 2026 · {ar ? "جميع الحقوق محفوظة" : "All rights reserved"}
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-5 text-xs font-semibold text-app-2">
            <Link href="/ar" className="hover:text-app-1 transition">
              العربية
            </Link>
            <Link href="/en" className="hover:text-app-1 transition">
              English
            </Link>
            <Link href={`/${locale}/patient`} className="hover:text-app-1 transition">
              {ar ? "بوابة المريض" : "Patient Portal"}
            </Link>
            <Link href={`/${locale}/login`} className="hover:text-app-1 transition">
              {ar ? "دخول الأطباء" : "Doctor Login"}
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
