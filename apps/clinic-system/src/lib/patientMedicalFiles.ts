import { revalidatePath } from "next/cache";
import { isSystemRls, withSystemRls } from "@iraq-clinic/database";
import { prisma } from "@/lib/prisma";

export function normalizeDigits(v: string | null | undefined): string {
  return (v ?? "").replace(/\D/g, "");
}

/** Core last-10 Iraqi mobile digits (e.g. "7701234567") so 0770..., 964770..., +964770... match */
export function corePhoneDigits(v: string | null | undefined): string | null {
  const d = normalizeDigits(v);
  if (d.length < 9) return null;
  return d.length >= 10 ? d.slice(-10) : d;
}

export async function resolveMatchingPatientUserId(params: {
  phone?: string | null;
  email?: string | null;
  nationalId?: string | null;
}): Promise<string | null> {
  if (!isSystemRls()) return withSystemRls(() => resolveMatchingPatientUserId(params));
  const email = params.email?.trim().toLowerCase() || null;
  const nationalId = params.nationalId?.trim() || null;
  const corePhone = corePhoneDigits(params.phone);

  const orClauses: Array<Record<string, unknown>> = [];
  if (email) orClauses.push({ email: { equals: email, mode: "insensitive" } });
  if (nationalId && nationalId.length >= 4) orClauses.push({ nationalId });
  if (corePhone) orClauses.push({ phone: { endsWith: corePhone } });

  if (orClauses.length === 0) return null;

  const matched = await prisma.user.findFirst({
    where: {
      role: "patient",
      isActive: true,
      OR: orClauses,
    },
    select: { id: true },
  });

  return matched?.id ?? null;
}

/**
 * Automatically links (if needed) and publishes/updates the patient's medical file
 * from this doctor so the patient sees the update immediately in their account.
 */
export async function syncPatientChartToPatientAccount(patientId: string): Promise<void> {
  try {
    const patient = await prisma.patient.findUnique({
      where: { id: patientId },
      select: {
        id: true,
        linkedUserId: true,
        phone: true,
        email: true,
        nationalId: true,
      },
    });
    if (!patient) return;

    let linkedUserId = patient.linkedUserId;
    if (!linkedUserId) {
      linkedUserId = await resolveMatchingPatientUserId({
        phone: patient.phone,
        email: patient.email,
        nationalId: patient.nationalId,
      });
    }

    await prisma.patient.update({
      where: { id: patient.id },
      data: {
        chartPublishedAt: new Date(),
        ...(linkedUserId && !patient.linkedUserId ? { linkedUserId } : {}),
      },
    });

    revalidatePath("/[locale]/patient/account", "page");
  } catch (err) {
    console.error("[syncPatientChartToPatientAccount]", err);
  }
}

export async function canPatientUserAccessPatientRecord(
  userId: string,
  patientId: string
): Promise<boolean> {
  const [user, patient] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, role: true, phone: true, email: true, nationalId: true },
    }),
    prisma.patient.findUnique({
      where: { id: patientId },
      select: { id: true, linkedUserId: true, phone: true, email: true, nationalId: true },
    }),
  ]);

  if (!user || user.role !== "patient" || !patient) return false;
  if (patient.linkedUserId === user.id) return true;

  const userEmail = user.email?.trim().toLowerCase();
  const patEmail = patient.email?.trim().toLowerCase();
  if (userEmail && patEmail && userEmail === patEmail) return true;

  if (
    user.nationalId?.trim() &&
    patient.nationalId?.trim() &&
    user.nationalId.trim() === patient.nationalId.trim()
  ) {
    return true;
  }

  const uCore = corePhoneDigits(user.phone);
  const pCore = corePhoneDigits(patient.phone);
  if (uCore && pCore && uCore === pCore) return true;

  return false;
}

export interface DoctorMedicalFileDTO {
  doctorId: string;
  patientRecordId: string;
  patientNumber: string;
  lastUpdatedAt: string;
  doctor: {
    id: string;
    name: string;
    nameAr: string;
    phone: string | null;
    clinicAddress: string | null;
    logoUrl: string | null;
    qualification: string | null;
    qualificationAr: string | null;
    specialty: {
      id: string;
      name: string;
      nameAr: string;
    };
  };
  patientSummary: {
    bloodType: string | null;
    allergies: string | null;
    medicalHistory: string | null;
    isRecurring: boolean;
    treatmentType: string | null;
    totalSessions: number | null;
    sessionsCompleted: number | null;
    nextVisitDate: string | null;
  };
  diagnoses: Array<{
    id: string;
    title: string;
    status: string;
    createdAt: string;
  }>;
  clinicalNotes: Array<{
    id: string;
    body: string;
    createdAt: string;
  }>;
  documents: Array<{
    id: string;
    title: string;
    category: string;
    fileName: string;
    mimeType: string;
    sizeBytes: number;
    note: string | null;
    createdAt: string;
  }>;
  visits: Array<{
    id: string;
    appointmentNumber: string;
    date: string;
    completedAt: string | null;
    type: string;
    reason: string | null;
    diagnosis: string | null;
    prescription: string | null;
    notes: string | null;
  }>;
}

/**
 * Fetches the patient's medical files grouped strictly 1-per-doctor.
 * Automatically links any unlinked clinic Patient records matching phone/email/nationalId.
 */
export async function getPatientDoctorMedicalFiles(userId: string): Promise<DoctorMedicalFileDTO[]> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      role: true,
      phone: true,
      email: true,
      nationalId: true,
      username: true,
    },
  });
  if (!user || user.role !== "patient") return [];

  const corePhone = corePhoneDigits(user.phone);
  const email = user.email?.trim().toLowerCase() || null;
  const nationalId = user.nationalId?.trim() || null;

  const matchOr: Array<Record<string, unknown>> = [{ linkedUserId: user.id }];
  if (corePhone) matchOr.push({ phone: { endsWith: corePhone } });
  if (user.username && !user.username.startsWith("pending_")) {
    matchOr.push({ phone: user.username });
  }
  if (email) matchOr.push({ email: { equals: email, mode: "insensitive" } });
  if (nationalId && nationalId.length >= 4) matchOr.push({ nationalId });

  const rawPatients = await prisma.patient.findMany({
    where: {
      doctorId: { not: null },
      isActive: true,
      OR: matchOr,
    },
    include: {
      doctor: {
        include: { specialty: true },
      },
      diagnoses: {
        orderBy: { createdAt: "desc" },
      },
      clinicalNotes: {
        orderBy: { createdAt: "desc" },
      },
      documents: {
        orderBy: { createdAt: "desc" },
      },
      appointments: {
        where: {
          status: "completed",
          deletedAt: null,
        },
        orderBy: [{ completedAt: "desc" }, { date: "desc" }],
      },
    },
    orderBy: { updatedAt: "desc" },
  });

  // Backfill linkedUserId for any matched unlinked records
  const unlinkedIds = rawPatients.filter((p) => !p.linkedUserId).map((p) => p.id);
  if (unlinkedIds.length > 0) {
    await prisma.patient
      .updateMany({
        where: { id: { in: unlinkedIds }, linkedUserId: null },
        data: { linkedUserId: user.id },
      })
      .catch(() => undefined);
  }

  // Group strictly 1 medical file per Doctor
  const byDoctor = new Map<string, DoctorMedicalFileDTO>();

  for (const p of rawPatients) {
    if (!p.doctor || !p.doctorId) continue;

    const hasMedicalContent =
      p.chartPublishedAt != null ||
      p.appointments.length > 0 ||
      p.diagnoses.length > 0 ||
      p.clinicalNotes.length > 0 ||
      p.documents.length > 0 ||
      Boolean(p.medicalHistory?.trim()) ||
      Boolean(p.allergies?.trim()) ||
      Boolean(p.treatmentType?.trim());

    if (!hasMedicalContent) continue;

    const timestamps: number[] = [
      p.updatedAt.getTime(),
      ...(p.chartPublishedAt ? [p.chartPublishedAt.getTime()] : []),
      ...p.appointments.map((a) => (a.completedAt ?? a.updatedAt).getTime()),
      ...p.diagnoses.map((d) => d.createdAt.getTime()),
      ...p.clinicalNotes.map((n) => n.createdAt.getTime()),
      ...p.documents.map((doc) => doc.createdAt.getTime()),
    ];
    const latestMs = Math.max(...timestamps);

    const mappedVisits = p.appointments.map((a) => ({
      id: a.id,
      appointmentNumber: a.appointmentNumber,
      date: a.date.toISOString(),
      completedAt: a.completedAt ? a.completedAt.toISOString() : null,
      type: a.type,
      reason: a.reason,
      diagnosis: a.diagnosis,
      prescription: a.prescription,
      notes: extractCleanDoctorNotes(a.notes),
    }));

    const mappedDiagnoses = p.diagnoses.map((d) => ({
      id: d.id,
      title: d.title,
      status: d.status,
      createdAt: d.createdAt.toISOString(),
    }));
    const seenDx = new Set(mappedDiagnoses.map((d) => d.title.trim().toLowerCase()));
    for (const a of p.appointments) {
      const dx = a.diagnosis?.trim();
      if (dx && !seenDx.has(dx.toLowerCase())) {
        seenDx.add(dx.toLowerCase());
        mappedDiagnoses.push({
          id: `visit-dx-${a.id}`,
          title: dx,
          status: "active",
          createdAt: (a.completedAt ?? a.date).toISOString(),
        });
      }
    }

    const mappedNotes = p.clinicalNotes.map((n) => ({
      id: n.id,
      body: n.body,
      createdAt: n.createdAt.toISOString(),
    }));

    const mappedDocs = p.documents.map((doc) => ({
      id: doc.id,
      title: doc.title,
      category: doc.category,
      fileName: doc.fileName,
      mimeType: doc.mimeType,
      sizeBytes: doc.sizeBytes,
      note: doc.note,
      createdAt: doc.createdAt.toISOString(),
    }));

    const existing = byDoctor.get(p.doctorId);
    if (!existing) {
      byDoctor.set(p.doctorId, {
        doctorId: p.doctorId,
        patientRecordId: p.id,
        patientNumber: p.patientNumber,
        lastUpdatedAt: new Date(latestMs).toISOString(),
        doctor: {
          id: p.doctor.id,
          name: p.doctor.name,
          nameAr: p.doctor.nameAr,
          phone: p.doctor.phone,
          clinicAddress: p.doctor.clinicAddress,
          logoUrl: p.doctor.logoUrl,
          qualification: p.doctor.qualification,
          qualificationAr: p.doctor.qualificationAr,
          specialty: {
            id: p.doctor.specialty.id,
            name: p.doctor.specialty.name,
            nameAr: p.doctor.specialty.nameAr,
          },
        },
        patientSummary: {
          bloodType: p.bloodType,
          allergies: p.allergies,
          medicalHistory: p.medicalHistory,
          isRecurring: p.isRecurring,
          treatmentType: p.treatmentType,
          totalSessions: p.totalSessions,
          sessionsCompleted: p.sessionsCompleted,
          nextVisitDate: p.nextVisitDate ? p.nextVisitDate.toISOString() : null,
        },
        diagnoses: mappedDiagnoses,
        clinicalNotes: mappedNotes,
        documents: mappedDocs,
        visits: mappedVisits,
      });
    } else {
      // Merge into the single doctor file if multiple Patient records existed
      if (latestMs > new Date(existing.lastUpdatedAt).getTime()) {
        existing.lastUpdatedAt = new Date(latestMs).toISOString();
      }
      existing.diagnoses.push(...mappedDiagnoses);
      existing.clinicalNotes.push(...mappedNotes);
      existing.documents.push(...mappedDocs);
      existing.visits.push(...mappedVisits);
      existing.patientSummary.bloodType ||= p.bloodType;
      existing.patientSummary.allergies ||= p.allergies;
      existing.patientSummary.medicalHistory ||= p.medicalHistory;
      if (p.isRecurring) {
        existing.patientSummary.isRecurring = true;
        existing.patientSummary.treatmentType ||= p.treatmentType;
        existing.patientSummary.totalSessions ??= p.totalSessions;
        existing.patientSummary.sessionsCompleted ??= p.sessionsCompleted;
        existing.patientSummary.nextVisitDate ||= p.nextVisitDate ? p.nextVisitDate.toISOString() : null;
      }
    }
  }

  return Array.from(byDoctor.values()).sort(
    (a, b) => new Date(b.lastUpdatedAt).getTime() - new Date(a.lastUpdatedAt).getTime()
  );
}

/** Strips auto-generated booking metadata if notes only contain booking demographics */
function extractCleanDoctorNotes(notes: string | null): string | null {
  if (!notes) return null;
  const trimmed = notes.trim();
  if (!trimmed) return null;
  // Filter out pure auto-booking metadata parts like "العمر: 30 · الجنس: male · رقم الهوية: ..."
  const parts = trimmed
    .split(" · ")
    .map((s) => s.trim())
    .filter(
      (part) =>
        part &&
        !part.startsWith("العمر:") &&
        !part.startsWith("الجنس:") &&
        !part.startsWith("فصيلة الدم:") &&
        !part.startsWith("رقم الهوية:") &&
        !part.startsWith("جهة اتصال الطوارئ:") &&
        !part.startsWith("هاتف الطوارئ:")
    );
  return parts.length > 0 ? parts.join(" · ") : null;
}
