import { redirect } from "next/navigation";
import Link from "next/link";
import { getSession } from "@/lib/auth";
import { logoutAction } from "@/app/actions/auth";
import { prisma } from "@/lib/prisma";
import { intakeBlocksAccess, platformHasLaunched } from "@/lib/doctorLaunch";

export default async function EarlyAccessPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const ar = locale === "ar";
  const session = await getSession();
  if (!session || session.role !== "doctor") redirect(`/${locale}/login`);

  const doctor = await prisma.doctor.findUnique({
    where: { userId: session.userId },
    select: { nameAr: true, email: true, intakeStatus: true },
  });
  if (!doctor || !intakeBlocksAccess(doctor.intakeStatus)) redirect(`/${locale}/doctor`);

  const launched = await platformHasLaunched();
  const rejected = doctor.intakeStatus === "rejected";
  const approved = doctor.intakeStatus === "approved";

  return (
    <main className="min-h-screen flex items-center justify-center px-4 py-16" style={{ background: "var(--bg-root)", color: "var(--text-1)" }} dir={ar ? "rtl" : "ltr"}>
      <div className="w-full max-w-lg rounded-3xl border px-8 py-10" style={{ borderColor: "var(--border)", background: "var(--bg-surface)" }}>
        <img src="/branding/logo-3d-transparent.png" alt="" className="mx-auto h-16 w-16 object-contain" />
        <p className="mt-6 text-center text-xs font-semibold tracking-widest text-sky-400">طبيبي</p>
        <h1 className="mt-2 text-center text-2xl font-black">
          {rejected ? (ar ? "تعذر قبول الطلب" : "Application not accepted") : ar ? "طلبك محفوظ" : "Your place is reserved"}
        </h1>
        <p className="mt-4 text-center text-sm leading-7" style={{ color: "var(--text-2)" }}>
          {rejected
            ? (ar
              ? "لم تكتمل مراجعة الهوية. المنصة تبقى مغلقة، ويمكنك مراسلة الدعم إن كان هناك خطأ."
              : "Identity review did not pass. The clinic stays closed.")
            : approved
              ? (ar
                ? `د. ${doctor.nameAr}، هويتك مقبولة وموقع عيادتك ظاهر على الخريطة. لا يُحتسب أي يوم الآن. تبدأ الأيام التسعون المجانية يوم إطلاق المنصة، ونرسل إلى ${doctor.email ?? "بريدك"} عندها.`
                : `Dr. ${doctor.nameAr}, your identity is accepted and your clinic is on the map. No free days are counted yet. The 90 free days start on launch day, and we email ${doctor.email ?? "you"} then.`)
              : launched && doctor.intakeStatus === "awaiting_identity"
                ? (ar
                  ? `د. ${doctor.nameAr}، أُطلق التطبيق. ارفع صورة الهوية والترخيص ليُراجعها المدير. لا يفتح لك شيء قبل قبولهما، وبعده تفتح صفحة اختيار الباقة.`
                  : `Dr. ${doctor.nameAr}, the app has launched. Upload your ID and license for review. Nothing opens before they are accepted, then the plan page opens.`)
              : launched
                ? (ar
                  ? `د. ${doctor.nameAr}، استلمنا هويتك وترخيصك وهما قيد المراجعة. لا يفتح لك شيء قبل قبولهما. عند القبول نرسل إلى ${doctor.email ?? "بريدك"} رسالة، وتفتح لك صفحة اختيار الباقة والدفع.`
                  : `Dr. ${doctor.nameAr}, we have your ID and license and they are under review. Nothing opens before they are accepted. Once accepted we email ${doctor.email ?? "you"} and the plan and payment page opens.`)
              : (ar
                ? `د. ${doctor.nameAr}، استلمنا الطلب. المنصة ستُطلق قريباً، وسنرسل إلى ${doctor.email ?? "بريدك"} عند الإطلاق، ولك شهر مجاني لإدارة العيادة، وتبقى على الخريطة مع المنشورات والقصص مجاناً حتى 90 يوماً.`
                : `Dr. ${doctor.nameAr}, we have the application. The app launches soon. We will email ${doctor.email ?? "you"} then. You get one free month of full clinic management, then the map, posts and stories stay free up to 90 days.`)}
        </p>
        {launched && doctor.intakeStatus === "awaiting_identity" && (
          <div className="mt-6 text-center">
            <Link href={`/${locale}/register/identity`} className="inline-flex rounded-xl bg-emerald-500 px-5 py-3 text-sm font-bold text-white">
              {ar ? "رفع الهوية والترخيص" : "Upload ID and license"}
            </Link>
          </div>
        )}
        <div className="mt-8 flex items-center justify-center gap-3">
          <Link href={`/${locale}`} className="rounded-xl px-4 py-2 text-sm font-semibold" style={{ color: "var(--text-2)" }}>
            {ar ? "الرئيسية" : "Home"}
          </Link>
          <form action={logoutAction}>
            <button type="submit" className="rounded-xl bg-sky-500 px-4 py-2 text-sm font-bold text-white">
              {ar ? "خروج" : "Sign out"}
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}
