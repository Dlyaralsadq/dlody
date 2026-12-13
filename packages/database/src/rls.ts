import { AsyncLocalStorage } from "node:async_hooks";
import { cache } from "react";

export type RlsState = { userId: string; role: string };

type Reader = () => Promise<RlsState | null>;

const systemScope = new AsyncLocalStorage<true>();
const roleScope = new AsyncLocalStorage<RlsState>();
const requestSlot = cache(() => ({ userId: "", role: "public", bound: false }));

let reader: Reader | null = null;

// Prisma runs the SQL driver outside the request's async context.
// The role is armed only until the driver copies it, then the next query may start.
// Database round trips from different pages overlap instead of lining up.
type Armed = { ctx: RlsState; used: boolean; unlock: () => void };
let armed: Armed | null = null;
let lane: Promise<void> = Promise.resolve();

/** Installed by the app so a request cookie can set the role before each query. */
export function setRlsReader(next: Reader) {
  reader = next;
}

export function isSystemRls(): boolean {
  return systemScope.getStore() === true;
}

export function driverRole(): RlsState | null {
  return armed && !armed.used ? armed.ctx : null;
}

/** Called by the driver as soon as it can keep the role on the connection. */
export function consumeArmed(): RlsState | null {
  const slot = armed;
  if (!slot || slot.used) return null;
  slot.used = true;
  const ctx = slot.ctx;
  if (armed === slot) armed = null;
  slot.unlock();
  return ctx;
}

export function runWithDriverRole<T>(ctx: RlsState, fn: () => Promise<T>): Promise<T> {
  const wait = lane;
  let unlock: () => void = () => undefined;
  lane = new Promise<void>((resolve) => {
    unlock = resolve;
  });
  return wait.then(() => {
    const slot: Armed = { ctx, used: false, unlock };
    armed = slot;
    return Promise.resolve()
      .then(fn)
      .finally(() => {
        if (slot.used) return;
        slot.used = true;
        if (armed === slot) armed = null;
        unlock();
      });
  });
}

/** Login, registration, webhooks, and other paths that run before a person is signed in. */
export function withSystemRls<T>(fn: () => Promise<T>): Promise<T> {
  return systemScope.run(true, fn);
}

/** Tests and explicit role checks. Does not change the signed-in request. */
export function withRls<T>(state: RlsState, fn: () => Promise<T>): Promise<T> {
  const next = { userId: state.userId, role: state.role || "public" };
  return roleScope.run(next, fn);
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
