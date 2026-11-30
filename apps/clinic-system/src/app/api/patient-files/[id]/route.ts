import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { assertClinicAccess } from "@/lib/clinicAccess";
import { readPatientFile } from "@/lib/patientFileStore";

export const runtime = "nodejs";

export async function GET(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const doc = await prisma.patientDocument.findUnique({ where: { id } });
  if (!doc) return NextResponse.json({ error: "not_found" }, { status: 404 });
  if (!(await assertClinicAccess(doc.doctorId))) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const bytes = await readPatientFile(doc.storageKey);
  if (!bytes) return NextResponse.json({ error: "missing" }, { status: 404 });

  const download = request.nextUrl.searchParams.get("download") === "1";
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
