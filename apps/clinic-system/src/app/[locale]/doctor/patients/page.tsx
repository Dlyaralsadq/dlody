import { requireAuth } from "@/lib/auth";
import { redirect } from "next/navigation";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { getDoctorByUserId, getDoctorPatients } from "@/app/actions/doctorPortal";
import { getAdminUserId, getUnreadCount } from "@/app/actions/messages";
import { getActivePlan } from "@/lib/publicDoctors";
import DoctorPatientsClient from "./DoctorPatientsClient";

export default async function DoctorPatientsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ search?: string }>;
}) {
  const { locale } = await params;
  const { search } = await searchParams;
  const session = await requireAuth(locale);

  if (session.role !== "doctor") redirect(`/${locale}/admin`);

  const doctor = await getDoctorByUserId(session.userId);
  if (!doctor) redirect(`/${locale}/login`);

  const plan = await getActivePlan(doctor.id);
  if (plan !== "full") redirect(plan === "basic" ? `/${locale}/doctor/posts` : `/${locale}/subscribe`);
  const subscribed = true;

  const [patients, adminUserId, unreadCount] = await Promise.all([
    getDoctorPatients(doctor.id, search),
    getAdminUserId(),
    getUnreadCount(session.userId),
  ]);

  return (
    <DashboardLayout locale={locale} userName={session.name} role="doctor" doctorSpecialty={doctor?.specialty?.name ?? doctor?.specialty?.nameAr ?? undefined} doctorLogoUrl={doctor.logoUrl} recurringPatientsEnabled={doctor.recurringPatientsEnabled ?? true} userId={session.userId} adminUserId={adminUserId ?? undefined} unreadCount={unreadCount}>
      <DoctorPatientsClient patients={patients} doctorId={doctor.id} locale={locale} showRecurring={doctor.recurringPatientsEnabled !== false} doctorSpecialty={doctor.specialty.name} />
    </DashboardLayout>
  );
}
