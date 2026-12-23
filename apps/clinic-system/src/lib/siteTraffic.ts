import { cookies, headers } from "next/headers";
import { prisma } from "@/lib/prisma";

export const VISITOR_COOKIE = "tabibee_vid";
const VISITOR_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const BOT = /bot|crawl|spider|slurp|facebookexternalhit|preview|wget|curl|python-requests|httpclient/i;

export type TrafficBucket = {
  today: number;
  yesterday: number;
  lastMonth: number;
  total: number;
};

export type TrafficDay = {
  day: string;
  visits: number;
  installs: number;
};

export type SiteTrafficStats = {
  visits: TrafficBucket;
  installs: TrafficBucket;
  otherDays: TrafficDay[];
};

function pad(n: number) {
  return String(n).padStart(2, "0");
}

/** Calendar day in Iraq, as YYYY-MM-DD. */
export function baghdadDay(date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Baghdad",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

export function shiftDay(day: string, delta: number): string {
  const [year, month, date] = day.split("-").map(Number);
  const next = new Date(Date.UTC(year, month - 1, date + delta));
  return `${next.getUTCFullYear()}-${pad(next.getUTCMonth() + 1)}-${pad(next.getUTCDate())}`;
}

export function lastMonthRange(today = baghdadDay()): { start: string; end: string } {
  const [year, month] = today.split("-").map(Number);
  const start = month === 1 ? `${year - 1}-12-01` : `${year}-${pad(month - 1)}-01`;
  const end = shiftDay(`${year}-${pad(month)}-01`, -1);
  return { start, end };
}

export function isBot(userAgent: string | null): boolean {
  return !userAgent || BOT.test(userAgent);
}

export function readVisitorId(value: string | undefined): string | null {
  return value && VISITOR_ID.test(value) ? value : null;
}

export function newVisitorId(): string {
  return crypto.randomUUID();
}

export async function recordSiteVisit(visitorId: string): Promise<void> {
  const day = baghdadDay();
  // Plain INSERT: Prisma create uses RETURNING, and production cannot read the new row
  // unless the request is already running as admin.
  await prisma.$executeRaw`
    INSERT INTO "SiteVisit" ("id", "visitorId", "day")
    VALUES (${crypto.randomUUID()}, ${visitorId}, ${day})
    ON CONFLICT ("visitorId", "day") DO NOTHING
  `;
}

export async function recordAppInstall(visitorId: string, source: "pwa" | "native"): Promise<void> {
  const day = baghdadDay();
  await prisma.$executeRaw`
    INSERT INTO "AppInstall" ("id", "visitorId", "source", "day")
    VALUES (${crypto.randomUUID()}, ${visitorId}, ${source}, ${day})
    ON CONFLICT ("visitorId") DO NOTHING
  `;
}

type TrafficSnapshot = {
  visitTotal?: number;
  visitLastMonth?: number;
  installTotal?: number;
  installLastMonth?: number;
  visitsByDay?: Record<string, number>;
  installsByDay?: Record<string, number>;
};

export async function getSiteTrafficStats(): Promise<SiteTrafficStats> {
  const today = baghdadDay();
  const yesterday = shiftDay(today, -1);
  const month = lastMonthRange(today);
  const empty: TrafficBucket = { today: 0, yesterday: 0, lastMonth: 0, total: 0 };

  try {
    const rows = await prisma.$queryRaw<Array<{ stats: TrafficSnapshot }>>`
      SELECT app_site_traffic_stats(${month.start}, ${month.end}) AS stats
    `;
    const stats = rows[0]?.stats ?? {};
    const visitsByDay = stats.visitsByDay ?? {};
    const installsByDay = stats.installsByDay ?? {};
    const otherDays: TrafficDay[] = [];
    for (let i = 2; i <= 30; i++) {
      const day = shiftDay(today, -i);
      otherDays.push({
        day,
        visits: Number(visitsByDay[day] ?? 0),
        installs: Number(installsByDay[day] ?? 0),
      });
    }

    return {
      visits: {
        today: Number(visitsByDay[today] ?? 0),
        yesterday: Number(visitsByDay[yesterday] ?? 0),
        lastMonth: Number(stats.visitLastMonth ?? 0),
        total: Number(stats.visitTotal ?? 0),
      },
      installs: {
        today: Number(installsByDay[today] ?? 0),
        yesterday: Number(installsByDay[yesterday] ?? 0),
        lastMonth: Number(stats.installLastMonth ?? 0),
        total: Number(stats.installTotal ?? 0),
      },
      otherDays,
    };
  } catch {
    return { visits: empty, installs: empty, otherDays: [] };
  }
}

export async function readDeviceId(request: Request): Promise<string | null> {
  try {
    const body = (await request.json()) as { deviceId?: unknown };
    return typeof body.deviceId === "string" ? readVisitorId(body.deviceId) : null;
  } catch {
    return null;
  }
}

/** Device id from the browser, then the cookie, then a new id for this device. */
export async function visitorFromRequest(deviceIdFromClient?: string | null): Promise<{ visitorId: string; created: boolean; bot: boolean }> {
  const headerList = await headers();
  const bot = isBot(headerList.get("user-agent"));
  const jar = await cookies();
  const fromCookie = readVisitorId(jar.get(VISITOR_COOKIE)?.value);
  const visitorId = readVisitorId(deviceIdFromClient ?? undefined) ?? fromCookie ?? newVisitorId();
  return { visitorId, created: fromCookie !== visitorId, bot };
}
