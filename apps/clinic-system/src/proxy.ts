import { NextRequest, NextResponse } from "next/server";
import createMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";

const handleI18n = createMiddleware(routing);

export default function proxy(request: NextRequest) {
  const host = request.headers.get("host") ?? "";
  const forwarded = request.headers.get("x-forwarded-proto");
  const bare = host.replace(/:\d+$/, "");
  const hostname = bare.startsWith("[") && bare.endsWith("]") ? bare.slice(1, -1) : bare;
  const local = hostname === "localhost" || hostname === "127.0.0.1" || hostname === "::1";
  if (!local && forwarded === "http") {
    const url = request.nextUrl.clone();
    url.protocol = "https:";
    url.host = host;
    return NextResponse.redirect(url, 308);
  }
  return handleI18n(request);
}

export const config = {
  matcher: [
    "/",
    "/(ar|en)/:path*",
    "/((?!api|_next|_vercel|.*\\..*).*)",
  ],
};
