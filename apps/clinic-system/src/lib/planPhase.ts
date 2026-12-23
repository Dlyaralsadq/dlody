const DAY = 24 * 60 * 60 * 1000;

/** Basic map/posts stay free until the owner asks to charge for them again. */
export const BASIC_PLAN_FREE = true;
export const FIRST_FULL_MONTH_DAYS = 30;

/** Far-future end date used while the basic plan is free. */
export function basicFreeUntil(): Date {
  return new Date("2099-12-31T23:59:59.000Z");
}

export function isOpenEndedBasic(expiresAt: Date | string): boolean {
  return new Date(expiresAt).getUTCFullYear() >= 2090;
}

/**
 * One subscription row = one plan name + one end date (`expiresAt`, the last day of anything).
 *  - "basic" / "full"  plain plans.
 *  - "launch"          launch gift: full clinic for the first 30 days, basic until `expiresAt` (90 days in total).
 *  - "fx:<epochMs>"    full clinic until <epochMs>, basic days keep running in parallel until `expiresAt`.
 * Basic days are never paused while the full plan runs; they are simply what is left after it ends.
 */
export function fullEndsAt(plan: string, expiresAt: Date | string): number | null {
  const end = new Date(expiresAt).getTime();
  if (plan === "launch") return end - 60 * DAY;
  if (plan.startsWith("fx:")) {
    const ms = Number(plan.slice(3));
    return Number.isFinite(ms) ? Math.min(ms, end) : null;
  }
  return null;
}

/** The plan in force right now ("basic" | "full"), ignoring whether the row has expired. */
export function currentPlan(plan: string, expiresAt: Date | string, now: Date = new Date()): "basic" | "full" {
  const fullEnd = fullEndsAt(plan, expiresAt);
  if (fullEnd !== null) return now.getTime() < fullEnd ? "full" : "basic";
  return plan === "basic" ? "basic" : "full";
}

/** A plan cannot be bought while it is already running. Basic needs no plan at all. */
export function purchaseBlocked(
  sub: { plan: string; expiresAt: Date | string } | null,
  want: "basic" | "full",
  now: Date = new Date()
): boolean {
  if (want === "basic" && BASIC_PLAN_FREE) return true;
  if (!sub || new Date(sub.expiresAt).getTime() <= now.getTime()) return false;
  if (want === "basic") return true;
  return currentPlan(sub.plan, sub.expiresAt, now) === "full";
}

/** Row values after paying for `months` of the full plan (only valid when purchaseBlocked is false). */
export function stackFull(
  sub: { plan: string; expiresAt: Date } | null,
  months: number,
  now: Date = new Date()
): { plan: string; expiresAt: Date } {
  const fullEnd = new Date(now);
  fullEnd.setMonth(fullEnd.getMonth() + months);
  if (BASIC_PLAN_FREE) return { plan: `fx:${fullEnd.getTime()}`, expiresAt: basicFreeUntil() };
  const basicEnd = sub && sub.expiresAt > now ? sub.expiresAt : null;
  if (basicEnd && basicEnd > fullEnd) return { plan: `fx:${fullEnd.getTime()}`, expiresAt: basicEnd };
  return { plan: "full", expiresAt: fullEnd };
}
