"use server";

import { getAppSession } from "@/lib/auth";
import { assertClinicAccess } from "@/lib/clinicAccess";
import { canPatientUserAccessPatientRecord } from "@/lib/patientMedicalFiles";
import { patientFileLinksFor, type PatientFileLink } from "@/lib/patientFileLink";
import { prisma } from "@/lib/prisma";

const MAX_IDS = 40;

function cleanIds(ids: string[]): string[] {
  return [...new Set(ids.filter((id) => /^[A-Za-z0-9_-]{8,40}$/.test(id)))].slice(0, MAX_IDS);
}

/** Fresh view and download addresses for files this account is allowed to open. */
export async function issuePatientFileLinks(ids: string[]): Promise<Record<string, PatientFileLink>> {
  const session = await getAppSession();
  const unique = cleanIds(ids);
  if (!session || unique.length === 0) return {};

  const docs = await prisma.patientDocument.findMany({
    where: { id: { in: unique } },
    select: { id: true, doctorId: true, patientId: true },
  });

  const links: Record<string, PatientFileLink> = {};
  for (const doc of docs) {
    const clinic = await assertClinicAccess(doc.doctorId);
    const patientOwns =
      !clinic &&
      session.role === "patient" &&
      (await canPatientUserAccessPatientRecord(session.userId, doc.patientId));
    if (!clinic && !patientOwns) continue;
    const link = patientFileLinksFor(doc.id, session.userId);
    if (link) links[doc.id] = link;
  }
  return links;
}
