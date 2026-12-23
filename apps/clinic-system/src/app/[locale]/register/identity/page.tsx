import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { needsChosenUsername } from "@/lib/usernamePolicy";
import { platformHasLaunched } from "@/lib/doctorLaunch";
import AuthShell from "@/components/layout/AuthShell";
import IdentityForm from "./IdentityForm";

export default async function IdentityPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const ar = locale === "ar";
  const session = await getSession();
  if (!session || session.role !== "doctor") redirect(`/${locale}/login`);

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: { emailVerified: true, username: true },
  });
  if (!user?.emailVerified) redirect(`/${locale}/verify-contact`);
  if (needsChosenUsername(user.username)) redirect(`/${locale}/choose-username`);

  const doctor = await prisma.doctor.findUnique({
    where: { userId: session.userId },
    select: { nameAr: true, intakeStatus: true },
  });
  const launched = await platformHasLaunched();
  const ready = doctor?.intakeStatus === "awaiting_identity" && launched;

  if (doctor && doctor.intakeStatus !== "awaiting_identity") {
    redirect(`/${locale}/early-access`);
  }

  return (
    <AuthShell
      locale={locale}
      accent="staff"
      title={ar ? "التحقق من الهوية" : "Identity verification"}
      subtitle={
        ar
          ? "بعد تأكيد البريد، ارفع الهوية الموحدة وهوية النقابة."
          : "After confirming your email, upload the unified ID and syndicate card."
      }
      backHref={`/${locale}`}
      backLabel={ar ? "العودة للرئيسية" : "Back to home"}
    >
      {ready && doctor ? (
        <IdentityForm locale={locale} />
      ) : (
        <div className="space-y-4 text-center">
          <p className="text-sm leading-7 text-white/75">
            {ar ? "يجب الانتظار إلى أن يتم التحقق من الهوية." : "Please wait until the identity check is finished."}
          </p>
          <Link href={`/${locale}`} className="inline-flex rounded-2xl bg-sky-500 px-5 py-3 text-sm font-bold text-white">
            {ar ? "العودة إلى طبيبي" : "Back to Tabibee"}
          </Link>
        </div>
      )}
    </AuthShell>
  );
}
