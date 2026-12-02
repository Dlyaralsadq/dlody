import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { isCredentialKind, readDoctorCredential } from "@/lib/doctorCredentials";

export const runtime = "nodejs";

export async function GET(_request: Request, context: { params: Promise<{ doctorId: string; kind: string }> }) {
  const session = await getSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  const { doctorId, kind } = await context.params;
  if (!/^[a-z0-9]{8,40}$/i.test(doctorId) || !isCredentialKind(kind)) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  const file = await readDoctorCredential(doctorId, kind);
  if (!file) return NextResponse.json({ error: "not_found" }, { status: 404 });

  return new NextResponse(new Uint8Array(file.bytes), {
    headers: {
      "Content-Type": file.mimeType,
      "Content-Disposition": "inline",
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      "X-Robots-Tag": "noindex, nofollow",
      "Referrer-Policy": "no-referrer",
    },
  });
}
