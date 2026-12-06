import type { Metadata } from "next";
import { redirect } from "next/navigation";
import PatientLayoutContent from "./components/PatientLayoutContent";
import { getSession } from "@/lib/auth";
import { patientMayEnter } from "@/lib/doctorLaunch";
import { recordPlatformVisit } from "@/lib/visits";
export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const ar = locale === "ar";
  return {
    title: ar ? "طبيبي — المريض" : "Tabibee — Patient",
    description: ar
      ? "تابع أطباءك، اكتشف منشورات طبية، واحجز موعدك"
      : "Follow doctors, discover medical posts, and book appointments",
  };
}

export default async function PatientLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const session = await getSession();
  if (session?.role === "patient" && !(await patientMayEnter(session.userId))) {
    redirect(`/${locale}/launch-wait`);
  }
  if (session?.role === "patient") {
    await recordPlatformVisit(session.userId);
  }
  return <PatientLayoutContent>{children}</PatientLayoutContent>;
}