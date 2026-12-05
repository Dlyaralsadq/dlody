import { getAppSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { clinicBackupHtml } from "@/lib/clinicBackup";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function htmlStream(doctorId: string): ReadableStream<Uint8Array> {
  const generator = clinicBackupHtml(doctorId);
  const encoder = new TextEncoder();
  return new ReadableStream({
    async pull(controller) {
      try {
        const next = await generator.next();
        if (next.done) controller.close();
        else controller.enqueue(encoder.encode(next.value));
      } catch (error) {
        controller.error(error);
      }
    },
  });
}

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
  const filename = `tabibee-clinic-${day}.html`;
  return new Response(htmlStream(doctor.id), {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
