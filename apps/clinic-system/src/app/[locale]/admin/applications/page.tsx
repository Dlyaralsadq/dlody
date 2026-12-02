import { redirect } from "next/navigation";
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { getAdminInbox, getUnreadCount } from "@/app/actions/messages";
import ApplicationsClient from "./ApplicationsClient";

export default async function DoctorApplicationsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const session = await requireAuth(locale);
  if (session.role !== "admin") redirect(`/${locale}/doctor`);

  const [doctors, settings, messages, unreadCount] = await Promise.all([
    prisma.doctor.findMany({
      where: { intakeStatus: { not: null } },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        nameAr: true,
        email: true,
        phone: true,
        clinicAddress: true,
        intakeStatus: true,
        launchNotifiedAt: true,
        createdAt: true,
        specialty: { select: { nameAr: true } },
      },
    }),
    prisma.platformSettings.findUnique({ where: { id: "default" }, select: { doctorLaunchAt: true } }),
    getAdminInbox(session.userId),
    getUnreadCount(session.userId),
  ]);

  return (
    <DashboardLayout
      locale={locale}
      userName={session.name}
      role="admin"
      userId={session.userId}
      messages={messages as never}
      unreadCount={unreadCount}
      supportUnread={unreadCount}
    >
      <ApplicationsClient
        launched={!!settings?.doctorLaunchAt}
        rows={doctors.map((doctor) => ({
          id: doctor.id,
          nameAr: doctor.nameAr,
          email: doctor.email,
          phone: doctor.phone,
          specialtyAr: doctor.specialty.nameAr,
          clinicAddress: doctor.clinicAddress,
          intakeStatus: doctor.intakeStatus,
          launchNotifiedAt: doctor.launchNotifiedAt?.toISOString() ?? null,
          createdAt: doctor.createdAt.toISOString(),
        }))}
      />
    </DashboardLayout>
  );
}
