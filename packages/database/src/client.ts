import { PrismaClient } from "@prisma/client";
import path from "path";
import fs from "fs";
import { currentRls, driverRole, runWithDriverRole } from "./rls";

const RLS_CLIENT = 1;

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
  rlsClient: number | undefined;
};

function defaultDatabaseUrl(): string {
  // __dirname is unreliable inside Next.js server bundles.
  // Try several candidate locations in order.
  const cwd = process.cwd();
  const candidates = [
    path.join(cwd, "../../packages/database/prisma/dev.db"),
    path.join(cwd, "packages/database/prisma/dev.db"),
    path.join(__dirname, "../prisma/dev.db"),
    path.join(__dirname, "../../prisma/dev.db"),
    path.join(cwd, "dev.db"),
  ];
  for (const p of candidates) {
    try {
      fs.statSync(p);
      return `file:${p}`;
    } catch {}
  }
  return `file:${candidates[0]}`;
}

function sqlText(config: unknown): string {
  if (typeof config === "string") return config;
  if (config && typeof config === "object" && "text" in config) {
    const text = (config as { text?: unknown }).text;
    return typeof text === "string" ? text : "";
  }
  return "";
}

function isTxControl(text: string): boolean {
  return /^\s*(BEGIN|COMMIT|ROLLBACK|SAVEPOINT|RELEASE|SET\s+TRANSACTION)\b/i.test(text);
}

type QueryClient = {
  query: (config: unknown, values?: unknown) => Promise<unknown>;
  release: (error?: unknown) => void;
  __rls?: boolean;
};

/** Puts the request role on the same connection as the query. Neon drops session settings between transactions. */
function attachRls(pool: {
  query: (config: unknown, values?: unknown) => Promise<unknown>;
  connect: () => Promise<QueryClient>;
}) {
  const origQuery = pool.query.bind(pool);
  const origConnect = pool.connect.bind(pool);

  async function applyRole(
    query: QueryClient["query"],
    ctx: { userId: string; role: string }
  ) {
    await query(
      "SELECT set_config('app.user_id', $1, true), set_config('app.role', $2, true), set_config('plan_cache_mode', 'force_custom_plan', true)",
      [ctx.userId, ctx.role]
    );
  }

  async function roleForQuery() {
    return driverRole() ?? (await currentRls());
  }

  // Read the role before checking out a connection. The pool's callback
  // resumes outside the caller's async context.
  pool.query = async (config: unknown, values?: unknown) => {
    const ctx = await roleForQuery();
    if (isTxControl(sqlText(config))) return origQuery(config, values);
    const client = await origConnect();
    const query = client.query.bind(client);
    try {
      await query("BEGIN");
      await applyRole(query, ctx);
      const result = values === undefined ? await query(config) : await query(config, values);
      await query("COMMIT");
      client.release();
      return result;
    } catch (error) {
      try {
        await query("ROLLBACK");
      } catch {
        // The connection is discarded below.
      }
      client.release(error);
      throw error;
    }
  };

  pool.connect = async () => {
    const client = await origConnect();
    if (client.__rls) return client;
    const orig = client.query.bind(client);
    client.query = async (config: unknown, values?: unknown) => {
      const ctx = await roleForQuery();
      if (isTxControl(sqlText(config))) {
        return values === undefined ? orig(config) : orig(config, values);
      }
      await applyRole(orig, ctx);
      return values === undefined ? orig(config) : orig(config, values);
    };
    client.__rls = true;
    return client;
  };
}

function wrapPrisma<T extends object>(value: T): T {
  return new Proxy(value, {
    get(target, prop, receiver) {
      const current = Reflect.get(target, prop, receiver);
      if (typeof current === "function") {
        return (...args: unknown[]) => {
          if (driverRole()) return current.apply(target, args);
          return currentRls().then((ctx) => runWithDriverRole(ctx, () => current.apply(target, args)));
        };
      }
      if (current && typeof current === "object") return wrapPrisma(current);
      return current;
    },
  });
}

function createPrismaClient() {
  const dbUrl = process.env.DATABASE_URL ?? defaultDatabaseUrl();

  if (dbUrl.startsWith("postgresql://") || dbUrl.startsWith("postgres://")) {
    const { PrismaPg } = require("@prisma/adapter-pg");
    const { Pool } = require("pg");
    const pool = new Pool({
      connectionString: dbUrl,
      ssl: { rejectUnauthorized: false },
      // ── Pool tuning for production load ──────────────────────────────────
      // Neon serverless: connections are lightweight; keep more open to reduce
      // per-request latency from cold-connection overhead.
      max: parseInt(process.env.PG_POOL_MAX ?? "20", 10),
      // Release idle connections after 30 s to avoid hitting Neon's concurrent
      // connection limit on the Free / Launch plan.
      idleTimeoutMillis: 30_000,
      // Fail fast if the pool is saturated — better than queuing indefinitely.
      connectionTimeoutMillis: 5_000,
      // Kill any server-side query that runs longer than 15 s.
      statement_timeout: 15_000,
      // Release transactions that have been idle for more than 30 s.
      idle_in_transaction_session_timeout: 30_000,
    });
    attachRls(pool);
    const adapter = new PrismaPg(pool);
    const base = new PrismaClient({ adapter });
    return wrapPrisma(base);
  }

  const { PrismaBetterSqlite3 } = require("@prisma/adapter-better-sqlite3");
  const adapter = new PrismaBetterSqlite3({ url: dbUrl });
  return new PrismaClient({ adapter });
}

function livePrisma(): PrismaClient {
  if (process.env.NODE_ENV === "production") {
    return globalForPrisma.prisma ?? (globalForPrisma.prisma = createPrismaClient());
  }
  if (!globalForPrisma.prisma || globalForPrisma.rlsClient !== RLS_CLIENT) {
    void globalForPrisma.prisma?.$disconnect().catch(() => undefined);
    globalForPrisma.prisma = createPrismaClient();
    globalForPrisma.rlsClient = RLS_CLIENT;
  }
  return globalForPrisma.prisma;
}

export const prisma = livePrisma();
