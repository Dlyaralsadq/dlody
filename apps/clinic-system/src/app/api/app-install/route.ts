import { NextRequest, NextResponse } from "next/server";
import { withSystemRls } from "@iraq-clinic/database";
import { recordAppInstall, VISITOR_COOKIE, visitorFromRequest } from "@/lib/siteTraffic";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  return withSystemRls(() => recordInstall(request));
}

async function recordInstall(request: NextRequest) {
  let source: "pwa" | "native" = /TabibeeApp/i.test(request.headers.get("user-agent") ?? "") ? "native" : "pwa";
  let deviceId: string | null = null;
  try {
    const body = (await request.json()) as { source?: string; deviceId?: string };
    if (body.source === "native") source = "native";
    else if (body.source === "pwa") source = "pwa";
    if (typeof body.deviceId === "string") deviceId = body.deviceId;
  } catch {
    // Keep the source from the user agent.
  }

  const { visitorId, created, bot } = await visitorFromRequest(deviceId);
  if (!bot) {
    try {
      await recordAppInstall(visitorId, source);
    } catch (error) {
      console.error("app install was not recorded", error);
    }
  }

  const response = NextResponse.json({ ok: true, deviceId: visitorId });
  if (created) {
    response.cookies.set(VISITOR_COOKIE, visitorId, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 400,
      secure: process.env.NODE_ENV === "production",
    });
  }
  return response;
}
