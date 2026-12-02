import { getSession, getAuthenticatedRedirectPath } from "@/lib/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import DoctorRegisterForm from "./DoctorRegisterForm";
import AuthShell from "@/components/layout/AuthShell";

export default async function RegisterPage({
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
    redirect(`/api/session/clear?next=/${locale}/register`);
  }

  const specialties = await prisma.specialty.findMany({
    where: { isActive: true },
    orderBy: { nameAr: "asc" },
  });

  return (
    <AuthShell
      locale={locale}
      accent="staff"
      wide
      title={ar ? "مكان عيادتك" : "Your clinic"}
      subtitle={
        ar
          ? "أضف موقع العيادة وبياناتك. التحقق من الهوية في الصفحة التالية. المنصة ستُطلق قريباً، وسنعلمك فور الإطلاق."
          : "Add your clinic and details. Identity verification is the next page. The platform launches soon, and we will let you know."
      }
      backHref={`/${locale}`}
      backLabel={ar ? "العودة للرئيسية" : "Back to home"}
      footer={
        <p className="text-center text-sm text-app-3">
          {ar ? "لديك حساب بالفعل؟ " : "Already have an account? "}
          <Link href={`/${locale}/login`} className="text-sky-500 hover:underline font-semibold">
            {ar ? "تسجيل الدخول" : "Sign in"}
          </Link>
        </p>
      }
    >
      <DoctorRegisterForm specialties={specialties} locale={locale} />
    </AuthShell>
  );
}
