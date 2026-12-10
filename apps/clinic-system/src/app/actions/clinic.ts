"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { generateId } from "@/lib/utils";
import { isAppointmentSlotAvailable } from "@/app/actions/appointmentAvailability";
import { resolveMatchingPatientUserId, syncPatientChartToPatientAccount } from "@/lib/patientMedicalFiles";
import { recordSecretaryNotice } from "@/lib/secretaryNotices";
import { clinicDateTime, clinicDayKey } from "@/lib/timeFormat";

function parseBookingDob(value?: string) {
  if (!value) return undefined;
  const [year, month, day] = value.split("-").map(Number);
  if (!year || !month || !day) return undefined;
  return new Date(Date.UTC(year, month - 1, day, 12));
}

function keepTodayExamHolds<T extends { arrivalStatus: string; date: Date }>(rows: T[]) {
  const today = clinicDayKey(new Date());
  return rows.filter((row) => row.arrivalStatus !== "on_hold" || clinicDayKey(row.date) === today);
}

function keepLiveClinicBoard<T extends { arrivalStatus: string; date: Date; type: string }>(rows: T[]) {
  const today = clinicDayKey(new Date());
  return keepTodayExamHolds(rows).filter((row) => row.type !== "surgery" || clinicDayKey(row.date) === today);
}

function examReviewReason(reason: string | null | undefined, note: string) {
  const current = reason?.trim();
  return current ? `${current} · ${note}` : note;
}

/** A later booking for a patient who was sent out for a test becomes a result-review visit. */
export async function examReviewForNewVisit(doctorId: string, patientId: string, newDate: Date) {
  const open = await prisma.appointment.findMany({
    where: {
      doctorId,
      patientId,
      arrivalStatus: "on_hold",
      status: { notIn: ["completed", "deleted", "cancelled"] },
    },
    orderBy: { date: "desc" },
  });
  const newDay = clinicDayKey(newDate);
  const fromAnotherDay = open.filter((row) => clinicDayKey(row.date) !== newDay);
  if (fromAnotherDay.length === 0) return null;

  const examName = fromAnotherDay[0].holdReason?.trim() || "فحص";
  await prisma.appointment.updateMany({
    where: { id: { in: fromAnotherDay.map((row) => row.id) } },
    data: { status: "completed", arrivalStatus: "done", completedAt: new Date(), holdReason: null },
  });
  const latest = fromAnotherDay[0];
  await prisma.appointment.update({
    where: { id: latest.id },
    data: {
      notes: [latest.notes, "أُغلق من لوحة الفحص الخارجي. النتيجة تُراجع في الموعد التالي."].filter(Boolean).join("\n"),
      diagnosis: latest.diagnosis ?? "أُرسل للفحص، وتُراجع النتيجة في الموعد التالي",
    },
  });

  return { holdReason: examName, reasonNote: `رؤية نتيجة الفحص (${examName})` };
}

function noticeWhen(date: Date) {
  return new Intl.DateTimeFormat("ar-IQ", {
    timeZone: "UTC",
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

const NOTICE_TYPE: Record<string, string> = {
  consultation: "استشارة",
  followUp: "متابعة",
  emergency: "طارئ",
  procedure: "إجراء طبي",
};

// ─── Queue / Arrival ───────────────────────────────────────────
export async function getTodayQueue(doctorId: string) {
  const now = new Date();
  const start = new Date(now); start.setHours(-2, 0, 0, 0);
  const end = new Date(now); end.setHours(25, 59, 59, 999);

  return prisma.appointment.findMany({
    where: { doctorId, date: { gte: start, lte: end } },
    include: { patient: true },
    orderBy: [{ queueNumber: "asc" }, { date: "asc" }],
  });
}

export async function checkInPatient(appointmentId: string, doctorId: string) {
  // Get max queue number for today
  const start = new Date(); start.setHours(0, 0, 0, 0);
  const end = new Date(); end.setHours(23, 59, 59, 999);

  const maxQueue = await prisma.appointment.aggregate({
    where: { doctorId, date: { gte: start, lte: end }, queueNumber: { not: null } },
    _max: { queueNumber: true },
  });

  const nextQueue = (maxQueue._max.queueNumber ?? 0) + 1;

  const checked = await prisma.appointment.update({
    where: { id: appointmentId },
    data: { arrivalStatus: "arrived", queueNumber: nextQueue, status: "confirmed" },
    select: { patient: { select: { name: true } } },
  });
  await recordSecretaryNotice(doctorId, `سجّل وصول ${checked.patient.name} برقم ${nextQueue}`);

  revalidatePath("/[locale]/secretary", "page");
  revalidatePath("/[locale]/waiting", "page");
  revalidatePath("/[locale]/doctor", "page");
  return { success: true, queueNumber: nextQueue };
}

export async function callNextPatient(doctorId: string) {
  const finishing = await prisma.appointment.findMany({
    where: { doctorId, arrivalStatus: { in: ["with_doctor", "called"] } },
    select: { id: true, patientId: true },
  });
  // Mark current "with_doctor" or "called" as done
  await prisma.appointment.updateMany({
    where: { doctorId, arrivalStatus: { in: ["with_doctor", "called"] } },
    data: { arrivalStatus: "done", status: "completed", completedAt: new Date() },
  });
  for (const f of finishing) {
    await syncPatientChartToPatientAccount(f.patientId);
  }

  // Prioritize returnedFromTest patients, then by queue number
  const next = await prisma.appointment.findFirst({
    where: { doctorId, arrivalStatus: "arrived" },
    orderBy: [{ returnedFromTest: "desc" }, { queueNumber: "asc" }],
    include: { patient: true },
  });

  if (next) {
    await prisma.appointment.update({
      where: { id: next.id },
      data: { arrivalStatus: "called" },
    });
    await recordSecretaryNotice(doctorId, `استدعى ${next.patient.name}`);
  }

  revalidatePath("/[locale]/doctor", "page");
  revalidatePath("/[locale]/secretary", "page");
  revalidatePath("/[locale]/waiting", "page");
  return { success: true, next };
}

export async function confirmPatientEntry(appointmentId: string, doctorId: string) {
  const apt = await prisma.appointment.findFirst({
    where: { id: appointmentId, doctorId, arrivalStatus: "called" },
    select: { id: true, patient: { select: { name: true } } },
  });
  if (!apt) return { success: false };

  await prisma.appointment.update({
    where: { id: appointmentId },
    data: { arrivalStatus: "with_doctor" },
  });
  await recordSecretaryNotice(doctorId, `أكّد دخول ${apt.patient.name} إلى غرفة الطبيب`);

  revalidatePath("/[locale]/doctor", "page");
  revalidatePath("/[locale]/secretary", "page");
  revalidatePath("/[locale]/waiting", "page");
  return { success: true };
}

export async function updateDiagnosis(appointmentId: string, doctorId: string, data: {
  diagnosis?: string; prescription?: string; notes?: string;
}) {
  const apt = await prisma.appointment.update({
    where: { id: appointmentId },
    data: { ...data, arrivalStatus: "done", status: "completed", completedAt: new Date() },
    select: { patientId: true },
  });

  await syncPatientChartToPatientAccount(apt.patientId);
  revalidatePath("/[locale]/doctor", "page");
  return { success: true };
}

// ─── Quick Booking (Secretary) ─────────────────────────────────
export async function quickBookAppointment(doctorId: string, data: {
  patientName: string;
  patientPhone: string;
  patientGender: string;
  patientNationalId: string;          // required
  patientNameAr?: string;
  patientBloodType?: string;
  patientDateOfBirth?: string;
  date: string;
  time: string;
  type?: string;
  reason?: string;
  notes?: string;
  existingPatientId?: string;
}): Promise<{ success: boolean; error?: string }> {
  // Validate national ID
  const nationalId = data.patientNationalId?.trim();
  if (!nationalId) return { success: false, error: "national_id_required" };

  const available = await isAppointmentSlotAvailable(doctorId, data.date, data.time);
  if (!available) return { success: false, error: "slot_taken" };

  let patientId = data.existingPatientId;

  if (!patientId) {
    // Auto-create patient & link to matching patient account if registered
    const patientNumber = generateId("P");
    const linkedUserId = await resolveMatchingPatientUserId({
      phone: data.patientPhone,
      nationalId,
    });
    const patient = await prisma.patient.create({
      data: {
        name: data.patientName,
        nameAr: data.patientNameAr,
        phone: data.patientPhone,
        gender: data.patientGender,
        nationalId,
        bloodType: data.patientBloodType || null,
        dateOfBirth: parseBookingDob(data.patientDateOfBirth),
        patientNumber,
        doctorId,
        linkedUserId,
      },
    });
    patientId = patient.id;
  } else {
    await prisma.patient.update({
      where: { id: patientId },
      data: {
        nationalId,
        ...(data.patientName ? { name: data.patientName } : {}),
        ...(data.patientPhone ? { phone: data.patientPhone } : {}),
        ...(data.patientGender ? { gender: data.patientGender } : {}),
        ...(data.patientBloodType ? { bloodType: data.patientBloodType } : {}),
        ...(parseBookingDob(data.patientDateOfBirth) ? { dateOfBirth: parseBookingDob(data.patientDateOfBirth) } : {}),
      },
    });
  }

  const appointmentNumber = generateId("APT");
  const dateTime = clinicDateTime(data.date, data.time);

  const doctor = await prisma.doctor.findUnique({ where: { id: doctorId }, select: { appointmentDuration: true } });
  const { checkFreeFollowUpEligibility } = await import("@/app/actions/smartDoctorSuite");
  const followUpCheck = await checkFreeFollowUpEligibility(doctorId, {
    patientId,
    nationalId,
    phone: data.patientPhone,
    targetDateStr: data.date,
  });
  const effectiveType =
    followUpCheck.eligible && (!data.type || data.type === "consultation" || data.type === "followUp")
      ? "followUp"
      : (data.type ?? "consultation");
  const isFreeFollowUp = followUpCheck.eligible && effectiveType === "followUp";

  const notesParts: string[] = [];
  if (data.notes) notesParts.push(data.notes);
  if (isFreeFollowUp) notesParts.push("مراجعة مجانية ضمن المهلة");
  notesParts.push(`رقم الهوية: ${nationalId}`);

  const examReview = await examReviewForNewVisit(doctorId, patientId, dateTime);
  await prisma.appointment.create({
    data: {
      appointmentNumber,
      patientId,
      doctorId,
      date: dateTime,
      duration: doctor?.appointmentDuration && doctor.appointmentDuration > 0 ? doctor.appointmentDuration : 30,
      type: effectiveType,
      status: "scheduled",
      isPaid: isFreeFollowUp,
      feeAmount: isFreeFollowUp ? 0 : null,
      reason: examReview
        ? examReviewReason(data.reason, examReview.reasonNote)
        : (effectiveType === "surgery" && data.notes?.trim() ? data.notes.trim() : data.reason),
      holdReason: examReview?.holdReason ?? null,
      notes: notesParts.join(" · "),
      patientNationalId: nationalId,
      patientGender: data.patientGender || null,
      patientBloodType: data.patientBloodType || null,
    },
  });
  const bookedDetails = [
    data.patientBloodType ? `فصيلة الدم ${data.patientBloodType}` : "",
    data.patientDateOfBirth ? `تاريخ الميلاد ${data.patientDateOfBirth}` : "",
  ].filter(Boolean);
  await recordSecretaryNotice(
    doctorId,
    `حجز موعداً للمريض ${data.patientName} يوم ${noticeWhen(dateTime)} (${NOTICE_TYPE[effectiveType] ?? effectiveType})${bookedDetails.length ? ` — ${bookedDetails.join("، ")}` : ""}`
  );

  revalidatePath("/[locale]/secretary", "page");
  revalidatePath("/[locale]/doctor", "page");
  return { success: true };
}

// ─── Patient national-ID lookup for auto-fill in booking form ──────────────
export async function lookupPatientByNationalId(doctorId: string, nationalId: string): Promise<{
  id: string;
  name: string;
  nameAr: string | null;
  phone: string;
  gender: string;
  nationalId: string | null;
  bloodType: string | null;
  dateOfBirth: string | null;
  visitCount: number;
  lastVisit: {
    date: Date;
    diagnosis: string | null;
    prescription: string | null;
    notes: string | null;
    type: string;
    appointmentNumber: string;
  } | null;
} | null> {
  const trimmed = nationalId.trim();
  if (!trimmed || trimmed.length < 3) return null;

  const patient = await prisma.patient.findFirst({
    where: { doctorId, nationalId: trimmed },
    include: {
      appointments: {
        where: { status: "completed", deletedAt: null },
        orderBy: { date: "desc" },
        take: 1,
        select: {
          date: true,
          diagnosis: true,
          prescription: true,
          notes: true,
          type: true,
          appointmentNumber: true,
        },
      },
      _count: { select: { appointments: { where: { status: "completed" } } } },
    },
  });

  if (!patient) return null;

  const last = patient.appointments[0] ?? null;
  return {
    id: patient.id,
    name: patient.name,
    nameAr: patient.nameAr,
    phone: patient.phone,
    gender: patient.gender,
    nationalId: patient.nationalId,
    bloodType: patient.bloodType,
    dateOfBirth: patient.dateOfBirth ? patient.dateOfBirth.toISOString().slice(0, 10) : null,
    visitCount: patient._count.appointments,
    lastVisit: last ? {
      date: last.date,
      diagnosis: last.diagnosis,
      prescription: last.prescription,
      notes: last.notes,
      type: last.type,
      appointmentNumber: last.appointmentNumber,
    } : null,
  };
}

// ─── Patient phone lookup for auto-fill in booking form ────────────────────
export async function lookupPatientByPhone(doctorId: string, phone: string): Promise<{
  id: string;
  name: string;
  nameAr: string | null;
  phone: string;
  gender: string;
  nationalId: string | null;
  bloodType: string | null;
  visitCount: number;
  lastVisit: {
    date: Date;
    diagnosis: string | null;
    prescription: string | null;
    notes: string | null;
    type: string;
    appointmentNumber: string;
  } | null;
} | null> {
  const normalized = phone.replace(/\D/g, "");
  if (!normalized || normalized.length < 7) return null;

  const patient = await prisma.patient.findFirst({
    where: {
      doctorId,
      OR: [
        { phone: { contains: normalized } },
        { phone: normalized },
      ],
    },
    include: {
      appointments: {
        where: { status: "completed", deletedAt: null },
        orderBy: { date: "desc" },
        take: 1,
        select: {
          date: true,
          diagnosis: true,
          prescription: true,
          notes: true,
          type: true,
          appointmentNumber: true,
        },
      },
      _count: {
        select: {
          appointments: { where: { status: "completed" } },
        },
      },
    },
  });

  if (!patient) return null;

  const last = patient.appointments[0] ?? null;
  return {
    id: patient.id,
    name: patient.name,
    nameAr: patient.nameAr,
    phone: patient.phone,
    gender: patient.gender,
    nationalId: patient.nationalId,
    bloodType: patient.bloodType,
    visitCount: patient._count.appointments,
    lastVisit: last ? {
      date: last.date,
      diagnosis: last.diagnosis,
      prescription: last.prescription,
      notes: last.notes,
      type: last.type,
      appointmentNumber: last.appointmentNumber,
    } : null,
  };
}

export async function getSecretaryDoctorId(userId: string): Promise<string | null> {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  return user?.linkedDoctorId ?? null;
}

export async function getDoctorForDisplay(doctorId: string) {
  return prisma.doctor.findUnique({
    where: { id: doctorId },
    include: { specialty: true },
  });
}

export async function getWaitingRoomData(doctorId: string) {
  // No date filter - show all active appointments to avoid timezone issues
  const appointments = keepLiveClinicBoard(await prisma.appointment.findMany({
    where: { doctorId, status: { not: "completed" } },
    include: { patient: true },
    orderBy: [{ returnedFromTest: "desc" }, { queueNumber: "asc" }, { date: "asc" }],
  }));

  const waiting    = appointments.filter(a => a.arrivalStatus === "arrived");
  const called     = appointments.find(a => a.arrivalStatus === "called");
  const withDoctor = appointments.find(a => a.arrivalStatus === "with_doctor");
  const onHold     = appointments.filter(a => a.arrivalStatus === "on_hold");
  const pending    = appointments.filter(a => a.arrivalStatus === "pending");

  return { waiting, called, withDoctor, onHold, done: [], pending, total: appointments.length };
}

export async function markPayment(appointmentId: string, doctorId: string, isPaid: boolean) {
  const apt = await prisma.appointment.findFirst({
    where: { id: appointmentId, doctorId },
    include: { patient: { select: { name: true } } },
  });
  if (!apt) return { success: false };
  const doctor = isPaid
    ? await prisma.doctor.findUnique({ where: { id: doctorId }, select: { consultationFee: true } })
    : null;
  await prisma.appointment.update({
    where: { id: appointmentId },
    data: {
      isPaid,
      feeAmount: isPaid ? (apt.feeAmount ?? doctor?.consultationFee ?? null) : apt.feeAmount,
    },
  });
  await recordSecretaryNotice(
    doctorId,
    isPaid ? `علّم كشف ${apt.patient.name} مدفوعاً` : `ألغى دفع كشف ${apt.patient.name}`
  );
  revalidatePath("/[locale]/secretary", "page");
  revalidatePath("/[locale]/doctor", "page");
  return { success: true };
}

export async function completeAppointment(appointmentId: string, doctorId: string, data?: {
  diagnosis?: string; prescription?: string; notes?: string;
}) {
  const apt = await prisma.appointment.findFirst({ where: { id: appointmentId, doctorId } });
  if (!apt) return { success: false };
  
  await prisma.appointment.update({
    where: { id: appointmentId },
    data: {
      ...data,
      arrivalStatus: "done",
      status: "completed",
      completedAt: new Date(),
    },
  });

  // Automatically publish/update the patient's medical file in their account
  await syncPatientChartToPatientAccount(apt.patientId);
  const finished = await prisma.patient.findUnique({ where: { id: apt.patientId }, select: { name: true } });
  await recordSecretaryNotice(doctorId, `أنهى جلسة ${finished?.name ?? "المريض"}`);

  revalidatePath("/[locale]/doctor", "page");
  revalidatePath("/[locale]/secretary", "page");
  revalidatePath("/[locale]/waiting", "page");
  return { success: true };
}

export async function getAllAppointmentsForArchive(doctorId: string) {
  const [completed, pending] = await Promise.all([
    prisma.appointment.findMany({
      where: { doctorId, status: "completed" },
      include: { patient: true },
      orderBy: { completedAt: "desc" },
    }),
    prisma.appointment.findMany({
      where: { doctorId, status: { not: "completed" } },
      include: { patient: true },
      orderBy: { date: "asc" },
    }),
  ]);
  return { completed, pending: keepTodayExamHolds(pending) };
}

export async function getCompletedAppointments(doctorId: string) {
  return prisma.appointment.findMany({
    where: { doctorId, status: "completed" },
    include: { patient: true },
    orderBy: { completedAt: "desc" },
    take: 50,
  });
}

export async function getTodaySyncedQueue(doctorId: string) {
  return keepLiveClinicBoard(await prisma.appointment.findMany({
    where: { doctorId, status: { notIn: ["completed", "deleted"] } },
    include: { patient: true },
    orderBy: [{ returnedFromTest: "desc" }, { queueNumber: "asc" }, { date: "asc" }],
  }));
}

export async function getAllUpcomingAppointments(doctorId: string) {
  const start = new Date(); start.setHours(0, 0, 0, 0);

  return prisma.appointment.findMany({
    where: { doctorId, date: { gte: start }, status: { notIn: ["completed", "deleted"] } },
    include: { patient: true },
    orderBy: { date: "asc" },
  });
}

export async function getSecretaryDeletedAppointments(doctorId: string) {
  const start = new Date(); start.setHours(0, 0, 0, 0);
  return prisma.appointment.findMany({
    where: {
      doctorId,
      status: "deleted",
      deletedAt: { gte: start },
    },
    include: { patient: true },
    orderBy: { deletedAt: "desc" },
  });
}

// ── Hold for Test ──────────────────────────────────────────────
export async function holdPatientForTest(appointmentId: string, doctorId: string, holdReason: string) {
  const apt = await prisma.appointment.findFirst({ where: { id: appointmentId, doctorId, arrivalStatus: "with_doctor" } });
  if (!apt) return { success: false };

  await prisma.appointment.update({
    where: { id: appointmentId },
    data: {
      arrivalStatus: "on_hold",
      holdReason,
      returnedFromTest: false,
      backFromExam: false,
      returnQueuePriority: null,
    },
  });

  revalidatePath("/[locale]/doctor", "page");
  revalidatePath("/[locale]/secretary", "page");
  revalidatePath("/[locale]/waiting", "page");
  return { success: true };
}

async function nextQueueNumber(doctorId: string) {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const end = new Date();
  end.setHours(23, 59, 59, 999);
  const maxQueue = await prisma.appointment.aggregate({
    where: { doctorId, date: { gte: start, lte: end }, queueNumber: { not: null } },
    _max: { queueNumber: true },
  });
  return (maxQueue._max.queueNumber ?? 0) + 1;
}

export async function setReturnQueuePriority(
  appointmentId: string,
  doctorId: string,
  withPriority: boolean,
) {
  const apt = await prisma.appointment.findFirst({
    where: { id: appointmentId, doctorId, arrivalStatus: { in: ["on_hold", "arrived"] } },
  });
  if (!apt) return { success: false };
  if (apt.arrivalStatus === "arrived" && !apt.backFromExam && !apt.returnedFromTest) return { success: false };

  if (apt.arrivalStatus === "on_hold") {
    await prisma.appointment.update({
      where: { id: appointmentId },
      data: { returnQueuePriority: withPriority },
    });
  } else {
    await prisma.appointment.update({
      where: { id: appointmentId },
      data: {
        returnQueuePriority: withPriority,
        returnedFromTest: withPriority,
        backFromExam: true,
        queueNumber: withPriority ? (apt.queueNumber ?? await nextQueueNumber(doctorId)) : await nextQueueNumber(doctorId),
      },
    });
  }

  const patient = await prisma.patient.findUnique({ where: { id: apt.patientId }, select: { name: true } });
  await recordSecretaryNotice(
    doctorId,
    withPriority
      ? `حدّد أولوية الطابور لـ ${patient?.name ?? "المريض"} العائد من الفحص`
      : `ترك ${patient?.name ?? "المريض"} العائد من الفحص بدون أولوية`,
  );
  revalidatePath("/[locale]/doctor", "page");
  revalidatePath("/[locale]/secretary", "page");
  revalidatePath("/[locale]/waiting", "page");
  return { success: true };
}

export async function patientReturnedFromTest(appointmentId: string, doctorId: string) {
  const apt = await prisma.appointment.findFirst({
    where: { id: appointmentId, doctorId, arrivalStatus: "on_hold" },
  });
  if (!apt) return { success: false };

  // Only an explicit doctor choice puts the patient at the front. No choice means the end.
  const withPriority = apt.returnQueuePriority === true;
  const nextNumber = await nextQueueNumber(doctorId);
  const queueNum = withPriority ? (apt.queueNumber ?? nextNumber) : nextNumber;

  await prisma.appointment.update({
    where: { id: appointmentId },
    data: {
      arrivalStatus: "arrived",
      holdReason: null,
      queueNumber: queueNum,
      returnedFromTest: withPriority,
      backFromExam: true,
      returnQueuePriority: withPriority ? true : apt.returnQueuePriority,
    },
  });
  const returned = await prisma.patient.findUnique({ where: { id: apt.patientId }, select: { name: true } });
  await recordSecretaryNotice(
    doctorId,
    withPriority
      ? `أعاد ${returned?.name ?? "المريض"} من الفحص إلى أول الطابور`
      : `أعاد ${returned?.name ?? "المريض"} من الفحص إلى آخر الطابور`,
  );

  revalidatePath("/[locale]/doctor", "page");
  revalidatePath("/[locale]/secretary", "page");
  revalidatePath("/[locale]/waiting", "page");
  return { success: true };
}

export async function callOnHoldPatient(appointmentId: string, doctorId: string) {
  // Returning never grants priority by itself. The doctor's saved choice does.
  return patientReturnedFromTest(appointmentId, doctorId);
}

// ── Secretary: Delete/Edit appointments with audit ──────────────
export async function secretaryDeleteAppointment(appointmentId: string, doctorId: string, secretaryId: string) {
  const apt = await prisma.appointment.findFirst({ where: { id: appointmentId, doctorId } });
  if (!apt) return { success: false };

  const secretary = await prisma.user.findUnique({
    where: { id: secretaryId },
    select: { name: true },
  });

  await prisma.appointment.update({
    where: { id: appointmentId },
    data: {
      status: "deleted",
      deletedBy: secretaryId,
      deletedByRole: "secretary",
      deletedAt: new Date(),
      deleteNote: `حذف بواسطة السكرتير: ${secretary?.name ?? "سكرتير"}`,
    },
  });
  const removed = await prisma.patient.findUnique({ where: { id: apt.patientId }, select: { name: true } });
  await recordSecretaryNotice(
    doctorId,
    `حذف موعد ${removed?.name ?? "المريض"} الذي كان في ${noticeWhen(apt.date)}`
  );

  const { notifyWaitlistOnSlotFreed } = await import("@/app/actions/smartPatientSuite");
  await notifyWaitlistOnSlotFreed(doctorId, apt.date);

  revalidatePath("/[locale]/secretary", "page");
  revalidatePath("/[locale]/doctor", "page");
  return { success: true };
}

export async function secretaryEditAppointment(
  appointmentId: string,
  doctorId: string,
  secretaryId: string,
  data: { date?: string; time?: string; type?: string; notes?: string; reason?: string }
): Promise<{ success: boolean; error?: string }> {
  const apt = await prisma.appointment.findFirst({
    where: { id: appointmentId, doctorId },
    include: { patient: { select: { name: true } } },
  });
  if (!apt) return { success: false };

  let newDate = apt.date;
  if (data.date && data.time) {
    const available = await isAppointmentSlotAvailable(doctorId, data.date, data.time, {
      excludeAppointmentId: appointmentId,
    });
    if (!available) return { success: false, error: "slot_taken" };

    newDate = clinicDateTime(data.date, data.time);
  }

  const secretary = await prisma.user.findUnique({ where: { id: secretaryId }, select: { name: true } });

  await prisma.appointment.update({
    where: { id: appointmentId },
    data: {
      date: newDate,
      type: data.type ?? apt.type,
      notes: data.notes ?? apt.notes,
      reason: data.reason ?? apt.reason,
      editedBy: secretaryId,
      editNote: `عُدِّل بواسطة السكرتير: ${secretary?.name ?? "سكرتير"}`,
    },
  });

  const changes: string[] = [];
  if (newDate.getTime() !== apt.date.getTime()) {
    changes.push(`الوقت من ${noticeWhen(apt.date)} إلى ${noticeWhen(newDate)}`);
  }
  const nextType = data.type ?? apt.type;
  if (nextType !== apt.type) {
    changes.push(`النوع من ${NOTICE_TYPE[apt.type] ?? apt.type} إلى ${NOTICE_TYPE[nextType] ?? nextType}`);
  }
  const nextNotes = data.notes ?? apt.notes;
  if ((nextNotes ?? "") !== (apt.notes ?? "")) changes.push("الملاحظات");
  const nextReason = data.reason ?? apt.reason;
  if ((nextReason ?? "") !== (apt.reason ?? "")) changes.push("سبب الزيارة");
  if (changes.length > 0) {
    await recordSecretaryNotice(doctorId, `عدّل موعد ${apt.patient.name}: ${changes.join("، ")}`);
  }

  revalidatePath("/[locale]/secretary", "page");
  revalidatePath("/[locale]/doctor", "page");
  return { success: true };
}

// ─── Patient medical history (for doctor portal patient file) ───
export async function getPatientHistoryForDoctor(doctorId: string, patientId: string) {
  const patient = await prisma.patient.findFirst({
    where: { id: patientId, doctorId },
    select: {
      id: true, name: true, nameAr: true, phone: true, gender: true,
      nationalId: true, bloodType: true, medicalHistory: true, allergies: true,
      dateOfBirth: true, patientNumber: true,
    },
  });
  if (!patient) return null;

  const appointments = await prisma.appointment.findMany({
    where: { doctorId, patientId, status: "completed", deletedAt: null },
    orderBy: { completedAt: "desc" },
    select: {
      id: true, appointmentNumber: true, date: true, completedAt: true,
      type: true, reason: true, diagnosis: true, prescription: true, notes: true,
      queueNumber: true,
    },
  });

  return { patient, appointments };
}
