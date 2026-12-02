import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { doctorIntakeForUser, intakeBlocksAccess } from "@/lib/doctorLaunch";

export default async function DoctorSectionLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const session = await getSession();
  if (session?.role === "doctor" && intakeBlocksAccess(await doctorIntakeForUser(session.userId))) {
    redirect(`/${locale}/early-access`);
  }
  return children;
}
