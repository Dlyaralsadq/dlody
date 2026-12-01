import Link from "next/link";
import { getSession, getAuthenticatedRedirectPath } from "@/lib/auth";
import { redirect } from "next/navigation";
import PatientRegisterForm from "./PatientRegisterForm";
import AuthShell from "@/components/layout/AuthShell";

export default async function PatientRegisterPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const ar = locale === "ar";
  const session = await getSession();

  if (session) {
    const dest = await getAuthenticatedRedirectPath(session, locale);
    if (dest) redirect(dest);
    redirect(`/api/session/clear?next=/${locale}/patient/register`);
  }

  return (
    <AuthShell
      locale={locale}
      accent="patient"
      title={ar ? "حساب مريض جديد" : "Create Patient Account"}
      subtitle={
        ar
          ? "سجّل مجاناً لحجز مواعيدك ومتابعة ملفك الطبي بسهولة"
          : "Free — book appointments and manage your visits effortlessly"
      }
      backHref={`/${locale}/patient`}
      backLabel={ar ? "العودة للخريطة" : "Back to map"}
      footer={
        <p className="text-center text-sm text-app-3">
          {ar ? "لديك حساب مسبقاً؟ " : "Already have an account? "}
          <Link href={`/${locale}/patient/login`} className="text-cyan-500 hover:underline font-semibold">
            {ar ? "تسجيل الدخول" : "Sign in"}
          </Link>
        </p>
      }
    >
      <PatientRegisterForm locale={locale} />
    </AuthShell>
  );
}
