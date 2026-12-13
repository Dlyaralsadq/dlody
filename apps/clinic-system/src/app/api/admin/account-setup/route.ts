import { NextResponse } from "next/server";

/** Retired one-time setup tool. It could reset the admin account if the session secret leaked. */
export function POST() {
  return NextResponse.json({ error: "not_found" }, { status: 404 });
}

export function GET() {
  return NextResponse.json({ error: "not_found" }, { status: 404 });
}
