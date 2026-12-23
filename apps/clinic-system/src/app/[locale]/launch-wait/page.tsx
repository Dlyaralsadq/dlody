import { redirect } from "next/navigation";
import Link from "next/link";
import { getSession } from "@/lib/auth";
import { logoutAction } from "@/app/actions/auth";
import { patientMayEnter } from "@/lib/doctorLaunch";

export default async function LaunchWaitPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const ar = locale === "ar";
  const session = await getSession();
  if (session?.role === "patient" && (await patientMayEnter(session.userId))) {
    redirect(`/${locale}/patient/account`);
  }
  if (session && session.role !== "patient") {
    redirect(`/${locale}`);
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-16" style={{ background: "var(--bg-root)", color: "var(--text-1)" }} dir={ar ? "rtl" : "ltr"}>
      <div className="w-full max-w-lg rounded-3xl border px-8 py-10 text-center" style={{ borderColor: "var(--border)", background: "var(--bg-surface)" }}>
        <img src="/branding/logo-3d-transparent.png" alt="" className="mx-auto h-16 w-16 object-contain" />
        <p className="mt-6 text-xs font-semibold tracking-widest text-sky-400">طبيبي</p>
        <h1 className="mt-2 text-2xl font-black">{ar ? "حساب المريض" : "Patient account"}</h1>
        <p className="mt-5 text-sm leading-7" style={{ color: "var(--text-2)" }}>
          {ar ? "حساب المرضى غير متاح حالياً." : "Patient accounts are not available right now."}
        </p>
        <p className="mt-2 text-sm leading-7" style={{ color: "var(--text-2)" }}>
          {ar ? "يمكنك العودة إلى الصفحة الرئيسية." : "You can return to the home page."}
        </p>
        <div className="mt-8 flex items-center justify-center gap-3">
          <Link href={`/${locale}`} className="rounded-xl px-4 py-2 text-sm font-semibold" style={{ color: "var(--text-2)" }}>
            {ar ? "الرئيسية" : "Home"}
          </Link>
          {session?.role === "patient" ? (
            <form action={logoutAction}>
              <button type="submit" className="rounded-xl bg-sky-500 px-4 py-2 text-sm font-bold text-white">
                {ar ? "خروج" : "Sign out"}
              </button>
            </form>
          ) : null}
        </div>
      </div>
    </main>
  );
}
