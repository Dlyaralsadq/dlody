"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getAppSession } from "@/lib/auth";
import { assertClinicAccess } from "@/lib/clinicAccess";
import { corePhoneDigits, resolveMatchingPatientUserId } from "@/lib/patientMedicalFiles";
import { DEFAULT_QUICK_RX_TEMPLATES, type QuickRxTemplate } from "@/lib/clinicalIntelligence";

/**
 * Fetches cross-clinic safety context (known allergies + recent prescriptions
 * from other Tabibee doctors) for a patient during consultation.
 */
export async function getPatientSafetyContext(doctorId: string, patientId: string) {
  if (!(await assertClinicAccess(doctorId))) {
    return { allergiesText: "", otherClinicsPrescriptions: [], customTemplates: DEFAULT_QUICK_RX_TEMPLATES };
  }

  const [doctor, patient] = await Promise.all([
    prisma.doctor.findUnique({
      where: { id: doctorId },
      select: { rxTemplates: true },
    }),
    prisma.patient.findFirst({
      where: { id: patientId, doctorId },
      select: {
        id: true,
        allergies: true,
        phone: true,
        email: true,
        nationalId: true,
        linkedUserId: true,
      },
    }),
  ]);

  let customTemplates: QuickRxTemplate[] = DEFAULT_QUICK_RX_TEMPLATES;
  if (doctor?.rxTemplates) {
    try {
      const parsed = JSON.parse(doctor.rxTemplates);
      if (Array.isArray(parsed) && parsed.length > 0) {
        customTemplates = parsed;
      }
    } catch {
      // fallback to defaults
    }
  }

  if (!patient) {
    return { allergiesText: "", otherClinicsPrescriptions: [], customTemplates };
  }

  const linkedUserId =
    patient.linkedUserId ??
    (await resolveMatchingPatientUserId({
      phone: patient.phone,
      email: patient.email,
      nationalId: patient.nationalId,
    }));

  let userAllergies: string | null = null;
  if (linkedUserId) {
    const u = await prisma.user.findUnique({
      where: { id: linkedUserId },
      select: { allergies: true },
    });
    userAllergies = u?.allergies ?? null;
  }

  const allergyParts = [patient.allergies?.trim(), userAllergies?.trim()].filter(Boolean);
  const allergiesText = Array.from(new Set(allergyParts)).join(" ، ");

  // Find prescriptions from OTHER clinics in the last 120 days
  const orMatch: Array<Record<string, unknown>> = [];
  if (linkedUserId) orMatch.push({ linkedUserId });
  if (patient.nationalId && patient.nationalId.trim().length >= 4) {
    orMatch.push({ nationalId: patient.nationalId.trim() });
  }
  const core = corePhoneDigits(patient.phone);
  if (core) orMatch.push({ phone: { endsWith: core } });

  const otherClinicsPrescriptions: Array<{
    doctorNameAr: string;
    doctorNameEn: string;
    specialtyAr: string;
    prescription: string;
    dateIso: string;
  }> = [];

  if (orMatch.length > 0) {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - 120);

    const siblingRecords = await prisma.patient.findMany({
      where: {
        doctorId: { not: doctorId },
        isActive: true,
        OR: orMatch,
      },
      include: {
        doctor: { include: { specialty: true } },
        appointments: {
          where: {
            status: "completed",
            deletedAt: null,
            prescription: { not: null },
            date: { gte: cutoff },
          },
          orderBy: { date: "desc" },
          take: 2,
          select: { prescription: true, date: true },
        },
      },
      take: 10,
    });

    for (const rec of siblingRecords) {
      if (!rec.doctor) continue;
      for (const apt of rec.appointments) {
        if (!apt.prescription?.trim()) continue;
        otherClinicsPrescriptions.push({
          doctorNameAr: rec.doctor.nameAr,
          doctorNameEn: rec.doctor.name,
          specialtyAr: rec.doctor.specialty.nameAr,
          prescription: apt.prescription.trim(),
          dateIso: apt.date.toISOString(),
        });
      }
    }
  }

  return {
    allergiesText,
    otherClinicsPrescriptions,
    customTemplates,
  };
}

/** Saves custom Quick-Rx templates for the doctor */
export async function saveDoctorQuickRxTemplate(
  doctorId: string,
  newTemplate: { titleAr: string; diagnosis: string; prescription: string; notes: string }
): Promise<{ success: boolean; templates?: QuickRxTemplate[] }> {
  if (!(await assertClinicAccess(doctorId))) return { success: false };
  const doctor = await prisma.doctor.findUnique({ where: { id: doctorId }, select: { rxTemplates: true } });
  let existing: QuickRxTemplate[] = DEFAULT_QUICK_RX_TEMPLATES;
  if (doctor?.rxTemplates) {
    try {
      const parsed = JSON.parse(doctor.rxTemplates);
      if (Array.isArray(parsed)) existing = parsed;
    } catch {
      // ignore
    }
  }

  const tpl: QuickRxTemplate = {
    id: `custom-${Date.now()}`,
    titleAr: newTemplate.titleAr.trim(),
    titleEn: newTemplate.titleAr.trim(),
    diagnosis: newTemplate.diagnosis.trim(),
    prescription: newTemplate.prescription.trim(),
    notes: newTemplate.notes.trim(),
  };
  const updated = [tpl, ...existing].slice(0, 20);
  await prisma.doctor.update({
    where: { id: doctorId },
    data: { rxTemplates: JSON.stringify(updated) },
  });
  return { success: true, templates: updated };
}

/**
 * 1-Tap Case-to-Post Studio: publishes an anonymized educational medical post
 * directly from a clinical insight without any patient identifiers.
 */
export async function publishCaseEducationalPost(
  doctorId: string,
  content: string
): Promise<{ success: boolean; postId?: string }> {
  const session = await getAppSession();
  if (!session || session.role !== "doctor") return { success: false };
  const doctor = await prisma.doctor.findFirst({ where: { id: doctorId, userId: session.userId } });
  if (!doctor) return { success: false };

  const trimmed = content.trim();
  if (!trimmed || trimmed.length < 10) return { success: false };

  const post = await prisma.post.create({
    data: {
      doctorId: doctor.id,
      content: trimmed,
    },
  });

  revalidatePath("/[locale]/doctor/posts", "page");
  revalidatePath("/[locale]/patient/updates", "page");
  revalidatePath("/[locale]/patient/explore", "page");
  return { success: true, postId: post.id };
}

/**
 * Checks whether a patient qualifies for a Free Follow-Up Visit within the
 * doctor's configured `freeFollowUpDays` window after their last paid consultation.
 */
export async function checkFreeFollowUpEligibility(
  doctorId: string,
  params: {
    patientId?: string | null;
    nationalId?: string | null;
    phone?: string | null;
    targetDateStr?: string | null;
  }
): Promise<{
  eligible: boolean;
  daysRemaining: number;
  windowDays: number;
  lastConsultationDateIso: string | null;
}> {
  const doctor = await prisma.doctor.findUnique({
    where: { id: doctorId },
    select: { freeFollowUpDays: true },
  });
  const windowDays = doctor?.freeFollowUpDays ?? 14;
  if (windowDays <= 0) {
    return { eligible: false, daysRemaining: 0, windowDays: 0, lastConsultationDateIso: null };
  }

  const orClauses: Array<Record<string, unknown>> = [];
  if (params.patientId) orClauses.push({ id: params.patientId });
  if (params.nationalId && params.nationalId.trim().length >= 4) {
    orClauses.push({ nationalId: params.nationalId.trim() });
  }
  const core = corePhoneDigits(params.phone);
  if (core) orClauses.push({ phone: { endsWith: core } });

  if (orClauses.length === 0) {
    return { eligible: false, daysRemaining: 0, windowDays, lastConsultationDateIso: null };
  }

  const lastPaidConsult = await prisma.appointment.findFirst({
    where: {
      doctorId,
      status: "completed",
      deletedAt: null,
      type: { in: ["consultation", "emergency", "procedure"] },
      patient: { OR: orClauses },
    },
    orderBy: { date: "desc" },
    select: { date: true, completedAt: true },
  });

  if (!lastPaidConsult) {
    return { eligible: false, daysRemaining: 0, windowDays, lastConsultationDateIso: null };
  }

  const refDate = params.targetDateStr ? new Date(`${params.targetDateStr}T12:00:00`) : new Date();
  const baseDate = lastPaidConsult.completedAt ?? lastPaidConsult.date;
  const elapsedMs = refDate.getTime() - baseDate.getTime();
  const elapsedDays = Math.floor(elapsedMs / (1000 * 60 * 60 * 24));

  if (elapsedDays >= 0 && elapsedDays <= windowDays) {
    return {
      eligible: true,
      daysRemaining: Math.max(0, windowDays - elapsedDays),
      windowDays,
      lastConsultationDateIso: baseDate.toISOString(),
    };
  }

  return {
    eligible: false,
    daysRemaining: 0,
    windowDays,
    lastConsultationDateIso: baseDate.toISOString(),
  };
}

/**
 * 1-Tap Emergency Clinic Delay Shift Broadcast:
 * Updates Doctor.delayMinutes / delayNote AND shifts today's pending/arrived
 * scheduled times by the delta so patients & the Waiting Room display stay in sync.
 */
export async function broadcastClinicDelay(
  doctorId: string,
  newDelayMinutes: number,
  delayNote?: string,
  shiftAppointments = true
): Promise<{ success: boolean; shiftedCount: number }> {
  if (!(await assertClinicAccess(doctorId))) return { success: false, shiftedCount: 0 };

  const clamped = Math.max(0, Math.min(240, Math.round(newDelayMinutes)));
  const currentDoc = await prisma.doctor.findUnique({
    where: { id: doctorId },
    select: { delayMinutes: true, delayUpdatedAt: true },
  });

  // Reset stale delay from a previous calendar day
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const previousActiveDelay =
    currentDoc?.delayUpdatedAt && currentDoc.delayUpdatedAt >= startOfToday
      ? currentDoc.delayMinutes
      : 0;

  const deltaMinutes = clamped - previousActiveDelay;

  await prisma.doctor.update({
    where: { id: doctorId },
    data: {
      delayMinutes: clamped,
      delayNote: clamped > 0 ? (delayNote?.trim() || null) : null,
      delayUpdatedAt: new Date(),
    },
  });

  let shiftedCount = 0;
  if (shiftAppointments && deltaMinutes !== 0) {
    const endOfToday = new Date();
    endOfToday.setHours(23, 59, 59, 999);

    const upcomingToday = await prisma.appointment.findMany({
      where: {
        doctorId,
        deletedAt: null,
        date: { gte: startOfToday, lte: endOfToday },
        status: { in: ["scheduled", "confirmed"] },
        arrivalStatus: { in: ["pending", "arrived"] },
      },
      select: { id: true, date: true },
    });

    for (const apt of upcomingToday) {
      const shiftedDate = new Date(apt.date.getTime() + deltaMinutes * 60 * 1000);
      await prisma.appointment.update({
        where: { id: apt.id },
        data: { date: shiftedDate },
      });
      shiftedCount++;
    }
  }

  revalidatePath("/[locale]/doctor", "page");
  revalidatePath("/[locale]/secretary", "page");
  revalidatePath("/[locale]/waiting", "page");
  revalidatePath("/[locale]/patient/account", "page");
  return { success: true, shiftedCount };
}

// ─── Closed-Loop Doctor-to-Doctor Smart Referral ────────────────────────────

export async function searchReferrableDoctors(
  excludeDoctorId: string,
  query?: string,
  specialtyId?: string
) {
  const q = query?.trim() ?? "";
  const activeSubs = await prisma.doctorSubscription.findMany({
    where: { expiresAt: { gt: new Date() } },
    select: { doctorId: true },
  });
  const subIds = activeSubs.map((s) => s.doctorId).filter((id) => id !== excludeDoctorId);

  return prisma.doctor.findMany({
    where: {
      isActive: true,
      id: { in: subIds },
      ...(specialtyId ? { specialtyId } : {}),
      ...(q
        ? {
            OR: [
              { nameAr: { contains: q } },
              { name: { contains: q, mode: "insensitive" } },
              { clinicAddress: { contains: q } },
            ],
          }
        : {}),
    },
    select: {
      id: true,
      name: true,
      nameAr: true,
      clinicAddress: true,
      logoUrl: true,
      specialtyId: true,
      specialty: { select: { id: true, name: true, nameAr: true } },
    },
    orderBy: { nameAr: "asc" },
    take: 25,
  });
}

export async function createDoctorReferral(params: {
  fromDoctorId: string;
  toDoctorId: string;
  patientId?: string;
  patientName: string;
  patientPhone: string;
  patientNationalId?: string | null;
  urgency: "routine" | "priority" | "urgent";
  reason: string;
  clinicalSummary?: string;
}): Promise<{ success: boolean; referralId?: string }> {
  if (!(await assertClinicAccess(params.fromDoctorId))) return { success: false };
  if (params.fromDoctorId === params.toDoctorId) return { success: false };
  if (!params.reason.trim() || !params.patientName.trim()) return { success: false };

  const linkedPatientUserId = await resolveMatchingPatientUserId({
    phone: params.patientPhone,
    nationalId: params.patientNationalId,
  });

  const referral = await prisma.doctorReferral.create({
    data: {
      fromDoctorId: params.fromDoctorId,
      toDoctorId: params.toDoctorId,
      patientId: params.patientId ?? null,
      linkedPatientUserId,
      patientName: params.patientName.trim(),
      patientPhone: params.patientPhone.trim(),
      patientNationalId: params.patientNationalId?.trim() || null,
      urgency: params.urgency,
      reason: params.reason.trim(),
      clinicalSummary: params.clinicalSummary?.trim() || null,
      status: "pending",
    },
  });

  revalidatePath("/[locale]/doctor", "page");
  revalidatePath("/[locale]/patient/account", "page");
  return { success: true, referralId: referral.id };
}

export async function getDoctorReferrals(doctorId: string) {
  if (!(await assertClinicAccess(doctorId))) {
    return { incoming: [], outgoing: [] };
  }

  const [incoming, outgoing] = await Promise.all([
    prisma.doctorReferral.findMany({
      where: { toDoctorId: doctorId },
      include: {
        fromDoctor: { include: { specialty: true } },
      },
      orderBy: [{ status: "asc" }, { createdAt: "desc" }],
      take: 30,
    }),
    prisma.doctorReferral.findMany({
      where: { fromDoctorId: doctorId },
      include: {
        toDoctor: { include: { specialty: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 30,
    }),
  ]);

  return { incoming, outgoing };
}

export async function completeReferralWithOutcome(
  referralId: string,
  toDoctorId: string,
  outcomeNote: string
): Promise<{ success: boolean }> {
  if (!(await assertClinicAccess(toDoctorId))) return { success: false };
  const ref = await prisma.doctorReferral.findFirst({
    where: { id: referralId, toDoctorId },
  });
  if (!ref) return { success: false };

  await prisma.doctorReferral.update({
    where: { id: referralId },
    data: {
      status: "completed",
      outcomeNote: outcomeNote.trim() || null,
    },
  });

  revalidatePath("/[locale]/doctor", "page");
  revalidatePath("/[locale]/patient/account", "page");
  return { success: true };
}
