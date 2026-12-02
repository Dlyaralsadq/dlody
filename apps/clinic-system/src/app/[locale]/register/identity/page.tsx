import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { readIntakeDoctorId } from "@/app/actions/doctorLaunch";
import AuthShell from "@/components/layout/AuthShell";
import IdentityForm from "./IdentityForm";

export default async function IdentityPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const ar = locale === "ar";
  const doctorId = await readIntakeDoctorId();
  const doctor = doctorId
    ? await prisma.doctor.findUnique({
        where: { id: doctorId },
        select: { nameAr: true, intakeStatus: true },
      })
    : null;
  const ready = doctor?.intakeStatus === "awaiting_identity";

  return (
    <AuthShell
      locale={locale}
      accent="staff"
      title={ar ? "التحقق من الهوية" : "Identity verification"}
      subtitle={
        ar
          ? "صفحة مستقلة. الوثائق لا يراها إلا مدير النظام، والحساب يبقى مغلقاً حتى الإطلاق."
          : "A separate page. Only the system admin sees the documents, and the account stays closed until launch."
      }
      backHref={`/${locale}/register`}
      backLabel={ar ? "العودة للتسجيل" : "Back to registration"}
    >
      {ready && doctor ? (
        <IdentityForm locale={locale} doctorName={doctor.nameAr} />
      ) : (
        <div className="space-y-4 text-center">
          <p className="text-sm leading-7 text-white/70">
            {ar
              ? "هذه الصفحة تأتي بعد حفظ بيانات العيادة. ابدأ التسجيل أولاً."
              : "This page comes after the clinic details are saved. Start registration first."}
          </p>
          <Link href={`/${locale}/register`} className="inline-flex rounded-2xl bg-sky-500 px-5 py-3 text-sm font-bold text-white">
            {ar ? "تسجيل العيادة" : "Register the clinic"}
          </Link>
        </div>
      )}
    </AuthShell>
  );
}
