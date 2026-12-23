import { requireAuth } from "@/lib/auth";
import { redirect } from "next/navigation";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { getDoctorByUserId, getSecretariesForDoctorPortal } from "@/app/actions/doctorPortal";
import { getMessagesForUser, getUnreadCount, getAdminUserId } from "@/app/actions/messages";
import { hasActiveSubscription, getActivePlan } from "@/lib/publicDoctors";
import { fullEndsAt } from "@/lib/planPhase";
import { getContactVerificationStatus } from "@/app/actions/contactVerification";
import { prisma } from "@/lib/prisma";
import { getCheckoutPricing } from "@/app/actions/subscription";
import { isWaylConfigured } from "@/lib/wayl";
import DoctorSettingsClient from "./DoctorSettingsClient";

export default async function DoctorSettingsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ tab?: string; ref?: string }>;
}) {
  const { locale } = await params;
  const { tab, ref } = await searchParams;
  const session = await requireAuth(locale);
  if (session.role !== "doctor") redirect(`/${locale}/admin`);

  const doctor = await getDoctorByUserId(session.userId);
  if (!doctor) redirect(`/${locale}/login`);

  const [subscribed, activePlan, subRow, pricing] = await Promise.all([
    hasActiveSubscription(doctor.id),
    getActivePlan(doctor.id),
    prisma.doctorSubscription.findUnique({ where: { doctorId: doctor.id }, select: { plan: true, expiresAt: true } }),
    getCheckoutPricing(doctor.id),
  ]);

  const [specialties, messages, unreadCount, adminUserId, secretaries, contactStatus] = await Promise.all([
    prisma.specialty.findMany({ where: { isActive: true }, orderBy: { nameAr: "asc" } }),
    subscribed ? getMessagesForUser(session.userId) : Promise.resolve([]),
    subscribed ? getUnreadCount(session.userId) : Promise.resolve(0),
    subscribed ? getAdminUserId() : Promise.resolve(null),
    getSecretariesForDoctorPortal(doctor.id),
    getContactVerificationStatus(session.userId),
  ]);

  return (
    <DashboardLayout
      locale={locale}
      userName={session.name}
      role="doctor"
      doctorSpecialty={doctor.specialty.name}
      doctorLogoUrl={doctor.logoUrl}
      recurringPatientsEnabled={doctor.recurringPatientsEnabled ?? true}
      clinicEnabled={activePlan === "full"}
      userId={subscribed ? session.userId : undefined}
      messages={messages as any}
      unreadCount={unreadCount}
      adminUserId={adminUserId ?? undefined}
    >
      {!subscribed && (
        <div className="mb-4 flex items-center justify-between rounded-2xl border border-amber-500/20 bg-amber-500/8 px-4 py-3">
          <p className="text-sm text-amber-300">
            {locale === "ar"
              ? "لا يوجد اشتراك نشط — تواصل مع مدير النظام لتفعيل الاشتراك"
              : "No active subscription — contact the admin to activate your plan"}
          </p>
        </div>
      )}
      <DoctorSettingsClient
        doctor={doctor as any}
        specialties={specialties}
        locale={locale}
        isSubscribed={subscribed}
        subscriptionPlan={activePlan}
        subscriptionExpiresAt={
          subRow
            ? new Date(
                activePlan === "full"
                  ? (fullEndsAt(subRow.plan, subRow.expiresAt) ?? subRow.expiresAt.getTime())
                  : subRow.expiresAt.getTime()
              ).toISOString()
            : null
        }
        pricing={pricing}
        onlinePaymentEnabled={isWaylConfigured()}
        initialTab={tab === "subscription" ? "subscription" : undefined}
        returnRef={ref ?? null}
        secretaries={secretaries}
        contactStatus={contactStatus}
      />
    </DashboardLayout>
  );
}
