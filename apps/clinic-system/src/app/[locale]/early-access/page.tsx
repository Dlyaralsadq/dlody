import { redirect } from "next/navigation";
import Link from "next/link";
import { getSession } from "@/lib/auth";
import { logoutAction } from "@/app/actions/auth";
import { prisma } from "@/lib/prisma";
import { intakeBlocksAccess, platformHasLaunched } from "@/lib/doctorLaunch";
import { needsChosenUsername } from "@/lib/usernamePolicy";

export default async function EarlyAccessPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const ar = locale === "ar";
  const session = await getSession();
  if (!session || session.role !== "doctor") redirect(`/${locale}/login`);

  const [doctor, user] = await Promise.all([
    prisma.doctor.findUnique({
      where: { userId: session.userId },
      select: { nameAr: true, email: true, intakeStatus: true },
    }),
    prisma.user.findUnique({
      where: { id: session.userId },
      select: { emailVerified: true, username: true },
    }),
  ]);
  if (!user?.emailVerified) redirect(`/${locale}/verify-contact`);
  if (needsChosenUsername(user.username)) redirect(`/${locale}/choose-username`);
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
              ? "لم تكتمل مراجعة الهوية. يمكنك مراسلة الدعم إن كان هناك خطأ."
              : "Identity review did not pass. You can contact support if this is a mistake.")
            : approved
              ? (ar
                ? `د. ${doctor.nameAr}، هويتك مقبولة. جارٍ فتح عيادتك.`
                : `Dr. ${doctor.nameAr}, your identity is accepted. Your clinic is being opened.`)
              : launched && doctor.intakeStatus === "awaiting_identity"
                ? (ar
                  ? `د. ${doctor.nameAr}، ارفع صورة الهوية الموحدة وهوية النقابة ليراجعها المدير. بعد القبول تظهر عيادتك للمرضى.`
                  : `Dr. ${doctor.nameAr}, upload your unified ID and syndicate card for review. After they are accepted, your clinic appears to patients.`)
              : launched
                ? (ar
                  ? `د. ${doctor.nameAr}، استلمنا هويتك وهوية النقابة وهما قيد المراجعة. عند القبول نرسل إلى ${doctor.email ?? "بريدك"} رسالة وتفتح عيادتك.`
                  : `Dr. ${doctor.nameAr}, we have your ID and syndicate card and they are under review. Once accepted we email ${doctor.email ?? "you"} and your clinic opens.`)
              : (ar
                ? `د. ${doctor.nameAr}، استلمنا طلبك. أكّد بريدك ثم ارفع الهوية الموحدة وهوية النقابة.`
                : `Dr. ${doctor.nameAr}, we have your application. Confirm your email, then upload the unified ID and syndicate card.`)}
        </p>
        {launched && doctor.intakeStatus === "awaiting_identity" && (
          <div className="mt-6 text-center">
            <Link href={`/${locale}/register/identity`} className="inline-flex rounded-xl bg-emerald-500 px-5 py-3 text-sm font-bold text-white">
              {ar ? "رفع الهوية وهوية النقابة" : "Upload ID and syndicate card"}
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
