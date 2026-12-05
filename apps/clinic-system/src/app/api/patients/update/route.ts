import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAppSession } from "@/lib/auth";
import { syncPatientChartToPatientAccount } from "@/lib/patientMedicalFiles";
import { recordSecretaryNotice } from "@/lib/secretaryNotices";

export async function PATCH(request: NextRequest) {
  const session = await getAppSession();
  if (!session || !["doctor", "secretary", "admin"].includes(session.role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { patientId, doctorId, phone, dateOfBirth, gender, bloodType, name, nameAr, address, medicalHistory, allergies } = await request.json();
  if (!patientId) return NextResponse.json({ error: "Missing patientId" }, { status: 400 });

  // Verify the patient belongs to the doctor
  const patient = await prisma.patient.findFirst({
    where: { id: patientId, doctorId },
  });
  if (!patient && session.role !== "admin") {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const update: Record<string, unknown> = {};
  if (phone)       update.phone       = phone;
  if (dateOfBirth) update.dateOfBirth = new Date(dateOfBirth);
  if (gender)      update.gender      = gender;
  if (bloodType)   update.bloodType   = bloodType;
  if (name)        update.name        = name;
  if (nameAr)      update.nameAr      = nameAr;
  if (address)     update.address     = address;
  if (medicalHistory) update.medicalHistory = medicalHistory;
  if (allergies)   update.allergies   = allergies;

  await prisma.patient.update({ where: { id: patientId }, data: update });
  await syncPatientChartToPatientAccount(patientId);

  if (patient && session.role === "secretary" && doctorId) {
    const parts: string[] = [];
    if (phone && phone !== patient.phone) parts.push(`الهاتف من ${patient.phone} إلى ${phone}`);
    if (gender && gender !== patient.gender) {
      const label = (value: string) => (value === "male" ? "ذكر" : value === "female" ? "أنثى" : value);
      parts.push(`الجنس من ${label(patient.gender)} إلى ${label(gender)}`);
    }
    if (bloodType && bloodType !== (patient.bloodType ?? "")) parts.push(`فصيلة الدم إلى ${bloodType}`);
    if (name && name !== patient.name) parts.push(`الاسم من ${patient.name} إلى ${name}`);
    if (nameAr && nameAr !== (patient.nameAr ?? "")) parts.push(`الاسم العربي إلى ${nameAr}`);
    if (address && address !== (patient.address ?? "")) parts.push("العنوان");
    if (dateOfBirth) {
      const next = new Date(dateOfBirth);
      const prev = patient.dateOfBirth ? patient.dateOfBirth.toISOString().slice(0, 10) : "";
      if (next.toISOString().slice(0, 10) !== prev) parts.push(`تاريخ الميلاد إلى ${next.toLocaleDateString("ar-IQ")}`);
    }
    if (medicalHistory && medicalHistory !== (patient.medicalHistory ?? "")) parts.push("التاريخ المرضي");
    if (allergies && allergies !== (patient.allergies ?? "")) parts.push("الحساسية");
    if (parts.length > 0) {
      await recordSecretaryNotice(doctorId, `عدّل بيانات ${patient.name}: ${parts.join("، ")}`);
    }
  }

  return NextResponse.json({ success: true });
}
