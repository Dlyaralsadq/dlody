import type { NextRequest } from "next/server";
import { getMobileSession, unauthorized, ok } from "@/lib/mobileAuth";
import { getPatientDoctorMedicalFiles } from "@/lib/patientMedicalFiles";

export async function GET(req: NextRequest) {
  const session = getMobileSession(req);
  if (!session || session.role !== "patient") return unauthorized();

  const files = await getPatientDoctorMedicalFiles(session.userId);
  return ok({ files });
}
