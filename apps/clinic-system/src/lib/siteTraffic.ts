import { cookies, headers } from "next/headers";
import { withSystemRls } from "@iraq-clinic/database";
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

async function uniqueVisitors(from?: string, to?: string): Promise<number> {
  const rows = await prisma.siteVisit.findMany({
    where: from || to ? { day: { gte: from, lte: to } } : undefined,
    distinct: ["visitorId"],
    select: { visitorId: true },
  });
  return rows.length;
}

async function uniqueInstalls(from?: string, to?: string): Promise<number> {
  return prisma.appInstall.count({
    where: from || to ? { day: { gte: from, lte: to } } : undefined,
  });
}

export async function recordSiteVisit(visitorId: string): Promise<void> {
  const day = baghdadDay();
  await withSystemRls(async () => {
    try {
      await prisma.siteVisit.create({ data: { visitorId, day } });
    } catch (error) {
      if (!isUniqueConflict(error)) throw error;
    }
  });
}

export async function recordAppInstall(visitorId: string, source: "pwa" | "native"): Promise<void> {
  const day = baghdadDay();
  await withSystemRls(async () => {
    try {
      await prisma.appInstall.create({ data: { visitorId, source, day } });
    } catch (error) {
      if (!isUniqueConflict(error)) throw error;
    }
  });
}

function isUniqueConflict(error: unknown): boolean {
  return Boolean(error && typeof error === "object" && "code" in error && (error as { code?: string }).code === "P2002");
}

export async function getSiteTrafficStats(): Promise<SiteTrafficStats> {
  const today = baghdadDay();
  const yesterday = shiftDay(today, -1);
  const month = lastMonthRange(today);
  const empty: TrafficBucket = { today: 0, yesterday: 0, lastMonth: 0, total: 0 };

  try {
    return await withSystemRls(async () => {
      const [visitToday, visitYesterday, visitLastMonth, visitTotal, installToday, installYesterday, installLastMonth, installTotal, visitDays, installDays] =
        await Promise.all([
          prisma.siteVisit.count({ where: { day: today } }),
          prisma.siteVisit.count({ where: { day: yesterday } }),
          uniqueVisitors(month.start, month.end),
          uniqueVisitors(),
          prisma.appInstall.count({ where: { day: today } }),
          prisma.appInstall.count({ where: { day: yesterday } }),
          uniqueInstalls(month.start, month.end),
          uniqueInstalls(),
          prisma.siteVisit.groupBy({ by: ["day"], _count: { _all: true } }),
          prisma.appInstall.groupBy({ by: ["day"], _count: { _all: true } }),
        ]);

      const visitsByDay = new Map(visitDays.map((row) => [row.day, row._count._all]));
      const installsByDay = new Map(installDays.map((row) => [row.day, row._count._all]));
      const otherDays: TrafficDay[] = [];
      for (let i = 2; i <= 30; i++) {
        const day = shiftDay(today, -i);
        otherDays.push({
          day,
          visits: visitsByDay.get(day) ?? 0,
          installs: installsByDay.get(day) ?? 0,
        });
      }

      return {
        visits: { today: visitToday, yesterday: visitYesterday, lastMonth: visitLastMonth, total: visitTotal },
        installs: { today: installToday, yesterday: installYesterday, lastMonth: installLastMonth, total: installTotal },
        otherDays,
      };
    });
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
