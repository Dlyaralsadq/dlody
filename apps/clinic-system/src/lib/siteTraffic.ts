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
  today: string;
  visitsByDay: Record<string, number>;
  installsByDay: Record<string, number>;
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
  await prisma.$executeRaw`SELECT app_record_site_visit(${crypto.randomUUID()}, ${visitorId}, ${day})`;
}

export async function recordAppInstall(visitorId: string, source: "pwa" | "native"): Promise<void> {
  const day = baghdadDay();
  await prisma.$executeRaw`SELECT app_record_app_install(${crypto.randomUUID()}, ${visitorId}, ${source}, ${day})`;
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
    const visitsByDay: Record<string, number> = {};
    const installsByDay: Record<string, number> = {};
    for (const [k, v] of Object.entries(stats.visitsByDay ?? {})) visitsByDay[k] = Number(v);
    for (const [k, v] of Object.entries(stats.installsByDay ?? {})) installsByDay[k] = Number(v);
    const otherDays: TrafficDay[] = [];
    for (let i = 2; i <= 30; i++) {
      const day = shiftDay(today, -i);
      otherDays.push({
        day,
        visits: visitsByDay[day] ?? 0,
        installs: installsByDay[day] ?? 0,
      });
    }

    return {
      today,
      visitsByDay,
      installsByDay,
      visits: {
        today: visitsByDay[today] ?? 0,
        yesterday: visitsByDay[yesterday] ?? 0,
        lastMonth: Number(stats.visitLastMonth ?? 0),
        total: Number(stats.visitTotal ?? 0),
      },
      installs: {
        today: installsByDay[today] ?? 0,
        yesterday: installsByDay[yesterday] ?? 0,
        lastMonth: Number(stats.installLastMonth ?? 0),
        total: Number(stats.installTotal ?? 0),
      },
      otherDays,
    };
  } catch {
    return { visits: empty, installs: empty, otherDays: [], today: baghdadDay(), visitsByDay: {}, installsByDay: {} };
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
