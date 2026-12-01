"use server";

import { getAppSession } from "@/lib/auth";
import { getPatientDoctorMedicalFiles, type DoctorMedicalFileDTO } from "@/lib/patientMedicalFiles";

export async function fetchLivePatientMedicalFiles(): Promise<DoctorMedicalFileDTO[]> {
  const session = await getAppSession();
  if (!session || session.role !== "patient") return [];
  return getPatientDoctorMedicalFiles(session.userId);
}
