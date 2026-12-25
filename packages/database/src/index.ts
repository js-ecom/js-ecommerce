import fs from "node:fs";
import path from "node:path";
import { Pool } from "pg";

const candidatePaths = [
  path.resolve(__dirname, "../prisma/schema.json"),
  path.resolve(__dirname, "../../prisma/schema.json"),
  path.resolve(process.cwd(), "packages/database/prisma/schema.json"),
  path.resolve(process.cwd(), "../../packages/database/prisma/schema.json"),
];

const schemaPath = candidatePaths.find((candidate) => fs.existsSync(candidate));

if (!schemaPath) {
  throw new Error(
    `Unable to locate packages/database/prisma/schema.json. Checked: ${candidatePaths.join(", ")}`,
  );
}

const contract = JSON.parse(fs.readFileSync(schemaPath, "utf8"));

const globalForDb = globalThis as typeof globalThis & {
  __jsEcommercePgPool?: Pool;
};

function getPool(): Pool {
  if (!globalForDb.__jsEcommercePgPool) {
    globalForDb.__jsEcommercePgPool = new Pool({
      connectionString: process.env.DATABASE_URL,
    });
  }
  return globalForDb.__jsEcommercePgPool;
}

export interface StorePageRecord {
  id: string;
  slug?: string;
  title?: string;
  content?: unknown;
  [key: string]: unknown;
}

export interface StoreExtensionRecord {
  id: string;
  name?: string;
  enabled?: boolean;
  config?: Record<string, unknown> | null;
  [key: string]: unknown;
}

export interface StoreRecord {
  googleAnalyticsId?: string | null;
  id: string;
  name: string;
  slug: string;
  customDomain?: string | null;
  theme?: Record<string, unknown> | null;
  seoTitle?: string | null;
  seoDescription?: string | null;
  gaMeasurementId?: string | null;
  pages: StorePageRecord[];
  extensions: StoreExtensionRecord[];
  [key: string]: unknown;
}

export interface PrismaCompatClient {
  store: {
    findFirst: (args?: Record<string, unknown>) => Promise<StoreRecord | null>;
    findUnique: (args?: Record<string, unknown>) => Promise<StoreRecord | null>;
    findMany: (args?: Record<string, unknown>) => Promise<StoreRecord[]>;
  };
  $queryRaw: (strings: TemplateStringsArray, ...values: unknown[]) => Promise<unknown[]>;
  $executeRaw: (strings: TemplateStringsArray, ...values: unknown[]) => Promise<unknown[]>;
  [model: string]: unknown;
}

const rawClient = new Proxy(
  {},
  {
    get(_target, prop) {
      if (prop === "$queryRaw" || prop === "$executeRaw") {
        return async (strings: TemplateStringsArray, ...values: unknown[]) => {
          const text = strings.reduce(
            (acc, part, idx) => acc + part + (idx < values.length ? `$${idx + 1}` : ""),
            "",
          );
          const res = await getPool().query(text, values);
          return res.rows;
        };
      }
      return new Proxy(
        {},
        {
          get(_mTarget, method) {
            return async () => (method === "findMany" ? [] : null);
          },
        },
      );
    },
  },
);

export const prisma = rawClient as unknown as PrismaCompatClient;

export { contract, getPool };
export type * from "../prisma/schema.d.ts";
