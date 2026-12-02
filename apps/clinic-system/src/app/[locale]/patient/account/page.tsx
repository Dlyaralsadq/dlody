import { requireAuth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getPatientAppointments, getPatientProfile } from "@/app/actions/patientAuth";
import { getContactVerificationStatus } from "@/app/actions/contactVerification";
import { getPatientDoctorMedicalFiles } from "@/lib/patientMedicalFiles";
import {
  getFamilyMembers,
  getOrCreateEmergencyProfile,
  getPatientLabReadings,
  getPatientLiveQueueRadar,
  getPatientReferrals,
  getPatientWaitlistEntries,
} from "@/app/actions/smartPatientSuite";
import PatientAccountClient from "./PatientAccountClient";

export default async function PatientAccountPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const session = await requireAuth(locale);

  if (session.role !== "patient") {
    redirect(`/${locale}/patient/login`);
  }

  const [
    profile,
    contactStatus,
    medicalFiles,
    liveRadar,
    familyMembers,
    labReadings,
    emergencyProfile,
    waitlistEntries,
    referrals,
  ] = await Promise.all([
    getPatientProfile(session.userId),
    getContactVerificationStatus(session.userId),
    getPatientDoctorMedicalFiles(session.userId),
    getPatientLiveQueueRadar(session.userId),
    getFamilyMembers(session.userId),
    getPatientLabReadings(session.userId),
    getOrCreateEmergencyProfile(session.userId),
    getPatientWaitlistEntries(session.userId),
    getPatientReferrals(session.userId),
  ]);

  const appointments = await getPatientAppointments(profile?.phone ?? "", session.userId);

  return (
    <PatientAccountClient
      locale={locale}
      userId={session.userId}
      emailVerified={contactStatus?.emailVerified ?? false}
      profile={{
        name: profile?.name ?? session.name,
        gender: profile?.gender ?? null,
        dateOfBirth: profile?.dateOfBirth ? profile.dateOfBirth.toISOString().slice(0, 10) : null,
        bloodType: profile?.bloodType ?? null,
        phone: profile?.phone ?? "",
        avatarUrl: profile?.avatarUrl ?? null,
        nationalId: profile?.nationalId ?? null,
        emergencyContact: profile?.emergencyContact ?? null,
        emergencyPhone: profile?.emergencyPhone ?? null,
        username: profile?.username ?? null,
        email: profile?.email ?? null,
      }}
      appointments={appointments as any}
      medicalFiles={medicalFiles}
      liveRadar={liveRadar}
      familyMembers={familyMembers as any}
      labReadings={labReadings as any}
      emergencyProfile={emergencyProfile}
      waitlistEntries={waitlistEntries as any}
      referrals={referrals as any}
      contactStatus={
        contactStatus
          ? {
              email: contactStatus.email,
              phone: contactStatus.phone,
              emailVerified: contactStatus.emailVerified ?? false,
              phoneVerified: contactStatus.phoneVerified ?? false,
            }
          : null
      }
    />
  );
}
