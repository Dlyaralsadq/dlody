import { getAppSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { clinicBackupEntries } from "@/lib/clinicBackup";
import { zipToStream } from "@/lib/zipStore";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getAppSession();
  if (!session || session.role !== "doctor") {
    return new Response("unauthorized", { status: 401 });
  }

  const doctor = await prisma.doctor.findUnique({
    where: { userId: session.userId },
    select: { id: true },
  });
  if (!doctor) return new Response("not_found", { status: 404 });

  const day = new Date().toISOString().slice(0, 10);
  return new Response(zipToStream(clinicBackupEntries(doctor.id)), {
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="tabibee-clinic-${day}.zip"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
