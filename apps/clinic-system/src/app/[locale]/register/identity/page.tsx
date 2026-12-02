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
          ? "للتحقق من الهوية يجب رفع الترخيص والهوية الموحدة."
          : "Identity verification requires the license and the unified ID."
      }
      backHref={`/${locale}/register`}
      backLabel={ar ? "العودة للتسجيل" : "Back to registration"}
    >
      {ready && doctor ? (
        <IdentityForm locale={locale} />
      ) : (
        <div className="space-y-4 text-center">
          <p className="text-sm leading-7 text-white/75">
            {ar ? "يجب الانتظار إلى أن يتم التحقق من الهوية." : "Please wait until the identity check is finished."}
          </p>
          <p className="text-sm leading-7 text-white/75">
            {ar ? "يجب الانتظار حتى إطلاق المنصة." : "Please wait for the platform launch."}
          </p>
          <Link href={`/${locale}/register`} className="inline-flex rounded-2xl bg-sky-500 px-5 py-3 text-sm font-bold text-white">
            {ar ? "تسجيل العيادة" : "Register the clinic"}
          </Link>
        </div>
      )}
    </AuthShell>
  );
}
