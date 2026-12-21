import fs from "node:fs";
import path from "node:path";

const contract = JSON.parse(
  fs.readFileSync(path.resolve(__dirname, "../prisma/schema.json"), "utf8")
);
export type * from "../prisma/schema.d.ts";

export type OrmClientInstance = Record<string, any> & {
  $transaction: <R>(fn: (tx: any) => Promise<R>, options?: unknown) => Promise<R>;
  $queryRaw: (...args: unknown[]) => Promise<unknown>;
  $executeRaw: (...args: unknown[]) => Promise<unknown>;
  $executeRawUnsafe: (...args: unknown[]) => Promise<unknown>;
  $connect: () => Promise<void>;
  $disconnect: () => Promise<void>;
};

const loadOrmClientModule = new Function(
  "return import('@prisma/orm-postgres/orm-client');"
) as () => Promise<Record<string, unknown>>;

let cachedClient: OrmClientInstance | undefined;

async function createOrmInstance(): Promise<OrmClientInstance> {
  const mod = await loadOrmClientModule();
  const factory =
    mod.createOrmClient ??
    mod.createClient ??
    mod.default;

  if (typeof factory === "function") {
    return (factory as (opts: unknown) => OrmClientInstance)({ contract });
  }

  return mod as unknown as OrmClientInstance;
}

declare global {
  var __prisma__: OrmClientInstance | undefined;
}

const fallbackClient = new Proxy({} as OrmClientInstance, {
  get(_target, prop) {
    if (prop === "$connect" || prop === "$disconnect") {
      return async () => {};
    }
    if (prop === "$transaction") {
      return async (fn: (tx: OrmClientInstance) => Promise<unknown>) => fn(fallbackClient);
    }
    if (prop === "$queryRaw" || prop === "$executeRaw" || prop === "$executeRawUnsafe") {
      return async () => [];
    }
    return new Proxy(
      {},
      {
        get() {
          return async () => null;
        },
      }
    );
  },
});

export const prisma: OrmClientInstance = global.__prisma__ ?? fallbackClient;
export const db: OrmClientInstance = prisma;

if (process.env.NODE_ENV !== "production") {
  global.__prisma__ = prisma;
}

export async function initPrismaClient(): Promise<OrmClientInstance> {
  if (!cachedClient) {
    cachedClient = await createOrmInstance();
    global.__prisma__ = cachedClient;
  }
  return cachedClient;
}

export namespace Prisma {
  export type Sql = {
    sql: string;
    values?: unknown[];
  };

  export type TransactionClient = OrmClientInstance;
}

