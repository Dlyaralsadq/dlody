"use server";

import { isSystemRls, withSystemRls } from "@iraq-clinic/database";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { getAppSession } from "@/lib/auth";
import { calcAge } from "@/lib/requirePatient";
import { isAppointmentSlotAvailable } from "@/app/actions/appointmentAvailability";
import { parseTimeString } from "@/lib/timeFormat";

function generatePatientNumber(): string {
  return `ONL-${Date.now().toString().slice(-6)}`;
}

function generateAppointmentNumber(): string {
  return `APT-ONL-${Date.now().toString().slice(-7)}`;
}

export async function createOnlineBooking(data: {
  doctorId: string;
  patientName: string;
  patientNameAr: string;
  phone: string;
  date: string;
  time: string;
  reason: string;
  locale: string;
  bookingForSelf?: boolean;
  patientAge?: number | null;
  patientGender?: string | null;
  patientBloodType?: string | null;
  nationalId?: string | null;
}): Promise<{ success: boolean; error?: string; appointmentNumber?: string }> {
  if (!isSystemRls()) return withSystemRls(() => createOnlineBooking(data));
  const session = await getAppSession();
  if (!session || session.role !== "patient") {
    return { success: false, error: "login_required" };
  }

  const slot = parseTimeString(data.time || "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data.date || "") || !slot || slot.hour > 23 || slot.minute > 59) {
    return { success: false, error: "invalid_slot" };
  }
  if ((data.patientName || "").length > 80 || (data.patientNameAr || "").length > 80 || (data.reason || "").length > 1000) {
    return { success: false, error: "invalid_data" };
  }
  if ((data.nationalId || "").trim().length > 20 || (data.doctorId || "").length > 40) {
    return { success: false, error: "invalid_data" };
  }

  const bookingForSelf = data.bookingForSelf !== false;
  const accountUser = await prisma.user.findUnique({ where: { id: session.userId } });

  let phone: string;
  let patientName: string;
  let patientNameAr: string;
  let patientAge: number | null;
  let patientGender: string | null;
  let patientBloodType: string | null;
  let bookedForName: string;
  let nationalId: string | null = null;
  let emergencyContact: string | null = null;
  let emergencyPhone: string | null = null;

  if (bookingForSelf && accountUser) {
    phone = (accountUser.phone || data.phone || "").replace(/\D/g, "");
    patientName = accountUser.name;
    patientNameAr = accountUser.name;
    patientAge = calcAge(accountUser.dateOfBirth);
    patientGender = accountUser.gender ?? null;
    patientBloodType = accountUser.bloodType ?? null;
    bookedForName = accountUser.name;
    // Prefer ID provided in form; fall back to stored account value
    nationalId = data.nationalId?.trim() || accountUser.nationalId?.trim() || null;
    emergencyContact = accountUser.emergencyContact ?? null;
    emergencyPhone = accountUser.emergencyPhone ?? null;
  } else {
    phone = data.phone.replace(/\D/g, "");
    patientName = data.patientName || data.patientNameAr;
    patientNameAr = data.patientNameAr || data.patientName;
    patientAge = data.patientAge ?? null;
    patientGender = data.patientGender ?? null;
    patientBloodType = data.patientBloodType ?? null;
    nationalId = data.nationalId?.trim() || null;
    bookedForName = patientName;
  }

  // National ID is required for all bookings
  if (!nationalId) {
    return { success: false, error: "national_id_required" };
  }

  const doctor = await prisma.doctor.findFirst({
    where: { id: data.doctorId, isActive: true },
  });
  if (!doctor) return { success: false, error: "doctor_unavailable" };

  const { clinicDateTime } = await import("@/lib/timeFormat");
  const appointmentDate = clinicDateTime(data.date, data.time);

  if (isNaN(appointmentDate.getTime()) || appointmentDate < new Date()) {
    return { success: false, error: "invalid_date" };
  }

  const available = await isAppointmentSlotAvailable(data.doctorId, data.date, data.time);
  if (!available) return { success: false, error: "slot_taken" };

  let patient = await prisma.patient.findFirst({
    where: {
      doctorId: data.doctorId,
      OR: [
        ...(bookingForSelf && accountUser ? [{ linkedUserId: accountUser.id }] : []),
        ...(phone ? [{ phone }] : []),
      ],
    },
  });

  if (!patient) {
    patient = await prisma.patient.create({
      data: {
        patientNumber: generatePatientNumber(),
        name: patientName,
        nameAr: patientNameAr,
        gender: patientGender ?? "unknown",
        phone,
        email: bookingForSelf ? (accountUser?.email ?? null) : null,
        linkedUserId: bookingForSelf ? (accountUser?.id ?? null) : null,
        bloodType: patientBloodType,
        nationalId,
        emergencyContact,
        emergencyPhone,
        dateOfBirth: patientAge != null
          ? new Date(new Date().getFullYear() - patientAge, 0, 1)
          : null,
        doctorId: data.doctorId,
      },
    });
  } else {
    await prisma.patient.update({
      where: { id: patient.id },
      data: {
        ...(bookingForSelf && accountUser && !patient.linkedUserId
          ? { linkedUserId: accountUser.id, email: patient.email ?? accountUser.email }
          : {}),
        gender: patientGender ?? patient.gender,
        bloodType: patientBloodType ?? patient.bloodType,
        nationalId: nationalId ?? patient.nationalId,
        emergencyContact: emergencyContact ?? patient.emergencyContact,
        emergencyPhone: emergencyPhone ?? patient.emergencyPhone,
      },
    });
  }

  const notesParts: string[] = [];
  if (patientAge != null) notesParts.push(`العمر: ${patientAge}`);
  if (patientGender) notesParts.push(`الجنس: ${patientGender}`);
  if (patientBloodType) notesParts.push(`فصيلة الدم: ${patientBloodType}`);
  if (nationalId) notesParts.push(`رقم الهوية: ${nationalId}`);
  if (emergencyContact) notesParts.push(`جهة اتصال الطوارئ: ${emergencyContact}`);
  if (emergencyPhone) notesParts.push(`هاتف الطوارئ: ${emergencyPhone}`);
  if (!bookingForSelf) notesParts.push(`حجز لشخص آخر: ${bookedForName}`);

  const { checkFreeFollowUpEligibility } = await import("@/app/actions/smartDoctorSuite");
  const followUpCheck = await checkFreeFollowUpEligibility(data.doctorId, {
    patientId: patient.id,
    nationalId,
    phone,
    targetDateStr: data.date,
  });
  const isFreeFollowUp = followUpCheck.eligible;
  if (isFreeFollowUp) notesParts.push("مراجعة مجانية ضمن المهلة");

  const { examReviewForNewVisit } = await import("@/app/actions/clinic");
  const examReview = await examReviewForNewVisit(data.doctorId, patient.id, appointmentDate);
  const aptNum = generateAppointmentNumber();
  await prisma.appointment.create({
    data: {
      appointmentNumber: aptNum,
      patientId: patient.id,
      doctorId: data.doctorId,
      date: appointmentDate,
      duration: doctor.appointmentDuration && doctor.appointmentDuration > 0 ? doctor.appointmentDuration : 30,
      type: isFreeFollowUp ? "followUp" : "consultation",
      status: "scheduled",
      arrivalStatus: "pending",
      isPaid: isFreeFollowUp,
      feeAmount: isFreeFollowUp ? 0 : null,
      reason: examReview
        ? (data.reason?.trim() ? `${data.reason.trim()} · ${examReview.reasonNote}` : examReview.reasonNote)
        : data.reason,
      holdReason: examReview?.holdReason ?? null,
      notes: notesParts.length ? notesParts.join(" · ") : null,
      source: "online",
      patientPhone: phone,
      patientAge,
      patientGender,
      patientBloodType,
      patientNationalId: nationalId,
      bookedForName,
      bookingForSelf,
    },
  });

  // Mark any active waitlist or pending referral for this patient+doctor as booked
  await Promise.all([
    prisma.appointmentWaitlist
      .updateMany({
        where: { doctorId: data.doctorId, patientUserId: session.userId, status: { in: ["waiting", "notified"] } },
        data: { status: "booked" },
      })
      .catch(() => undefined),
    prisma.doctorReferral
      .updateMany({
        where: { toDoctorId: data.doctorId, linkedPatientUserId: session.userId, status: "pending" },
        data: { status: "booked" },
      })
      .catch(() => undefined),
  ]);

  revalidatePath(`/[locale]/patient/account`, "page");
  revalidatePath(`/[locale]/secretary`);
  revalidatePath(`/[locale]/doctor`);

  return { success: true, appointmentNumber: aptNum };
}
