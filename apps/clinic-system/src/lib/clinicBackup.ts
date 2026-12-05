import { prisma } from "@/lib/prisma";
import { readPatientFile } from "@/lib/patientFileStore";
import type { ZipEntry } from "@/lib/zipStore";

function json(value: unknown): Uint8Array {
  return Buffer.from(JSON.stringify(value, null, 2), "utf8");
}

function text(value: string): Uint8Array {
  return Buffer.from(value, "utf8");
}

function safeFileName(name: string): string {
  const cleaned = name.replace(/[\\/:*?"<>|\u0000-\u001f]/g, "-").trim();
  return (cleaned || "file").slice(0, 100);
}

export async function* clinicBackupEntries(doctorId: string): AsyncGenerator<ZipEntry> {
  const doctor = await prisma.doctor.findUnique({
    where: { id: doctorId },
    select: {
      name: true,
      nameAr: true,
      email: true,
      phone: true,
      licenseNumber: true,
      qualification: true,
      qualificationAr: true,
      experienceYears: true,
      consultationFee: true,
      workingDays: true,
      workingHoursStart: true,
      workingHoursEnd: true,
      appointmentDuration: true,
      bio: true,
      bioAr: true,
      services: true,
      announcement: true,
      clinicAddress: true,
      createdAt: true,
      specialty: { select: { name: true, nameAr: true } },
    },
  });
  if (!doctor) return;

  const [patients, appointments, notes, diagnoses, documents] = await Promise.all([
    prisma.patient.findMany({ where: { doctorId }, orderBy: { createdAt: "asc" } }),
    prisma.appointment.findMany({ where: { doctorId }, orderBy: { date: "asc" } }),
    prisma.clinicalNote.findMany({ where: { doctorId }, orderBy: { createdAt: "asc" } }),
    prisma.patientDiagnosis.findMany({ where: { doctorId }, orderBy: { createdAt: "asc" } }),
    prisma.patientDocument.findMany({ where: { doctorId }, orderBy: { createdAt: "asc" } }),
  ]);

  const createdAt = new Date().toISOString();
  const patientNumber = new Map(patients.map((patient) => [patient.id, patient.patientNumber]));

  yield {
    name: "اقرأني.txt",
    data: text(
      [
        "نسخة عيادة طبيبي",
        `تاريخ النسخة: ${createdAt}`,
        "",
        "هذا الملف نسخة من بيانات عيادتك المحفوظة على المنصة:",
        "- clinic.json بيانات العيادة",
        "- patients.json المرضى",
        "- appointments.json المواعيد",
        "- notes.json الملاحظات السريرية",
        "- diagnoses.json التشخيصات",
        "- documents.json وصف ملفات التحاليل والصور",
        "- files/ ملف كل مريض داخل مجلد برقمه",
        "",
        "احتفظ بهذه النسخة في مكان آمن. لا ترسلها لأحد.",
      ].join("\n")
    ),
  };

  yield {
    name: "clinic.json",
    data: json({
      exportedAt: createdAt,
      doctor: {
        ...doctor,
        createdAt: doctor.createdAt.toISOString(),
      },
    }),
  };
  yield { name: "patients.json", data: json(patients) };
  yield { name: "appointments.json", data: json(appointments) };
  yield { name: "notes.json", data: json(notes) };
  yield { name: "diagnoses.json", data: json(diagnoses) };
  yield { name: "documents.json", data: json(documents) };

  const used = new Map<string, number>();
  const missing: string[] = [];
  for (const document of documents) {
    const bytes = await readPatientFile(document.storageKey);
    const folder = patientNumber.get(document.patientId) ?? document.patientId;
    const key = `${folder}/${safeFileName(document.fileName)}`;
    const count = used.get(key) ?? 0;
    used.set(key, count + 1);
    const entryName = count === 0 ? `files/${key}` : `files/${folder}/${count + 1}-${safeFileName(document.fileName)}`;
    if (!bytes) {
      missing.push(`${document.title} — ${entryName}`);
      continue;
    }
    yield { name: entryName, data: bytes };
  }

  if (missing.length > 0) {
    yield { name: "ملفات-ناقصة.txt", data: text(missing.join("\n")) };
  }
}
