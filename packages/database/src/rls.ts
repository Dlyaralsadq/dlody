import { AsyncLocalStorage } from "node:async_hooks";
import { cache } from "react";

export type RlsState = { userId: string; role: string };

type Reader = () => Promise<RlsState | null>;

const systemScope = new AsyncLocalStorage<true>();
const roleScope = new AsyncLocalStorage<RlsState>();
const requestSlot = cache(() => ({ userId: "", role: "public", bound: false }));

let reader: Reader | null = null;

// Prisma runs the SQL driver outside the request's async context.
// One query at a time copies its role into `active` where the driver can read it.
let active: RlsState | null = null;
let depth = 0;
let lane: Promise<void> = Promise.resolve();

/** Installed by the app so a request cookie can set the role before each query. */
export function setRlsReader(next: Reader) {
  reader = next;
}

export function isSystemRls(): boolean {
  return systemScope.getStore() === true;
}

export function driverRole(): RlsState | null {
  return active;
}

export function runWithDriverRole<T>(ctx: RlsState, fn: () => Promise<T>): Promise<T> {
  if (depth > 0) {
    const previous = active;
    active = ctx;
    depth += 1;
    return Promise.resolve()
      .then(fn)
      .finally(() => {
        depth -= 1;
        active = previous;
      });
  }
  const wait = lane;
  let release: () => void = () => undefined;
  lane = new Promise<void>((resolve) => {
    release = resolve;
  });
  return wait.then(async () => {
    active = ctx;
    depth = 1;
    try {
      return await fn();
    } finally {
      depth = 0;
      active = null;
      release();
    }
  });
}

/** Login, registration, webhooks, and other paths that run before a person is signed in. */
export function withSystemRls<T>(fn: () => Promise<T>): Promise<T> {
  return runWithDriverRole({ userId: "", role: "system" }, () => systemScope.run(true, fn));
}

/** Tests and explicit role checks. Does not change the signed-in request. */
export function withRls<T>(state: RlsState, fn: () => Promise<T>): Promise<T> {
  const next = { userId: state.userId, role: state.role || "public" };
  return runWithDriverRole(next, () => roleScope.run(next, fn));
}

function remember(userId: string, role: string) {
  try {
    const slot = requestSlot();
    slot.userId = userId;
    slot.role = role || "public";
    slot.bound = true;
  } catch {
    // Outside a Next.js request.
  }
}

/** Web requests. The cookie is also read again at query time. */
export function rememberRls(userId: string, role: string) {
  remember(userId, role);
}

/**
 * Mobile requests. Called synchronously before any await, so the role
 * stays with the rest of that request.
 */
export function bindRls(userId: string, role: string) {
  const next = { userId, role: role || "public" };
  remember(next.userId, next.role);
  roleScope.enterWith(next);
}

export async function currentRls(): Promise<RlsState> {
  if (active) return active;
  if (systemScope.getStore()) return { userId: "", role: "system" };
  const forced = roleScope.getStore();
  if (forced) return forced;
  try {
    const slot = requestSlot();
    if (slot.bound) return { userId: slot.userId, role: slot.role || "public" };
  } catch {
    // react cache() is only available inside a request.
  }
  if (reader) {
    try {
      const read = await reader();
      if (read) return { userId: read.userId, role: read.role || "public" };
    } catch {
      // cookies() is unavailable while a script is running.
    }
  }
  if (!process.env.NEXT_RUNTIME) return { userId: "", role: "system" };
  return { userId: "", role: "public" };
}
