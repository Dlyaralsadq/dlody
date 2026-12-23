import { NextRequest, NextResponse } from "next/server";
import { withSystemRls } from "@iraq-clinic/database";
import { readDeviceId, recordSiteVisit, VISITOR_COOKIE, visitorFromRequest } from "@/lib/siteTraffic";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  return withSystemRls(() => recordVisit(request));
}

async function recordVisit(request: NextRequest) {
  const deviceId = await readDeviceId(request);
  const { visitorId, created, bot } = await visitorFromRequest(deviceId);
  if (!bot) {
    try {
      await recordSiteVisit(visitorId);
    } catch (error) {
      console.error("site visit was not recorded", error);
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
