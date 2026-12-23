"use server";

import { randomBytes } from "crypto";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getAppSession } from "@/lib/auth";
import { corePhoneDigits } from "@/lib/patientMedicalFiles";
import { LAB_BIOMARKERS, evaluateBiomarkerValue } from "@/lib/labReference";

async function requireCurrentPatient(expectedUserId?: string) {
  const session = await getAppSession();
  if (!session || session.role !== "patient") return null;
  if (expectedUserId && session.userId !== expectedUserId) return null;
  return session;
}

// ─── 1. Live Remote Queue Radar ("غادر بيتك الآن") ──────────────────────────

export interface LiveQueueRadarItem {
  appointmentId: string;
  appointmentNumber: string;
  scheduledAtIso: string;
  arrivalStatus: string;
  myQueueNumber: number | null;
  currentWithDoctorQueue: number | null;
  patientsAhead: number;
  avgDurationMinutes: number;
  doctorDelayMinutes: number;
  doctorDelayNote: string | null;
  estimatedEntryIso: string;
  minutesUntilTurn: number;
  recommendedLeaveInMinutes: number;
  doctor: {
    id: string;
    nameAr: string;
    name: string;
    specialtyAr: string;
    specialtyEn: string;
    clinicAddress: string | null;
    phone: string | null;
  };
}

export async function getPatientLiveQueueRadar(userId?: string): Promise<LiveQueueRadarItem[]> {
  const session = await requireCurrentPatient(userId);
  if (!session) return [];
  const targetUserId = userId ?? session.userId;

  const user = await prisma.user.findUnique({
    where: { id: targetUserId },
    select: {
      id: true,
      phone: true,
      nationalId: true,
      familyMembers: { select: { phone: true, nationalId: true } },
    },
  });
  if (!user) return [];

  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  const endOfDay = new Date();
  endOfDay.setHours(23, 59, 59, 999);

  const orFilters: Array<Record<string, unknown>> = [{ patient: { linkedUserId: user.id } }];
  const core = corePhoneDigits(user.phone);
  if (core) {
    orFilters.push({ patientPhone: { endsWith: core } });
    orFilters.push({ patient: { phone: { endsWith: core } } });
  }
  if (user.nationalId?.trim()) {
    orFilters.push({ patientNationalId: user.nationalId.trim() });
    orFilters.push({ patient: { nationalId: user.nationalId.trim() } });
  }
  for (const fm of user.familyMembers) {
    if (fm.nationalId?.trim()) {
      orFilters.push({ patientNationalId: fm.nationalId.trim() });
      orFilters.push({ patient: { nationalId: fm.nationalId.trim() } });
    }
    const fmCore = corePhoneDigits(fm.phone);
    if (fmCore) {
      orFilters.push({ patientPhone: { endsWith: fmCore } });
    }
  }

  const myTodayApts = await prisma.appointment.findMany({
    where: {
      date: { gte: startOfDay, lte: endOfDay },
      status: { notIn: ["cancelled", "completed", "deleted"] },
      deletedAt: null,
      OR: orFilters,
    },
    include: {
      doctor: { include: { specialty: true } },
    },
    orderBy: { date: "asc" },
  });

  const radarItems: LiveQueueRadarItem[] = [];
  const now = new Date();

  for (const apt of myTodayApts) {
    const doc = apt.doctor;
    const avgDuration = doc.appointmentDuration > 0 ? doc.appointmentDuration : 20;
    const activeDelay =
      doc.delayUpdatedAt && doc.delayUpdatedAt >= startOfDay ? doc.delayMinutes : 0;

    // Inspect this doctor's active queue right now
    const clinicQueue = await prisma.appointment.findMany({
      where: {
        doctorId: doc.id,
        date: { gte: startOfDay, lte: endOfDay },
        status: { notIn: ["cancelled", "completed", "deleted"] },
        deletedAt: null,
      },
      select: {
        id: true,
        date: true,
        arrivalStatus: true,
        queueNumber: true,
        returnedFromTest: true,
      },
      orderBy: [{ returnedFromTest: "desc" }, { queueNumber: "asc" }, { date: "asc" }],
    });

    const activeConsult = clinicQueue.find(
      (q) => q.arrivalStatus === "with_doctor" || q.arrivalStatus === "called"
    );
    const waitingQueue = clinicQueue.filter((q) => q.arrivalStatus === "arrived");

    let patientsAhead = 0;
    if (apt.arrivalStatus === "with_doctor" || apt.arrivalStatus === "called") {
      patientsAhead = 0;
    } else if (apt.arrivalStatus === "arrived") {
      const idx = waitingQueue.findIndex((q) => q.id === apt.id);
      patientsAhead = (activeConsult ? 1 : 0) + (idx >= 0 ? idx : waitingQueue.length);
    } else {
      // Not arrived yet: count arrived waiting + earlier scheduled pending appointments
      const earlierPending = clinicQueue.filter(
        (q) =>
          q.id !== apt.id &&
          q.arrivalStatus === "pending" &&
          q.date.getTime() < apt.date.getTime()
      ).length;
      patientsAhead = (activeConsult ? 1 : 0) + waitingQueue.length + earlierPending;
    }

    const queueWaitMs = patientsAhead * avgDuration * 60 * 1000;
    const scheduledBaseMs = Math.max(now.getTime(), apt.date.getTime());
    const estimatedMs =
      apt.arrivalStatus === "arrived"
        ? now.getTime() + queueWaitMs
        : Math.max(scheduledBaseMs, now.getTime() + queueWaitMs);

    const minutesUntilTurn = Math.max(0, Math.round((estimatedMs - now.getTime()) / 60000));
    // Assume ~25 min average Baghdad/governorate commute + 10 min check-in buffer = 35 min before turn
    const recommendedLeaveInMinutes = Math.max(0, minutesUntilTurn - 35);

    radarItems.push({
      appointmentId: apt.id,
      appointmentNumber: apt.appointmentNumber,
      scheduledAtIso: apt.date.toISOString(),
      arrivalStatus: apt.arrivalStatus,
      myQueueNumber: apt.queueNumber,
      currentWithDoctorQueue: activeConsult?.queueNumber ?? null,
      patientsAhead,
      avgDurationMinutes: avgDuration,
      doctorDelayMinutes: activeDelay,
      doctorDelayNote: activeDelay > 0 ? doc.delayNote : null,
      estimatedEntryIso: new Date(estimatedMs).toISOString(),
      minutesUntilTurn,
      recommendedLeaveInMinutes,
      doctor: {
        id: doc.id,
        nameAr: doc.nameAr,
        name: doc.name,
        specialtyAr: doc.specialty.nameAr,
        specialtyEn: doc.specialty.name,
        clinicAddress: doc.clinicAddress,
        phone: doc.phone,
      },
    });
  }

  return radarItems;
}

// ─── 2. Family Care Mode (محفظة العائلة الصحية) ─────────────────────────────

export async function getFamilyMembers(userId: string) {
  const session = await requireCurrentPatient(userId);
  if (!session) return [];
  return prisma.familyMember.findMany({
    where: { ownerUserId: userId },
    orderBy: { createdAt: "asc" },
  });
}

export async function addFamilyMember(
  userId: string,
  data: {
    name: string;
    relation: string;
    gender?: string;
    dateOfBirth?: string;
    bloodType?: string;
    nationalId?: string;
    phone?: string;
    allergies?: string;
    chronicConditions?: string;
  }
): Promise<{ success: boolean }> {
  const session = await requireCurrentPatient(userId);
  if (!session || !data.name.trim()) return { success: false };

  const member = await prisma.familyMember.create({
    data: {
      ownerUserId: userId,
      name: data.name.trim(),
      relation: data.relation || "other",
      gender: data.gender || null,
      dateOfBirth: data.dateOfBirth ? new Date(data.dateOfBirth) : null,
      bloodType: data.bloodType || null,
      nationalId: data.nationalId?.trim() || null,
      phone: data.phone?.trim() || null,
      allergies: data.allergies?.trim() || null,
      chronicConditions: data.chronicConditions?.trim() || null,
    },
  });

  revalidatePath("/[locale]/patient/account", "page");
  revalidatePath("/[locale]/patient/book/[doctorId]", "page");
  return { success: true, member } as any;
}

export async function deleteFamilyMember(userId: string, memberId: string): Promise<{ success: boolean }> {
  const session = await requireCurrentPatient(userId);
  if (!session) return { success: false };
  await prisma.familyMember.deleteMany({
    where: { id: memberId, ownerUserId: userId },
  });
  revalidatePath("/[locale]/patient/account", "page");
  return { success: true };
}

// ─── 3. Smart Lab Analyzer & Biomarker Trend Tracker ────────────────────────

export async function getPatientLabReadings(userId: string) {
  const session = await requireCurrentPatient(userId);
  if (!session) return [];
  return prisma.patientLabReading.findMany({
    where: { userId },
    orderBy: { measuredAt: "asc" },
    take: 500,
  });
}

export async function addPatientLabReadingsBatch(
  userId: string,
  entries: Array<{
    markerKey: string;
    value: number;
    measuredAt?: string;
    familyMemberId?: string | null;
    note?: string;
    refMin?: number;
    refMax?: number;
  }>
): Promise<{ success: boolean; added: number }> {
  const session = await requireCurrentPatient(userId);
  if (!session || entries.length === 0) return { success: false, added: 0 };

  let added = 0;
  for (const entry of entries) {
    const spec = LAB_BIOMARKERS.find((b) => b.key === entry.markerKey);
    if (!spec || Number.isNaN(entry.value)) continue;
    const refMin = entry.refMin ?? spec.refMin;
    const refMax = entry.refMax ?? spec.refMax;
    const status = evaluateBiomarkerValue(spec, entry.value, { refMin, refMax });

    await prisma.patientLabReading.create({
      data: {
        userId,
        familyMemberId: entry.familyMemberId || null,
        markerKey: spec.key,
        markerLabel: spec.labelAr,
        value: entry.value,
        unit: spec.unit,
        refMin,
        refMax,
        status,
        measuredAt: entry.measuredAt ? new Date(entry.measuredAt) : new Date(),
        note: entry.note?.trim() || null,
      },
    });
    added++;
  }

  revalidatePath("/[locale]/patient/account", "page");
  return { success: true, added };
}

export async function deletePatientLabReading(userId: string, readingId: string) {
  const session = await requireCurrentPatient(userId);
  if (!session) return { success: false };
  await prisma.patientLabReading.deleteMany({
    where: { id: readingId, userId },
  });
  revalidatePath("/[locale]/patient/account", "page");
  return { success: true };
}

// ─── 4. QR Emergency Med-ID Card (بطاقة الطوارئ الطبية) ─────────────────────

export async function getOrCreateEmergencyProfile(userId: string) {
  const session = await requireCurrentPatient(userId);
  if (!session) return null;

  let user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      bloodType: true,
      dateOfBirth: true,
      gender: true,
      allergies: true,
      chronicConditions: true,
      currentMedications: true,
      emergencyContact: true,
      emergencyPhone: true,
      emergencyToken: true,
    },
  });
  if (!user) return null;

  if (!user.emergencyToken) {
    const token = randomBytes(12).toString("hex");
    user = await prisma.user.update({
      where: { id: userId },
      data: { emergencyToken: token },
      select: {
        id: true,
        name: true,
        bloodType: true,
        dateOfBirth: true,
        gender: true,
        allergies: true,
        chronicConditions: true,
        currentMedications: true,
        emergencyContact: true,
        emergencyPhone: true,
        emergencyToken: true,
      },
    });
  }

  return user;
}

export async function updateEmergencyMedicalInfo(
  userId: string,
  data: {
    bloodType?: string;
    allergies?: string;
    chronicConditions?: string;
    currentMedications?: string;
    emergencyContact?: string;
    emergencyPhone?: string;
  }
): Promise<{ success: boolean }> {
  const session = await requireCurrentPatient(userId);
  if (!session) return { success: false };

  await prisma.user.update({
    where: { id: userId },
    data: {
      bloodType: data.bloodType?.trim() || null,
      allergies: data.allergies?.trim() || null,
      chronicConditions: data.chronicConditions?.trim() || null,
      currentMedications: data.currentMedications?.trim() || null,
      emergencyContact: data.emergencyContact?.trim() || null,
      emergencyPhone: data.emergencyPhone?.trim() || null,
    },
  });

  revalidatePath("/[locale]/patient/account", "page");
  revalidatePath("/[locale]/emergency/[token]", "page");
  return { success: true };
}

export async function rotateEmergencyToken(userId: string): Promise<{ success: boolean; token?: string }> {
  const session = await requireCurrentPatient(userId);
  if (!session) return { success: false };
  const token = randomBytes(12).toString("hex");
  await prisma.user.update({
    where: { id: userId },
    data: { emergencyToken: token },
  });
  revalidatePath("/[locale]/patient/account", "page");
  return { success: true, token };
}

export async function getPublicEmergencyByToken(token: string) {
  if (!token || token.length < 12) return null;
  return prisma.user.findUnique({
    where: { emergencyToken: token },
    select: {
      name: true,
      bloodType: true,
      gender: true,
      dateOfBirth: true,
      allergies: true,
      chronicConditions: true,
      currentMedications: true,
      emergencyContact: true,
      emergencyPhone: true,
      updatedAt: true,
    },
  });
}

// ─── 5. Smart Waitlist Drop-In (رادار المقعد الشاغر) ────────────────────────

export async function joinDoctorWaitlist(params: {
  doctorId: string;
  preferredDate?: string;
  note?: string;
}): Promise<{ success: boolean; alreadyWaiting?: boolean }> {
  const session = await requireCurrentPatient();
  if (!session) return { success: false };

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: { id: true, name: true, phone: true, nationalId: true },
  });
  if (!user) return { success: false };

  const existing = await prisma.appointmentWaitlist.findFirst({
    where: {
      doctorId: params.doctorId,
      patientUserId: user.id,
      status: { in: ["waiting", "notified"] },
    },
  });
  if (existing) return { success: true, alreadyWaiting: true };

  await prisma.appointmentWaitlist.create({
    data: {
      doctorId: params.doctorId,
      patientUserId: user.id,
      patientName: user.name,
      patientPhone: user.phone ?? "",
      patientNationalId: user.nationalId ?? null,
      preferredDate: params.preferredDate?.trim() || null,
      note: params.note?.trim() || null,
      status: "waiting",
    },
  });

  revalidatePath("/[locale]/patient/account", "page");
  revalidatePath("/[locale]/patient/doctor/[id]", "page");
  return { success: true };
}

export async function leaveDoctorWaitlist(waitlistId: string): Promise<{ success: boolean }> {
  const session = await requireCurrentPatient();
  if (!session) return { success: false };

  await prisma.appointmentWaitlist.deleteMany({
    where: { id: waitlistId, patientUserId: session.userId },
  });
  revalidatePath("/[locale]/patient/account", "page");
  return { success: true };
}

export async function getPatientWaitlistEntries(userId: string) {
  const session = await requireCurrentPatient(userId);
  if (!session) return [];
  return prisma.appointmentWaitlist.findMany({
    where: { patientUserId: userId, status: { in: ["waiting", "notified"] } },
    include: {
      doctor: { include: { specialty: true } },
    },
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
  });
}

/**
 * Triggered automatically whenever an appointment is cancelled/deleted so
 * waiting patients immediately see the opened slot alert!
 */
export async function notifyWaitlistOnSlotFreed(doctorId: string, freedSlotDate: Date): Promise<void> {
  try {
    if (freedSlotDate.getTime() < Date.now()) return;
    const freedDayStr = freedSlotDate.toISOString().slice(0, 10);

    const waitingList = await prisma.appointmentWaitlist.findMany({
      where: {
        doctorId,
        status: "waiting",
        OR: [{ preferredDate: null }, { preferredDate: "" }, { preferredDate: freedDayStr }],
      },
      orderBy: { createdAt: "asc" },
      take: 5,
    });

    if (waitingList.length === 0) return;

    await prisma.appointmentWaitlist.updateMany({
      where: { id: { in: waitingList.map((w) => w.id) } },
      data: {
        status: "notified",
        notifiedSlotIso: freedSlotDate.toISOString(),
        notifiedAt: new Date(),
      },
    });
  } catch (err) {
    console.error("[notifyWaitlistOnSlotFreed]", err);
  }
}

// ─── 6. Patient View of Incoming Doctor-to-Doctor Referrals ─────────────────

export async function getPatientReferrals(userId: string) {
  const session = await requireCurrentPatient(userId);
  if (!session) return [];

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, phone: true, nationalId: true },
  });
  if (!user) return [];

  const orMatch: Array<Record<string, unknown>> = [{ linkedPatientUserId: user.id }];
  const core = corePhoneDigits(user.phone);
  if (core) orMatch.push({ patientPhone: { endsWith: core } });
  if (user.nationalId?.trim()) orMatch.push({ patientNationalId: user.nationalId.trim() });

  return prisma.doctorReferral.findMany({
    where: { OR: orMatch },
    include: {
      fromDoctor: { include: { specialty: true } },
      toDoctor: { include: { specialty: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 20,
  });
}
