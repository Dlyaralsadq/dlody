"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { assertClinicAccess } from "@/lib/clinicAccess";
import { savePatientFile } from "@/lib/patientFileStore";
import { syncPatientChartToPatientAccount } from "@/lib/patientMedicalFiles";
import { recordSecretaryNotice } from "@/lib/secretaryNotices";

const VALID_CATEGORIES = new Set(["image", "lab", "pdf"]);

async function ownsPatient(doctorId: string, patientId: string) {
  return prisma.patient.findFirst({
    where: { id: patientId, doctorId },
    select: { id: true },
  });
}

export async function getPatientChart(doctorId: string, patientId: string) {
  if (!(await assertClinicAccess(doctorId))) return null;
  if (!(await ownsPatient(doctorId, patientId))) return null;

  const [notes, diagnoses, documents] = await Promise.all([
    prisma.clinicalNote.findMany({
      where: { doctorId, patientId },
      orderBy: { createdAt: "desc" },
      take: 40,
    }),
    prisma.patientDiagnosis.findMany({
      where: { doctorId, patientId },
      orderBy: { createdAt: "desc" },
    }),
    prisma.patientDocument.findMany({
      where: { doctorId, patientId },
      orderBy: { createdAt: "desc" },
      take: 60,
    }),
  ]);

  return { notes, diagnoses, documents };
}

export async function addClinicalNote(doctorId: string, patientId: string, body: string) {
  if (!(await assertClinicAccess(doctorId))) return { success: false as const, error: "unauthorized" };
  if (!(await ownsPatient(doctorId, patientId))) return { success: false as const, error: "not_found" };
  const text = body.trim();
  if (text.length < 2 || text.length > 4000) return { success: false as const, error: "invalid" };

  await prisma.clinicalNote.create({ data: { doctorId, patientId, body: text } });
  await syncPatientChartToPatientAccount(patientId);
  revalidatePath("/[locale]/doctor/patients", "page");
  return { success: true as const };
}

export async function addPatientDiagnosis(doctorId: string, patientId: string, title: string) {
  if (!(await assertClinicAccess(doctorId))) return { success: false as const, error: "unauthorized" };
  if (!(await ownsPatient(doctorId, patientId))) return { success: false as const, error: "not_found" };
  const text = title.trim();
  if (text.length < 2 || text.length > 200) return { success: false as const, error: "invalid" };

  await prisma.patientDiagnosis.create({ data: { doctorId, patientId, title: text, status: "active" } });
  await syncPatientChartToPatientAccount(patientId);
  revalidatePath("/[locale]/doctor/patients", "page");
  return { success: true as const };
}

export async function setDiagnosisStatus(doctorId: string, diagnosisId: string, status: "active" | "resolved") {
  if (!(await assertClinicAccess(doctorId))) return { success: false as const, error: "unauthorized" };
  const row = await prisma.patientDiagnosis.findFirst({ where: { id: diagnosisId, doctorId } });
  if (!row) return { success: false as const, error: "not_found" };
  await prisma.patientDiagnosis.update({ where: { id: diagnosisId }, data: { status } });
  await syncPatientChartToPatientAccount(row.patientId);
  return { success: true as const };
}

export async function uploadPatientDocument(
  formData: FormData
): Promise<{ success: true; id: string } | { success: false; error: string }> {
  try {
    const doctorId = String(formData.get("doctorId") ?? "").trim();
    const patientId = String(formData.get("patientId") ?? "").trim();
    const rawCategory = String(formData.get("category") ?? "lab").trim();
    const title = String(formData.get("title") ?? "").trim();
    const note = String(formData.get("note") ?? "").trim();
    const file = formData.get("file");

    if (!doctorId || !patientId || !(file instanceof File)) {
      return { success: false, error: "no_file" };
    }
    if (!(await assertClinicAccess(doctorId))) {
      return { success: false, error: "unauthorized" };
    }
    if (!(await ownsPatient(doctorId, patientId))) {
      return { success: false, error: "not_found" };
    }

    const saved = await savePatientFile(file);
    if ("error" in saved) {
      return { success: false, error: saved.error };
    }

    const autoCategory =
      saved.mimeType === "application/pdf"
        ? "pdf"
        : VALID_CATEGORIES.has(rawCategory)
          ? rawCategory
          : "image";

    const doc = await prisma.patientDocument.create({
      data: {
        doctorId,
        patientId,
        category: autoCategory,
        title: title || saved.fileName,
        note: note || null,
        fileName: saved.fileName,
        mimeType: saved.mimeType,
        sizeBytes: saved.sizeBytes,
        storageKey: saved.storageKey,
      },
    });

    await syncPatientChartToPatientAccount(patientId);
    const owner = await prisma.patient.findUnique({ where: { id: patientId }, select: { name: true } });
    await recordSecretaryNotice(
      doctorId,
      `رفع ${title || saved.fileName} إلى ملف ${owner?.name ?? "المريض"}`
    );
    revalidatePath("/[locale]/doctor/patients", "page");
    revalidatePath("/[locale]/doctor", "page");
    revalidatePath("/[locale]/secretary", "page");
    return { success: true, id: doc.id };
  } catch (err) {
    console.error("[uploadPatientDocument]", err);
    return { success: false, error: "upload_failed" };
  }
}

export async function deletePatientDocument(
  doctorId: string,
  documentId: string
): Promise<{ success: boolean }> {
  if (!(await assertClinicAccess(doctorId))) return { success: false };
  const doc = await prisma.patientDocument.findFirst({
    where: { id: documentId, doctorId },
    select: { id: true, storageKey: true, patientId: true },
  });
  if (!doc) return { success: false };

  await prisma.patientDocument.delete({ where: { id: doc.id } });
  await prisma.storedObject
    .delete({ where: { key: `patient-files/${doc.storageKey}` } })
    .catch(() => undefined);
  await syncPatientChartToPatientAccount(doc.patientId);

  revalidatePath("/[locale]/doctor/patients", "page");
  return { success: true };
}
