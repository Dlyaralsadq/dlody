"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { generateId } from "@/lib/utils";
import { clinicDateTime } from "@/lib/timeFormat";
import { assertClinicAccess } from "@/lib/clinicAccess";
import { isAppointmentSlotAvailable } from "@/app/actions/appointmentAvailability";
import { recordSecretaryNotice } from "@/lib/secretaryNotices";
import { SURGERY_FOLLOW_UP_PREFIX } from "@/lib/surgery";

function revalidateClinic() {
  revalidatePath("/[locale]/doctor", "page");
  revalidatePath("/[locale]/doctor/patients", "page");
  revalidatePath("/[locale]/doctor/appointments", "page");
  revalidatePath("/[locale]/secretary", "page");
  revalidatePath("/[locale]/clinic/calendar", "page");
  revalidatePath("/[locale]/waiting", "page");
}

export async function listPatientSurgeries(doctorId: string, patientId: string) {
  if (!(await assertClinicAccess(doctorId))) return [];
  const patient = await prisma.patient.findFirst({
    where: { id: patientId, doctorId },
    select: { id: true },
  });
  if (!patient) return [];

  const rows = await prisma.appointment.findMany({
    where: {
      doctorId,
      patientId,
      deletedAt: null,
      OR: [
        { type: "surgery" },
        { reason: { startsWith: SURGERY_FOLLOW_UP_PREFIX } },
      ],
    },
    orderBy: { date: "asc" },
    select: {
      id: true,
      date: true,
      duration: true,
      type: true,
      status: true,
      reason: true,
      notes: true,
      diagnosis: true,
      completedAt: true,
    },
  });
  return rows;
}

export async function bookSurgery(
  doctorId: string,
  patientId: string,
  data: { name: string; date: string; time: string; duration?: number; prep?: string }
) {
  if (!(await assertClinicAccess(doctorId))) return { success: false as const, error: "unauthorized" };
  const patient = await prisma.patient.findFirst({
    where: { id: patientId, doctorId },
    select: { id: true, name: true },
  });
  if (!patient) return { success: false as const, error: "not_found" };

  const name = data.name.trim();
  if (name.length < 2 || name.length > 120) return { success: false as const, error: "invalid" };
  if (!data.date || !data.time) return { success: false as const, error: "invalid" };

  const duration = Math.min(360, Math.max(15, data.duration ?? 60));
  const available = await isAppointmentSlotAvailable(doctorId, data.date, data.time, { durationMinutes: duration });
  if (!available) return { success: false as const, error: "slot_taken" };

  const prep = data.prep?.trim().slice(0, 500) || null;
  await prisma.appointment.create({
    data: {
      appointmentNumber: generateId("APT"),
      patientId,
      doctorId,
      date: clinicDateTime(data.date, data.time),
      duration,
      type: "surgery",
      status: "scheduled",
      arrivalStatus: "pending",
      reason: name,
      notes: prep,
    },
  });
  await recordSecretaryNotice(doctorId, `حجز عملية ${name} للمريض ${patient.name}`);
  revalidateClinic();
  return { success: true as const };
}

export async function completeSurgery(doctorId: string, appointmentId: string, outcome?: string) {
  if (!(await assertClinicAccess(doctorId))) return { success: false as const, error: "unauthorized" };
  const apt = await prisma.appointment.findFirst({
    where: { id: appointmentId, doctorId, type: "surgery", deletedAt: null },
    select: { id: true, reason: true, patientId: true, status: true, patient: { select: { name: true } } },
  });
  if (!apt) return { success: false as const, error: "not_found" };
  if (apt.status === "completed") return { success: true as const };

  const note = outcome?.trim().slice(0, 500);
  const name = apt.reason?.trim() || "عملية";
  await prisma.appointment.update({
    where: { id: apt.id },
    data: {
      status: "completed",
      arrivalStatus: "done",
      completedAt: new Date(),
      diagnosis: note || `تمت عملية ${name}`,
    },
  });
  await recordSecretaryNotice(doctorId, `سجّل إتمام عملية ${name} للمريض ${apt.patient.name}`);
  revalidateClinic();
  return { success: true as const };
}

export async function bookSurgeryFollowUp(
  doctorId: string,
  surgeryId: string,
  data: { date: string; time: string }
) {
  if (!(await assertClinicAccess(doctorId))) return { success: false as const, error: "unauthorized" };
  const surgery = await prisma.appointment.findFirst({
    where: { id: surgeryId, doctorId, type: "surgery", deletedAt: null },
    select: { id: true, reason: true, patientId: true, patient: { select: { name: true } } },
  });
  if (!surgery) return { success: false as const, error: "not_found" };
  if (!data.date || !data.time) return { success: false as const, error: "invalid" };

  const available = await isAppointmentSlotAvailable(doctorId, data.date, data.time);
  if (!available) return { success: false as const, error: "slot_taken" };

  const name = surgery.reason?.trim() || "عملية";
  const doctor = await prisma.doctor.findUnique({
    where: { id: doctorId },
    select: { appointmentDuration: true },
  });
  await prisma.appointment.create({
    data: {
      appointmentNumber: generateId("APT"),
      patientId: surgery.patientId,
      doctorId,
      date: clinicDateTime(data.date, data.time),
      duration: doctor?.appointmentDuration && doctor.appointmentDuration > 0 ? doctor.appointmentDuration : 30,
      type: "followUp",
      status: "scheduled",
      arrivalStatus: "pending",
      reason: `${SURGERY_FOLLOW_UP_PREFIX} (${name})`,
      notes: `surgery:${surgery.id}`,
    },
  });
  await recordSecretaryNotice(doctorId, `حجز متابعة بعد عملية ${name} للمريض ${surgery.patient.name}`);
  revalidateClinic();
  return { success: true as const };
}
