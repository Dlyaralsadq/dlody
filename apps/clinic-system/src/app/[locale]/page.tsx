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
  Activity,
  CheckCircle2,
  Sparkles,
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
      color: "#38bdf8",
      glow: "rgba(56,189,248,.18)",
      titleAr: "خريطة الأطباء التفاعلية",
      titleEn: "Interactive Doctors Map",
      descAr: "اكتشف الأطباء في محافظتك على خريطة ذكية بالموقع الدقيق للعيادة والمسافة الفعلية",
      descEn: "Find doctors in your governorate on a live interactive map with exact clinic locations",
    },
    {
      icon: CalendarDays,
      color: "#22d3ee",
      glow: "rgba(34,211,238,.16)",
      titleAr: "حجز فوري للمواعيد",
      titleEn: "Instant Booking",
      descAr: "احجز موعدك في ثوانٍ واحصل على تأكيد فوري مع تذكيرات تلقائية قبل الموعد",
      descEn: "Book your appointment in seconds with instant confirmation and smart reminders",
    },
    {
      icon: Search,
      color: "#2dd4bf",
      glow: "rgba(45,212,191,.16)",
      titleAr: "مجتمع ومحتوى طبي موثوق",
      titleEn: "Trusted Medical Feed",
      descAr: "تابع منشورات وقصص الأطباء المعتمدين، تعرّف على تخصصاتهم، وابحث بسهولة",
      descEn: "Follow verified doctor posts and stories, explore specialties, and search effortlessly",
    },
    {
      icon: Bell,
      color: "#60a5fa",
      glow: "rgba(96,165,250,.16)",
      titleAr: "تنبيهات وطابور ذكي",
      titleEn: "Smart Queue & Alerts",
      descAr: "تابع دورك في العيادة وتلقَّ إشعارات فورية بتحديثات موعدك لحظة بلحظة",
      descEn: "Track your clinic queue and receive instant real-time updates for your visit",
    },
    {
      icon: Shield,
      color: "#818cf8",
      glow: "rgba(129,140,248,.18)",
      titleAr: "ملف طبي رقمي آمن",
      titleEn: "Secure Medical File",
      descAr: "حفظ التاريخ المرضي والتشخيصات والوصفات والتحاليل وملفات PDF بأعلى معايير الأمان",
      descEn: "Diagnoses, prescriptions, lab results, and PDFs stored with enterprise-grade privacy",
    },
    {
      icon: Stethoscope,
      color: "#0ea5e9",
      glow: "rgba(14,165,233,.18)",
      titleAr: "نظام متكامل لإدارة العيادة",
      titleEn: "Full Clinic OS",
      descAr: "للأطباء: إدارة الطابور، الاستقبال، الفحوصات التخصصية، الأرشيف، والتقارير المالية",
      descEn: "For doctors: live queue, reception desk, specialty test workflows, archive, and reports",
    },
  ];

  const steps = [
    {
      num: "١",
      numEn: "1",
      titleAr: "أنشئ حسابك",
      titleEn: "Create your account",
      descAr: "سجّل كمريض أو طبيب في أقل من دقيقة",
      descEn: "Sign up as a patient or doctor in under a minute",
    },
    {
      num: "٢",
      numEn: "2",
      titleAr: "اكتشف أو أضف عيادتك",
      titleEn: "Discover or add your clinic",
      descAr: "ابحث عن الأطباء على الخريطة أو فعّل صفحة عيادتك",
      descEn: "Explore doctors on the map or launch your digital clinic",
    },
    {
      num: "٣",
      numEn: "3",
      titleAr: "احجز أو استقبل المرضى",
      titleEn: "Book or manage visits",
      descAr: "تجربة صحية رقمية متصلة وسلسة من الحجز حتى الكشف",
      descEn: "A seamless connected care flow from booking to consultation",
    },
  ];

  return (
    <div
      className="min-h-screen overflow-x-hidden"
      style={{ background: "#050814", color: "var(--text-1)" }}
      dir={ar ? "rtl" : "ltr"}
    >
      {/* Inline keyframes for subtle orbital hero motion */}
      <style>{`
        @keyframes heroFloat {
          0%, 100% { transform: translateY(0px) scale(1); }
          50% { transform: translateY(-10px) scale(1.015); }
        }
        @keyframes orbitSpinSlow {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        @keyframes orbitSpinReverse {
          from { transform: rotate(360deg); }
          to { transform: rotate(0deg); }
        }
        @keyframes pulseAura {
          0%, 100% { opacity: 0.55; transform: scale(0.96); }
          50% { opacity: 0.9; transform: scale(1.05); }
        }
      `}</style>

      {/* ════════════════════════════
          FLOATING GLASS NAVBAR
      ════════════════════════════ */}
      <header className="fixed top-0 inset-x-0 z-40 px-4 sm:px-8 pt-4 pointer-events-none">
        <div
          className="pointer-events-auto mx-auto flex max-w-6xl items-center justify-between gap-3 rounded-2xl px-4 py-2.5 backdrop-blur-2xl"
          style={{
            background: "rgba(6, 12, 28, 0.72)",
            border: "1px solid rgba(56, 189, 248, 0.14)",
            boxShadow: "0 12px 40px rgba(0, 0, 0, 0.45)",
          }}
        >
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#00061c] ring-1 ring-cyan-400/35 shadow-[0_0_20px_rgba(34,211,238,0.28)]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/branding/logo-icon.webp" alt="" className="h-full w-full object-cover" />
            </span>
            <span className="text-base font-black tracking-tight text-white">
              {ar ? "طبيبي" : "Tabibee"}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center rounded-full p-0.5 border border-white/10 bg-white/[0.03]">
              <Link
                href="/ar"
                className={`text-[11px] font-semibold px-2.5 py-1 rounded-full transition ${
                  locale === "ar"
                    ? "bg-sky-500/20 text-cyan-200 border border-cyan-400/30"
                    : "text-white/45 hover:text-white/80"
                }`}
              >
                العربية
              </Link>
              <Link
                href="/en"
                className={`text-[11px] font-semibold px-2.5 py-1 rounded-full transition ${
                  locale === "en"
                    ? "bg-sky-500/20 text-cyan-200 border border-cyan-400/30"
                    : "text-white/45 hover:text-white/80"
                }`}
              >
                EN
              </Link>
            </div>

            <Link
              href={`/${locale}/login`}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold text-cyan-100 transition hover:bg-white/10"
              style={{
                border: "1px solid rgba(56,189,248,0.25)",
                background: "rgba(14,165,233,0.1)",
              }}
            >
              <Stethoscope size={13} className="text-cyan-300" />
              {ar ? "بوابة الأطباء" : "Doctor Portal"}
            </Link>
          </div>
        </div>
      </header>

      {/* ════════════════════════════
          WORLD-CLASS FLAGSHIP HERO
      ════════════════════════════ */}
      <section className="relative min-h-screen flex items-center justify-center px-5 pt-28 pb-20 overflow-hidden">
        {/* Multi-layered cosmic medical aurora */}
        <div className="absolute inset-0 pointer-events-none" aria-hidden>
          <div
            className="absolute -top-28 left-1/2 -translate-x-1/2 w-[920px] h-[540px] rounded-full blur-[150px]"
            style={{ background: "radial-gradient(circle, rgba(14,165,233,0.18) 0%, rgba(37,99,235,0.08) 50%, transparent 75%)" }}
          />
          <div
            className="absolute top-1/4 -end-24 w-[520px] h-[520px] rounded-full blur-[130px]"
            style={{ background: "rgba(34,211,238,0.10)" }}
          />
          <div
            className="absolute bottom-0 -start-24 w-[460px] h-[420px] rounded-full blur-[120px]"
            style={{ background: "rgba(45,212,191,0.07)" }}
          />
          {/* Subtle architectural coordinate grid */}
          <div
            className="absolute inset-0 opacity-[0.025]"
            style={{
              backgroundImage:
                "linear-gradient(rgba(125,211,252,.6) 1px,transparent 1px),linear-gradient(90deg,rgba(125,211,252,.6) 1px,transparent 1px)",
              backgroundSize: "64px 64px",
              maskImage: "radial-gradient(ellipse at center, black 35%, transparent 80%)",
              WebkitMaskImage: "radial-gradient(ellipse at center, black 35%, transparent 80%)",
            }}
          />
        </div>

        <div className="relative z-10 mx-auto grid w-full max-w-6xl grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-8">
          {/* ── HERO EMBLEM SHOWCASE STAGE (Top on mobile, Visual stage on desktop) ── */}
          <div className="order-1 lg:order-2 lg:col-span-6 flex items-center justify-center">
            <div className="relative flex items-center justify-center w-[300px] h-[300px] sm:w-[400px] sm:h-[400px] lg:w-[470px] lg:h-[470px]">
              {/* Deep bioluminescent back-aura */}
              <div
                className="absolute inset-10 rounded-full blur-3xl pointer-events-none"
                style={{
                  background: "radial-gradient(circle, rgba(34,211,238,0.34) 0%, rgba(2,132,199,0.22) 45%, transparent 75%)",
                  animation: "pulseAura 5s ease-in-out infinite",
                }}
              />

              {/* Outer slow-rotating precision orbital ring */}
              <svg
                viewBox="0 0 400 400"
                className="absolute inset-0 h-full w-full pointer-events-none opacity-45"
                style={{ animation: "orbitSpinSlow 38s linear infinite" }}
                aria-hidden
              >
                <defs>
                  <linearGradient id="heroOrbit1" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.65" />
                    <stop offset="50%" stopColor="#0284c7" stopOpacity="0.06" />
                    <stop offset="100%" stopColor="#2dd4bf" stopOpacity="0.55" />
                  </linearGradient>
                </defs>
                <circle cx="200" cy="200" r="186" fill="none" stroke="url(#heroOrbit1)" strokeWidth="1" strokeDasharray="8 10" />
                <circle cx="200" cy="14" r="3.5" fill="#22d3ee" />
                <circle cx="386" cy="200" r="2.5" fill="#2dd4bf" />
              </svg>

              {/* Inner counter-rotating glass ring */}
              <svg
                viewBox="0 0 400 400"
                className="absolute inset-6 h-[calc(100%-3rem)] w-[calc(100%-3rem)] pointer-events-none opacity-35"
                style={{ animation: "orbitSpinReverse 28s linear infinite" }}
                aria-hidden
              >
                <circle cx="200" cy="200" r="168" fill="none" stroke="rgba(56,189,248,0.28)" strokeWidth="1" />
                <circle cx="62" cy="104" r="3" fill="#38bdf8" />
              </svg>

              {/* Bespoke 3D Glass & Liquid-Light Hero Emblem — seamlessly blended into dark space */}
              <div
                className="relative w-[88%] h-[88%] flex items-center justify-center select-none"
                style={{ animation: "heroFloat 6s ease-in-out infinite" }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/branding/hero-emblem.webp"
                  alt="Tabibee Emblem"
                  draggable={false}
                  className="w-full h-full object-contain pointer-events-none"
                  style={{
                    mixBlendMode: "screen",
                    maskImage: "radial-gradient(circle, rgba(0,0,0,1) 50%, rgba(0,0,0,0.82) 66%, rgba(0,0,0,0) 84%)",
                    WebkitMaskImage: "radial-gradient(circle, rgba(0,0,0,1) 50%, rgba(0,0,0,0.82) 66%, rgba(0,0,0,0) 84%)",
                    filter: "drop-shadow(0 0 36px rgba(34,211,238,0.28)) contrast(1.06)",
                  }}
                />
              </div>

              {/* Floating Glass Telemetry Chip — Top */}
              <div
                className="hidden sm:flex items-center gap-2 rounded-2xl px-3.5 py-2 backdrop-blur-xl absolute top-6 -start-2 lg:-start-6 shadow-2xl"
                style={{
                  background: "rgba(8, 18, 42, 0.76)",
                  border: "1px solid rgba(34, 211, 238, 0.28)",
                  boxShadow: "0 12px 32px rgba(0,0,0,0.45)",
                }}
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-cyan-500/15 text-cyan-300">
                  <Activity size={15} />
                </span>
                <div className="text-start">
                  <p className="text-[11px] font-bold text-white leading-tight">
                    {ar ? "رعاية صحية متصلة" : "Connected Care"}
                  </p>
                  <p className="text-[10px] text-cyan-300/80">
                    {ar ? "حجز ومتابعة على مدار الساعة" : "24/7 Live Booking & Care"}
                  </p>
                </div>
              </div>

              {/* Floating Glass Telemetry Chip — Bottom */}
              <div
                className="hidden sm:flex items-center gap-2 rounded-2xl px-3.5 py-2 backdrop-blur-xl absolute bottom-6 -end-2 lg:-end-4 shadow-2xl"
                style={{
                  background: "rgba(8, 18, 42, 0.76)",
                  border: "1px solid rgba(45, 212, 191, 0.28)",
                  boxShadow: "0 12px 32px rgba(0,0,0,0.45)",
                }}
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-teal-500/15 text-teal-300">
                  <MapPin size={15} />
                </span>
                <div className="text-start">
                  <p className="text-[11px] font-bold text-white leading-tight">
                    {ar ? "جميع محافظات العراق" : "All 18 Governorates"}
                  </p>
                  <p className="text-[10px] text-teal-300/80">
                    {ar ? "موقع العيادة الدقيق على الخريطة" : "Verified clinic map pins"}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* ── HERO COPY & ACTIONS ── */}
          <div className="order-2 lg:order-1 lg:col-span-6 flex flex-col items-center lg:items-start text-center lg:text-start">
            <div
              className="inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-semibold mb-6"
              style={{
                border: "1px solid rgba(56,189,248,0.28)",
                background: "linear-gradient(90deg, rgba(14,165,233,0.14), rgba(45,212,191,0.08))",
                color: "#bae6fd",
              }}
            >
              <Sparkles size={13} className="text-cyan-300" />
              {ar ? "المنصة الطبية الرقمية المتكاملة في العراق" : "Iraq's Next-Gen Digital Healthcare Platform"}
            </div>

            <h1
              className="text-5xl sm:text-6xl lg:text-7xl font-black tracking-tight leading-[1.08]"
              style={{
                background: "linear-gradient(135deg, #ffffff 20%, #7dd3fc 62%, #2dd4bf 100%)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
                backgroundClip: "text",
              }}
            >
              {ar ? "طبيبي" : "Tabibee"}
            </h1>

            <p className="mt-4 text-xl sm:text-2xl lg:text-[1.7rem] font-extrabold text-white/90 max-w-xl leading-snug">
              {ar
                ? "نبض الرعاية الصحية الحديثة — ابحث عن طبيبك، احجز موعدك، وأدِر عيادتك بذكاء"
                : "Modern healthcare in motion — find top doctors, book instantly, and run your clinic smarter"}
            </p>

            <p className="mt-3.5 text-sm sm:text-base text-slate-400 max-w-lg leading-relaxed">
              {ar
                ? "منظومة طبية رقمية تجمع المرضى بأمهر الأطباء والعيادات في العراق عبر خريطة تفاعلية دقيقة، حجز فوري، وملف طبي إلكتروني متكامل."
                : "A unified health ecosystem connecting patients with verified doctors across Iraq through an interactive map, instant booking, and smart clinic tools."}
            </p>

            {/* Primary & Secondary CTAs */}
            <div className="mt-8 flex flex-col sm:flex-row gap-3.5 w-full max-w-md">
              <Link
                href={`/${locale}/patient`}
                className="group flex flex-1 items-center justify-center gap-2.5 rounded-2xl py-4 px-6 text-base font-bold text-slate-950 transition-all duration-200 hover:brightness-110 hover:-translate-y-0.5 active:scale-98"
                style={{
                  background: "linear-gradient(135deg, #38bdf8 0%, #22d3ee 55%, #2dd4bf 100%)",
                  boxShadow: "0 12px 36px rgba(34,211,238,0.35)",
                }}
              >
                <User size={18} className="stroke-[2.4]" />
                {ar ? "أنا مريض" : "I'm a Patient"}
                <ChevronRight size={16} className={ar ? "rotate-180" : ""} />
              </Link>
              <Link
                href={`/${locale}/login`}
                className="group flex flex-1 items-center justify-center gap-2.5 rounded-2xl py-4 px-6 text-base font-bold text-white transition-all duration-200 hover:bg-white/[0.09] hover:-translate-y-0.5 active:scale-98"
                style={{
                  border: "1px solid rgba(56,189,248,0.25)",
                  background: "rgba(15, 23, 42, 0.65)",
                  boxShadow: "0 8px 24px rgba(0,0,0,0.3)",
                }}
              >
                <Stethoscope size={18} className="text-cyan-300" />
                {ar ? "أنا طبيب / موظف" : "Doctor / Staff"}
              </Link>
            </div>

            {/* Glass KPI Strip */}
            <div
              className="mt-10 grid grid-cols-3 gap-4 rounded-2xl px-6 py-4 w-full max-w-md backdrop-blur-xl"
              style={{
                background: "rgba(255,255,255,0.025)",
                border: "1px solid rgba(255,255,255,0.07)",
              }}
            >
              {[
                { n: ar ? "+٢٥٠٠" : "2,500+", label: ar ? "طبيب وعيادة" : "Doctors" },
                { n: ar ? "١٨" : "18", label: ar ? "محافظة عراقية" : "Governorates" },
                { n: ar ? "٢٤/٧" : "24/7", label: ar ? "حجز فوري" : "Online Access" },
              ].map(({ n, label }) => (
                <div key={label} className="flex flex-col items-center lg:items-start gap-0.5">
                  <span className="text-xl sm:text-2xl font-black text-white">{n}</span>
                  <span className="text-[11px] text-slate-400">{label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ════════════════════════════
          FEATURES
      ════════════════════════════ */}
      <section className="px-5 py-20 max-w-6xl mx-auto">
        <div className="text-center mb-14 mx-auto">
          <p className="text-xs font-bold tracking-widest uppercase mb-3 text-cyan-400">
            {ar ? "لماذا طبيبي؟" : "Why Tabibee?"}
          </p>
          <h2 className="text-3xl sm:text-4xl font-black text-white">
            {ar ? "كل ما تحتاجه في مكان واحد" : "Everything you need in one place"}
          </h2>
          <p className="mt-3 text-sm text-white/45 max-w-md mx-auto leading-relaxed">
            {ar
              ? "منصة متكاملة صُمِّمت بأحدث التقنيات لتلبية احتياجات المرضى والأطباء في العراق"
              : "A complete platform engineered for patients and clinics across Iraq"}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {features.map(({ icon: Icon, color, glow, titleAr, titleEn, descAr, descEn }) => (
            <div
              key={titleEn}
              className="group rounded-2xl p-6 transition-all duration-200 hover:-translate-y-1 hover:shadow-xl"
              style={{
                border: "1px solid rgba(255,255,255,0.07)",
                background: "rgba(12, 18, 36, 0.72)",
              }}
            >
              <div
                className="flex h-12 w-12 items-center justify-center rounded-2xl mb-5 transition-transform duration-200 group-hover:scale-110"
                style={{
                  background: `color-mix(in srgb, ${color} 12%, transparent)`,
                  border: `1px solid color-mix(in srgb, ${color} 28%, transparent)`,
                  boxShadow: `0 4px 20px ${glow}`,
                }}
              >
                <Icon size={22} style={{ color }} />
              </div>
              <h3 className="font-bold text-white text-base mb-2">
                {ar ? titleAr : titleEn}
              </h3>
              <p className="text-sm leading-relaxed text-slate-400">
                {ar ? descAr : descEn}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* ════════════════════════════
          HOW IT WORKS
      ════════════════════════════ */}
      <section
        className="px-5 py-20"
        style={{ borderTop: "1px solid rgba(255,255,255,0.06)", borderBottom: "1px solid rgba(255,255,255,0.06)" }}
      >
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-14 mx-auto">
            <p className="text-xs font-bold tracking-widest uppercase mb-3 text-cyan-400">
              {ar ? "كيف يعمل؟" : "How it works"}
            </p>
            <h2 className="text-3xl sm:text-4xl font-black text-white">
              {ar ? "ثلاث خطوات بسيطة" : "Three simple steps"}
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-8 relative place-items-center sm:place-items-start">
            <div
              className="hidden sm:block absolute top-8 start-[18%] end-[18%] h-px"
              style={{ background: "linear-gradient(to end, transparent, rgba(56,189,248,0.28), rgba(45,212,191,0.28), transparent)" }}
            />

            {steps.map(({ num, numEn, titleAr, titleEn, descAr, descEn }, i) => (
              <div key={i} className="flex flex-col items-center text-center gap-4 relative">
                <div
                  className="relative z-10 flex h-16 w-16 items-center justify-center rounded-full text-2xl font-black text-slate-950"
                  style={{
                    background: "linear-gradient(135deg, #38bdf8, #2dd4bf)",
                    boxShadow: "0 8px 28px rgba(34,211,238,.35)",
                  }}
                >
                  {ar ? num : numEn}
                </div>
                <h3 className="font-bold text-white text-base">{ar ? titleAr : titleEn}</h3>
                <p className="text-sm leading-relaxed text-slate-400">
                  {ar ? descAr : descEn}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ════════════════════════════
          FOR PATIENTS / FOR DOCTORS
      ════════════════════════════ */}
      <section className="px-5 py-20 max-w-6xl mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* For patients */}
          <div
            className="rounded-3xl p-8 relative overflow-hidden"
            style={{
              background: "linear-gradient(135deg, rgba(14,165,233,.11) 0%, rgba(59,130,246,.06) 100%)",
              border: "1px solid rgba(56,189,248,.22)",
            }}
          >
            <div className="absolute -top-8 -end-8 w-32 h-32 rounded-full blur-3xl bg-sky-500/20 pointer-events-none" />
            <div
              className="inline-flex h-14 w-14 items-center justify-center rounded-2xl mb-6"
              style={{ background: "rgba(14,165,233,.18)", border: "1px solid rgba(56,189,248,.3)" }}
            >
              <User size={26} className="text-sky-300" />
            </div>
            <h3 className="text-2xl font-black text-white mb-2">
              {ar ? "للمرضى" : "For Patients"}
            </h3>
            <p className="text-sm mb-6 text-slate-300">
              {ar
                ? "كل ما تحتاجه للعثور على الطبيب المناسب وحجز موعدك"
                : "Everything you need to find the right doctor and book your appointment"}
            </p>
            <ul className="space-y-3 mb-8">
              {[
                ar ? "بحث سريع بالاسم أو التخصص أو المنطقة" : "Quick search by name, specialty, or area",
                ar ? "خريطة تفاعلية لعيادات قريبة منك" : "Interactive map of clinics near you",
                ar ? "استعراض ملفات الأطباء ومنشوراتهم والتقييمات" : "Browse doctor profiles, posts, and ratings",
                ar ? "حجز مباشر وتأكيد فوري" : "Direct booking with instant confirmation",
              ].map((item) => (
                <li key={item} className="flex items-start gap-3 text-sm text-slate-300">
                  <CheckCircle2 size={16} className="text-sky-400 shrink-0 mt-0.5" />
                  {item}
                </li>
              ))}
            </ul>
            <Link
              href={`/${locale}/patient`}
              className="inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-bold text-slate-950 transition hover:brightness-110"
              style={{ background: "linear-gradient(135deg, #38bdf8, #22d3ee)" }}
            >
              {ar ? "ابدأ الآن" : "Get started"}
              <ChevronRight size={16} className={ar ? "rotate-180" : ""} />
            </Link>
          </div>

          {/* For doctors */}
          <div
            className="rounded-3xl p-8 relative overflow-hidden"
            style={{
              background: "linear-gradient(135deg, rgba(45,212,191,.09) 0%, rgba(14,165,233,.06) 100%)",
              border: "1px solid rgba(45,212,191,.2)",
            }}
          >
            <div className="absolute -top-8 -start-8 w-32 h-32 rounded-full blur-3xl bg-teal-500/15 pointer-events-none" />
            <div
              className="inline-flex h-14 w-14 items-center justify-center rounded-2xl mb-6"
              style={{ background: "rgba(45,212,191,.15)", border: "1px solid rgba(45,212,191,.28)" }}
            >
              <Stethoscope size={26} className="text-teal-300" />
            </div>
            <h3 className="text-2xl font-black text-white mb-2">
              {ar ? "للأطباء والعيادات" : "For Doctors & Clinics"}
            </h3>
            <p className="text-sm mb-6 text-slate-300">
              {ar
                ? "نظام متكامل لإدارة عيادتك وتوسيع قاعدة مرضاك"
                : "Complete system to manage your clinic and grow your patient base"}
            </p>
            <ul className="space-y-3 mb-8">
              {[
                ar ? "جدولة المواعيد وإدارة طابور العيادة والاستقبال" : "Queue, reception, and calendar management",
                ar ? "ملفات المرضى والصور والتحاليل وملفات PDF" : "Electronic records with labs, images & PDFs",
                ar ? "نشر منشورات وقصص طبية ومشاركة رابط العيادة" : "Publish medical posts, stories & bio link",
                ar ? "تقارير وإحصائيات شاملة للعيادة" : "Clinic analytics and revenue reports",
              ].map((item) => (
                <li key={item} className="flex items-start gap-3 text-sm text-slate-300">
                  <CheckCircle2 size={16} className="text-teal-400 shrink-0 mt-0.5" />
                  {item}
                </li>
              ))}
            </ul>
            <Link
              href={`/${locale}/register`}
              className="inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-bold text-slate-950 transition hover:brightness-110"
              style={{ background: "linear-gradient(135deg, #2dd4bf, #38bdf8)" }}
            >
              {ar ? "سجّل عيادتك الآن" : "Register your clinic"}
              <ChevronRight size={16} className={ar ? "rotate-180" : ""} />
            </Link>
          </div>
        </div>
      </section>

      {/* ════════════════════════════
          ABOUT / FOOTER CTA
      ════════════════════════════ */}
      <section
        className="px-5 py-20"
        style={{ borderTop: "1px solid rgba(255,255,255,0.06)" }}
      >
        <div className="max-w-2xl mx-auto text-center">
          <div className="inline-flex h-20 w-20 items-center justify-center overflow-hidden rounded-[1.5rem] bg-[#00061c] ring-1 ring-cyan-400/35 shadow-[0_12px_44px_rgba(34,211,238,0.32)] mx-auto mb-6">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/branding/logo-icon.webp" alt="" className="h-full w-full object-cover" />
          </div>
          <h2 className="text-3xl sm:text-4xl font-black text-white mb-4">
            {ar ? "من نحن" : "About Tabibee"}
          </h2>
          <p className="text-sm leading-relaxed mb-8 text-slate-300">
            {ar
              ? "طبيبي منصة طبية رقمية عراقية تهدف إلى تسهيل الوصول إلى الرعاية الصحية. نربط المرضى بالأطباء من جميع محافظات العراق، ونوفر لهم أدوات حجز مواعيد سهلة وبيانات طبية موثوقة. للأطباء، نوفر نظام إدارة عيادات متكاملاً يساعدهم على تنظيم عملهم وتوسيع خدماتهم."
              : "Tabibee is an Iraqi digital medical platform designed to simplify access to healthcare. We connect patients with doctors from all Iraqi governorates, providing easy appointment booking tools and reliable medical data. For doctors, we offer a comprehensive clinic management system to organize their work and expand their services."}
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center mx-auto">
            <Link
              href={`/${locale}/patient`}
              className="inline-flex items-center justify-center gap-2 rounded-2xl px-8 py-4 text-base font-bold text-slate-950 transition hover:brightness-110 hover:-translate-y-0.5"
              style={{
                background: "linear-gradient(135deg, #38bdf8, #22d3ee, #2dd4bf)",
                boxShadow: "0 8px 32px rgba(34,211,238,.32)",
              }}
            >
              <User size={18} />
              {ar ? "ابدأ كمريض" : "Start as Patient"}
            </Link>
            <Link
              href={`/${locale}/login`}
              className="inline-flex items-center justify-center gap-2 rounded-2xl px-8 py-4 text-base font-bold transition hover:bg-white/[0.08] hover:-translate-y-0.5"
              style={{
                border: "1px solid rgba(56,189,248,.22)",
                background: "rgba(255,255,255,.04)",
                color: "var(--text-1)",
              }}
            >
              <Stethoscope size={18} className="text-cyan-300" />
              {ar ? "دخول الطاقم الطبي" : "Medical Staff Login"}
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer
        className="px-5 py-6 text-center"
        style={{ borderTop: "1px solid rgba(255,255,255,0.06)" }}
      >
        <div className="flex flex-wrap items-center justify-center gap-4 mb-3 mx-auto">
          <Link href="/ar" className="text-xs text-slate-400 hover:text-white transition">العربية</Link>
          <span className="text-slate-700">·</span>
          <Link href="/en" className="text-xs text-slate-400 hover:text-white transition">English</Link>
          <span className="text-slate-700">·</span>
          <Link href={`/${locale}/patient`} className="text-xs text-slate-400 hover:text-white transition">
            {ar ? "بوابة المريض" : "Patient Portal"}
          </Link>
          <span className="text-slate-700">·</span>
          <Link href={`/${locale}/login`} className="text-xs text-slate-400 hover:text-white transition">
            {ar ? "دخول الأطباء" : "Doctor Login"}
          </Link>
        </div>
        <p className="text-xs text-slate-500">
          &copy; 2026 {ar ? "طبيبي" : "Tabibee"} ·{" "}
          {ar ? "جميع الحقوق محفوظة" : "All rights reserved"}
        </p>
      </footer>
    </div>
  );
}
