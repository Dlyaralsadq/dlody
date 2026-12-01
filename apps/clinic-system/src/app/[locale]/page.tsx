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

  const features = [
    {
      icon: MapPin,
      accent: "#0ea5e9",
      titleAr: "خريطة الأطباء التفاعلية",
      titleEn: "Interactive Doctors Map",
      descAr:
        "اكتشف الأطباء المعتمدين في محافظتك على خريطة ذكية تعرض الموقع الدقيق للعيادة والمسافة الفعلية وأوقات الدوام.",
      descEn:
        "Explore verified doctors in your governorate on a live map with exact clinic locations, distance, and working hours.",
    },
    {
      icon: CalendarDays,
      accent: "#06b6d4",
      titleAr: "حجز فوري ومؤكد للمواعيد",
      titleEn: "Instant Confirmed Booking",
      descAr:
        "احجز موعدك في ثوانٍ معدودة واحصل على تأكيد فوري ورقم الحجز مع تنبيهات ذكية قبل موعد الزيارة.",
      descEn:
        "Book your appointment in seconds with instant confirmation, queue ticket, and automated visit reminders.",
    },
    {
      icon: Bell,
      accent: "#0284c7",
      titleAr: "طابور ذكي وتحديثات لحظية",
      titleEn: "Live Smart Queue & Alerts",
      descAr:
        "تابع دورك في العيادة مباشرة عبر هاتفك أو شاشة الانتظار الذكية وتلقَّ إشعاراً فورياً عند اقتراب دورك.",
      descEn:
        "Track your live turn from your phone or the clinic waiting screen with real-time notifications.",
    },
    {
      icon: Shield,
      accent: "#3b82f6",
      titleAr: "ملف طبي رقمي لكل طبيب تزوره",
      titleEn: "Per-Doctor Live Medical Files",
      descAr:
        "يصل ملفك الطبي تلقائياً من عيادة كل طبيب تزوره ويتحدّث فوراً بالتشخيص والوصفات والتحاليل والأشعة.",
      descEn:
        "Automatically receive a dedicated live medical file from every doctor you visit, with prescriptions and labs.",
    },
    {
      icon: Search,
      accent: "#14b8a6",
      titleAr: "مجتمع ومحتوى طبي موثوق",
      titleEn: "Verified Medical Community",
      descAr:
        "تابع النصائح والمنشورات والقصص اليومية من نخبة الأطباء المعتمدين في مختلف التخصصات الطبية.",
      descEn:
        "Follow daily medical insights, posts, and stories published directly by board-verified specialists.",
    },
    {
      icon: Stethoscope,
      accent: "#0284c7",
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
      titleAr: "تجربة رعاية وملف طبي متصل",
      titleEn: "Seamless Connected Care",
      descAr: "من لحظة الحجز والطابور الذكي وحتى إرسال وتحديث ملفك الطبي والوصفات تلقائياً في حسابك.",
      descEn: "From booking and live queue tracking to automatic delivery of your medical file and prescriptions.",
    },
  ];

  return (
    <div
      className="min-h-screen overflow-x-hidden selection:bg-sky-500/20"
      style={{ background: "var(--bg-root)", color: "var(--text-1)" }}
      dir={ar ? "rtl" : "ltr"}
    >
      {/* ════════════════════════════════════════════════════════════
          GLOBAL FLAGSHIP HEADER — Frameless 3D Brand Mark + Dark/Light Toggle
      ════════════════════════════════════════════════════════════ */}
      <header
        className="sticky top-0 z-50 backdrop-blur-2xl"
        style={{
          background: "color-mix(in srgb, var(--bg-surface) 84%, transparent)",
          borderBottom: "1px solid var(--border)",
        }}
      >
        <div className="mx-auto flex h-18 max-w-7xl items-center justify-between gap-3 px-4 sm:px-8 py-3">
          {/* Brand Logo — Floating cleanly with ZERO border or box */}
          <Link href={`/${locale}`} className="group flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/branding/logo-opt1-cutout.webp"
              alt="Tabibee"
              draggable={false}
              className="h-10 w-10 sm:h-11 sm:w-11 object-contain select-none transition-transform duration-300 group-hover:scale-105"
              style={{ filter: "drop-shadow(0 6px 14px rgba(2, 132, 199, 0.24))" }}
            />
            <div className="flex flex-col">
              <span className="text-lg sm:text-xl font-black tracking-tight text-app-1 leading-none">
                {ar ? "طبيبي" : "Tabibee"}
              </span>
              <span className="text-[10px] font-semibold text-sky-500 mt-0.5 hidden sm:block">
                {ar ? "المنصة الطبية الرقمية" : "Digital Health Platform"}
              </span>
            </div>
          </Link>

          {/* Center Navigation Links (Desktop) */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-semibold text-app-2">
            <a href="#features" className="hover:text-sky-500 transition-colors">
              {ar ? "المميزات" : "Features"}
            </a>
            <a href="#how-it-works" className="hover:text-sky-500 transition-colors">
              {ar ? "كيف يعمل" : "How it Works"}
            </a>
            <a href="#portals" className="hover:text-sky-500 transition-colors">
              {ar ? "للأطباء والمرضى" : "Portals"}
            </a>
          </nav>

          {/* Actions, Theme Switcher & Language Switcher */}
          <div className="flex items-center gap-2">
            {/* Dark / Light Theme Option */}
            <ThemeToggle locale={locale} compact />

            <div
              className="flex items-center rounded-full p-0.5"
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
              className="hidden lg:inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition hover:opacity-90"
              style={{
                background: "var(--bg-surface)",
                border: "1px solid var(--border)",
                color: "var(--text-1)",
              }}
            >
              <Stethoscope size={14} className="text-sky-500" />
              {ar ? "دخول الأطباء" : "Doctor Login"}
            </Link>

            <Link
              href={`/${locale}/patient`}
              className="inline-flex items-center gap-1.5 rounded-xl px-3.5 sm:px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:brightness-105"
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
          Supports both Luminous Pearl-Sky (Light) & Midnight Cosmos (Dark)
      ════════════════════════════════════════════════════════════ */}
      <section className="welcome-hero relative overflow-hidden pt-10 pb-20 sm:pt-16 sm:pb-28 lg:pt-20 lg:pb-32">
        {/* Soft atmospheric light blooms — zero circles/rings/borders */}
        <div className="pointer-events-none absolute inset-0" aria-hidden>
          <div
            className="absolute -top-32 end-[-8%] h-[560px] w-[560px] rounded-full blur-[130px]"
            style={{ background: "rgba(56, 189, 248, 0.16)" }}
          />
          <div
            className="absolute top-1/3 start-[-10%] h-[460px] w-[460px] rounded-full blur-[130px]"
            style={{ background: "rgba(14, 165, 233, 0.10)" }}
          />
        </div>

        <div className="relative z-10 mx-auto max-w-7xl px-5 sm:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 items-center gap-12 lg:gap-8">
            {/* ── Editorial Copy Column ── */}
            <div className="lg:col-span-7 flex flex-col items-center lg:items-start text-center lg:text-start order-2 lg:order-1">
              <div
                className="inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-bold mb-6"
                style={{
                  background: "var(--bg-surface)",
                  border: "1px solid var(--border)",
                  color: "var(--text-1)",
                  boxShadow: "var(--shadow-sm)",
                }}
              >
                <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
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
                          "linear-gradient(135deg, #0284c7 0%, #0ea5e9 48%, #06b6d4 100%)",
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
                          "linear-gradient(135deg, #0284c7 0%, #0ea5e9 48%, #06b6d4 100%)",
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

              <p className="mt-5 text-base sm:text-lg text-app-2 max-w-xl leading-relaxed font-medium">
                {ar
                  ? "تجمع منصة طبيبي المرضى بأمهر الأطباء والعيادات المعتمدة في جميع محافظات العراق عبر خريطة تفاعلية دقيقة، حجز فوري، طابور انتظار ذكي، وملف طبي رقمي يصل إليك تلقائياً من كل طبيب تزوره."
                  : "Tabibee connects patients with verified specialists across Iraq through a precision map, instant booking, live smart queue, and automatic per-doctor medical files."}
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
                  className="inline-flex items-center justify-center gap-2.5 rounded-2xl px-7 py-4 text-base font-bold transition-all duration-200 hover:-translate-y-0.5"
                  style={{
                    background: "var(--bg-surface)",
                    border: "1px solid var(--border)",
                    color: "var(--text-1)",
                    boxShadow: "var(--shadow-sm)",
                  }}
                >
                  <Stethoscope size={19} className="text-sky-500" />
                  {ar ? "أنا طبيب / موظف عيادة" : "Doctor / Clinic Staff"}
                </Link>
              </div>

              {/* Trust Metrics Bar */}
              <div
                className="mt-10 pt-8 grid grid-cols-3 gap-6 sm:gap-10 w-full max-w-lg"
                style={{ borderTop: "1px solid var(--border)" }}
              >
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
                    <span className="text-2xl sm:text-3xl font-black text-app-1 tracking-tight">
                      {value}
                    </span>
                    <span className="text-xs font-semibold text-app-3 mt-0.5">
                      {label}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* ── 3D Brand Sculpture Showcase Column ── */}
            <div className="lg:col-span-5 relative flex items-center justify-center order-1 lg:order-2 py-2 sm:py-6">
              <div className="relative flex items-center justify-center w-full max-w-[440px]">
                {/* THE CHOSEN DESIGN #1 LIVING SCULPTURE — Frameless, Blended, Animated */}
                <LivingBrandEmblem variant="hero" />

                {/* Floating Frosted Glass UI Card 1 */}
                <div className="welcome-float-card hidden sm:flex items-center gap-3 rounded-2xl backdrop-blur-xl px-4 py-3 absolute -top-2 -start-4 z-20">
                  <div
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white"
                    style={{ background: "linear-gradient(135deg, #0284c7, #06b6d4)" }}
                  >
                    <Activity size={18} />
                  </div>
                  <div className="text-start">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-extrabold text-app-1">
                        {ar ? "حجز مؤكد فوري" : "Instant Confirmed Slot"}
                      </span>
                      <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-amber-500">
                        <Star size={10} className="fill-amber-400 text-amber-400" /> 4.9
                      </span>
                    </div>
                    <p className="text-[11px] font-medium text-app-3">
                      {ar ? "٣٩ تخصصاً طبياً معتمداً" : "39 Verified Medical Specialties"}
                    </p>
                  </div>
                </div>

                {/* Floating Frosted Glass UI Card 2 */}
                <div className="welcome-float-card hidden sm:flex items-center gap-3 rounded-2xl backdrop-blur-xl px-4 py-3 absolute -bottom-3 -end-2 z-20">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-500 font-black text-sm border border-emerald-500/25">
                    #04
                  </div>
                  <div className="text-start">
                    <p className="text-xs font-extrabold text-app-1">
                      {ar ? "ملف طبي وطابور حيّ" : "Live File & Queue"}
                    </p>
                    <p className="text-[11px] font-medium text-emerald-500 flex items-center gap-1">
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

      {/* ════════════════════════════════════════════════════════════
          BENTO FEATURES GRID
      ════════════════════════════════════════════════════════════ */}
      <section
        id="features"
        className="py-20 sm:py-24 px-5 sm:px-8"
        style={{
          background: "var(--bg-surface)",
          borderTop: "1px solid var(--border)",
        }}
      >
        <div className="mx-auto max-w-7xl">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <span className="inline-block text-xs font-extrabold tracking-wider uppercase text-sky-500 bg-sky-500/10 px-3.5 py-1 rounded-full border border-sky-500/20 mb-3">
              {ar ? "لماذا طبيبي؟" : "Why Tabibee?"}
            </span>
            <h2 className="text-3xl sm:text-4xl font-black text-app-1 tracking-tight">
              {ar
                ? "منظومة صحية متكاملة بمعايير عالمية"
                : "A Complete Healthcare Ecosystem"}
            </h2>
            <p className="mt-3 text-sm sm:text-base text-app-2 leading-relaxed">
              {ar
                ? "صُممت كل أداة في طبيبي لتمنح المريض تجربة حجز ورعاية سلسة، وتمنح الطبيب إدارة عيادة ذكية وعالية الكفاءة."
                : "Every detail is engineered to give patients effortless access to care and empower doctors with smart clinic tools."}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map(({ icon: Icon, accent, titleAr, titleEn, descAr, descEn }) => (
              <div
                key={titleEn}
                className="welcome-bento-card group rounded-3xl p-7 transition-all duration-300 hover:-translate-y-1"
              >
                <div
                  className="flex h-13 w-13 items-center justify-center rounded-2xl mb-5 transition-transform duration-300 group-hover:scale-105"
                  style={{
                    background: `color-mix(in srgb, ${accent} 14%, transparent)`,
                    border: `1px solid color-mix(in srgb, ${accent} 24%, transparent)`,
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

      {/* ════════════════════════════════════════════════════════════
          HOW IT WORKS — 3 Seamless Steps
      ════════════════════════════════════════════════════════════ */}
      <section
        id="how-it-works"
        className="welcome-steps-band py-20 sm:py-24 px-5 sm:px-8"
        style={{ borderTop: "1px solid var(--border)" }}
      >
        <div className="mx-auto max-w-6xl">
          <div className="text-center max-w-xl mx-auto mb-16">
            <span className="inline-block text-xs font-extrabold tracking-wider uppercase text-sky-500 bg-sky-500/10 px-3.5 py-1 rounded-full border border-sky-500/20 mb-3">
              {ar ? "كيف يعمل؟" : "How It Works"}
            </span>
            <h2 className="text-3xl sm:text-4xl font-black text-app-1 tracking-tight">
              {ar ? "ثلاث خطوات بسيطة وواضحة" : "Three Simple Steps"}
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
            {steps.map(({ num, titleAr, titleEn, descAr, descEn }) => (
              <div
                key={num}
                className="relative rounded-3xl p-7"
                style={{
                  background: "var(--bg-surface)",
                  border: "1px solid var(--border)",
                  boxShadow: "var(--shadow-card)",
                }}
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

      {/* ════════════════════════════════════════════════════════════
          FOR PATIENTS & FOR DOCTORS — Flagship Dual Portals
      ════════════════════════════════════════════════════════════ */}
      <section
        id="portals"
        className="py-20 sm:py-24 px-5 sm:px-8"
        style={{
          background: "var(--bg-surface)",
          borderTop: "1px solid var(--border)",
        }}
      >
        <div className="mx-auto max-w-7xl grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* For Patients */}
          <div className="welcome-patient-card rounded-[2rem] p-8 sm:p-10 relative overflow-hidden flex flex-col justify-between">
            <div>
              <div
                className="inline-flex h-14 w-14 items-center justify-center rounded-2xl text-sky-500 shadow-sm mb-6"
                style={{
                  background: "var(--bg-surface)",
                  border: "1px solid var(--border)",
                }}
              >
                <User size={26} />
              </div>
              <h3 className="text-2xl sm:text-3xl font-black text-app-1 mb-2.5">
                {ar ? "بوابة المرضى" : "For Patients"}
              </h3>
              <p className="text-sm sm:text-base text-app-2 mb-7">
                {ar
                  ? "اعثر على الطبيب الأنسب في محافظتك واحتفظ بملف طبي مستقل من كل طبيب تزوره."
                  : "Find the right specialist and maintain a live medical file for every doctor you visit."}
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
                    ? "ملف طبي خاص ومستقل لكل طبيب تزوره يتحدّث تلقائياً بعد كل كشف"
                    : "Dedicated per-doctor medical file automatically updated after visits",
                  ar
                    ? "عرض وتنزيل الوصفات والتحاليل والأشعة والتقارير بصيغة PDF"
                    : "View & download prescriptions, lab scans, and PDF reports",
                ].map((item) => (
                  <li key={item} className="flex items-start gap-3 text-sm font-medium text-app-1">
                    <CheckCircle2 size={18} className="text-sky-500 shrink-0 mt-0.5" />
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
            className="theme-fixed-dark rounded-[2rem] p-8 sm:p-10 relative overflow-hidden text-white flex flex-col justify-between"
            style={{
              background:
                "linear-gradient(145deg, #071936 0%, #0b2954 55%, #0c3b6e 100%)",
              boxShadow: "0 24px 60px rgba(7, 25, 54, 0.22)",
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
                    ? "إدارة الطابور المباشر، الاستقبال، وشاشة عرض مبسطة وعالمية"
                    : "Live queue desk, reception workflow, and minimalist smart display",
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
        className="welcome-closing py-18 sm:py-22 px-5 sm:px-8"
        style={{ borderTop: "1px solid var(--border)" }}
      >
        <div className="mx-auto max-w-2xl text-center flex flex-col items-center">
          <div className="mb-3">
            <LivingBrandEmblem variant="section" />
          </div>
          <h2 className="text-2xl sm:text-3xl font-black text-app-1 mb-3">
            {ar ? "طبيبي — الرعاية الصحية أقرب إليك" : "Tabibee — Healthcare Closer to You"}
          </h2>
          <p className="text-sm sm:text-base text-app-2 leading-relaxed mb-8">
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
              className="inline-flex items-center justify-center gap-2 rounded-2xl px-8 py-3.5 text-sm font-bold transition"
              style={{
                background: "var(--bg-surface)",
                border: "1px solid var(--border)",
                color: "var(--text-1)",
              }}
            >
              <Stethoscope size={17} className="text-sky-500" />
              {ar ? "دخول الطاقم الطبي" : "Medical Staff Login"}
            </Link>
          </div>
        </div>
      </section>

      <footer
        className="px-5 py-7 text-center"
        style={{
          background: "var(--bg-surface)",
          borderTop: "1px solid var(--border)",
        }}
      >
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
            <Link href="/ar" className="hover:text-sky-500 transition">
              العربية
            </Link>
            <Link href="/en" className="hover:text-sky-500 transition">
              English
            </Link>
            <Link href={`/${locale}/patient`} className="hover:text-sky-500 transition">
              {ar ? "بوابة المريض" : "Patient Portal"}
            </Link>
            <Link href={`/${locale}/login`} className="hover:text-sky-500 transition">
              {ar ? "دخول الأطباء" : "Doctor Login"}
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
