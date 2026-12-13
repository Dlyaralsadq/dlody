import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAppSession } from "@/lib/auth";
import { assertClinicAccess } from "@/lib/clinicAccess";
import { readPatientFile } from "@/lib/patientFileStore";
import { canPatientUserAccessPatientRecord } from "@/lib/patientMedicalFiles";
import { patientFileLinkIsValid } from "@/lib/patientFileLink";

export const runtime = "nodejs";

export async function GET(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const session = await getAppSession();
  if (!session) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const download = request.nextUrl.searchParams.get("download") === "1";
  const linkOk = patientFileLinkIsValid(
    id,
    session.userId,
    request.nextUrl.searchParams.get("exp"),
    request.nextUrl.searchParams.get("sig"),
    download
  );
  if (!linkOk) return NextResponse.json({ error: "expired" }, { status: 401 });

  const doc = await prisma.patientDocument.findUnique({ where: { id } });
  if (!doc) return NextResponse.json({ error: "not_found" }, { status: 404 });

  const hasClinicAccess = await assertClinicAccess(doc.doctorId);
  let hasPatientAccess = false;
  if (!hasClinicAccess && session.role === "patient") {
    hasPatientAccess = await canPatientUserAccessPatientRecord(session.userId, doc.patientId);
  }

  if (!hasClinicAccess && !hasPatientAccess) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const bytes = await readPatientFile(doc.storageKey);
  if (!bytes) return NextResponse.json({ error: "missing" }, { status: 404 });

  const asciiFallback = doc.fileName.replace(/[^\w.\-]+/g, "_") || "document";
  const encodedName = encodeURIComponent(doc.fileName);
  const disposition = `${download ? "attachment" : "inline"}; filename="${asciiFallback}"; filename*=UTF-8''${encodedName}`;

  return new NextResponse(new Uint8Array(bytes), {
    headers: {
      "Content-Type": doc.mimeType,
      "Content-Disposition": disposition,
      "Cache-Control": "private, no-store",
    },
  });
}
