import fs from "node:fs";
import path from "node:path";
import { Pool } from "pg";

const candidatePaths = [
  path.resolve(__dirname, "../prisma/schema.json"),
  path.resolve(__dirname, "../../prisma/schema.json"),
  path.resolve(process.cwd(), "packages/database/prisma/schema.json"),
];

const schemaPath = candidatePaths.find((p) => fs.existsSync(p));
const contract = schemaPath
  ? JSON.parse(fs.readFileSync(schemaPath, "utf8"))
  : {};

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
  storeId: string;
  title: string;
  path: string;
  layoutJson: unknown;
  seoMeta?: unknown;
  isPublished: boolean;
}

export interface StoreExtensionRecord {
  id: string;
  storeId: string;
  extensionId: string;
  isEnabled: boolean;
  slug?: string | null;
  name?: string | null;
  webpageScriptUrl?: string | null;
}

export interface StoreRecord {
  id: string;
  businessId?: string;
  name: string;
  slug: string;
  customDomain?: string | null;
  theme?: Record<string, unknown> | null;
  seoTitle?: string | null;
  seoDescription?: string | null;
  gaMeasurementId?: string | null;
  googleAnalyticsId?: string | null;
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

async function queryStoreByWhere(
  where: Record<string, unknown> | undefined,
): Promise<StoreRecord | null> {
  if (!process.env.DATABASE_URL) {
    return null;
  }

  const pool = getPool();
  const candidates = new Set<string>();

  const addDomain = (val: unknown) => {
    if (typeof val !== "string" || !val.trim()) return;
    const clean = val.trim().toLowerCase().split(":")[0];
    candidates.add(clean);
    if (clean.startsWith("www.")) {
      candidates.add(clean.slice(4));
    } else {
      candidates.add(`www.${clean}`);
    }
  };

  if (where) {
    addDomain(where.customDomain);
    addDomain(where.slug);
    addDomain(where.domain);
    if (Array.isArray(where.OR)) {
      for (const entry of where.OR) {
        if (entry && typeof entry === "object") {
          const rec = entry as Record<string, unknown>;
          addDomain(rec.customDomain);
          addDomain(rec.slug);
          addDomain(rec.domain);
        }
      }
    }
  }

  try {
    let storeRow: Record<string, unknown> | undefined;

    if (typeof where?.id === "string" && where.id.trim()) {
      const res = await pool.query(
        `SELECT * FROM "Store" WHERE "id" = $1 LIMIT 1`,
        [where.id.trim()],
      );
      storeRow = res.rows[0];
    } else if (candidates.size > 0) {
      const list = Array.from(candidates);
      const res = await pool.query(
        `SELECT * FROM "Store"
         WHERE LOWER("customDomain") = ANY($1::text[])
            OR LOWER("slug") = ANY($1::text[])
         LIMIT 1`,
        [list],
      );
      storeRow = res.rows[0];
    } else {
      const res = await pool.query(`SELECT * FROM "Store" LIMIT 1`);
      storeRow = res.rows[0];
    }

    if (!storeRow) {
      return null;
    }

    const storeId = String(storeRow.id);

    const [pagesRes, extRes] = await Promise.all([
      pool
        .query(
          `SELECT "id", "storeId", "title", "path", "layoutJson", "seoMeta", "isPublished"
           FROM "StorePage"
           WHERE "storeId" = $1
           ORDER BY CASE WHEN "path" = '/' THEN 0 ELSE 1 END, "createdAt" ASC`,
          [storeId],
        )
        .catch(() => ({ rows: [] as Record<string, unknown>[] })),
      pool
        .query(
          `SELECT ie."id", ie."storeId", ie."extensionId", ie."isEnabled",
                  ea."slug", ea."name", ea."webpageScriptUrl"
           FROM "InstalledExtension" ie
           LEFT JOIN "ExtensionApp" ea ON ea."id" = ie."extensionId"
           WHERE ie."storeId" = $1 AND ie."isEnabled" = true`,
          [storeId],
        )
        .catch(() => ({ rows: [] as Record<string, unknown>[] })),
    ]);

    const gaId =
      (storeRow.gaMeasurementId as string | null | undefined) ??
      (storeRow.googleAnalyticsId as string | null | undefined) ??
      null;

    return {
      ...(storeRow as unknown as StoreRecord),
      theme: (storeRow.theme as Record<string, unknown> | null | undefined) ?? null,
      seoTitle: (storeRow.seoTitle as string | null | undefined) ?? null,
      seoDescription: (storeRow.seoDescription as string | null | undefined) ?? null,
      gaMeasurementId: gaId,
      googleAnalyticsId: gaId,
      pages: (pagesRes.rows as unknown as StorePageRecord[]) ?? [],
      extensions: (extRes.rows as unknown as StoreExtensionRecord[]) ?? [],
    };
  } catch (err) {
    console.error("[packages/database] store query failed:", err);
    return null;
  }
}

const storeDelegate = {
  findFirst: (args?: Record<string, unknown>) =>
    queryStoreByWhere(args?.where as Record<string, unknown> | undefined),
  findUnique: (args?: Record<string, unknown>) =>
    queryStoreByWhere(args?.where as Record<string, unknown> | undefined),
  findMany: async (args?: Record<string, unknown>) => {
    const one = await queryStoreByWhere(
      args?.where as Record<string, unknown> | undefined,
    );
    return one ? [one] : [];
  },
};

const rawClient = new Proxy(
  {
    store: storeDelegate,
  } as Record<string, unknown>,
  {
    get(target, prop, receiver) {
      if (prop === "store") return storeDelegate;
      if (prop === "$queryRaw") {
        return async (strings: TemplateStringsArray, ...values: unknown[]) => {
          const text = strings.reduce(
            (acc, part, idx) => acc + part + (idx < values.length ? `$${idx + 1}` : ""),
            "",
          );
          const res = await getPool().query(text, values);
          return res.rows;
        };
      }
      if (prop === "$executeRaw") {
        return async (strings: TemplateStringsArray, ...values: unknown[]) => {
          const text = strings.reduce(
            (acc, part, idx) => acc + part + (idx < values.length ? `$${idx + 1}` : ""),
            "",
          );
          const res = await getPool().query(text, values);
          return [res.rowCount ?? 0];
        };
      }
      return Reflect.get(target, prop, receiver);
    },
  },
);

export const prisma = rawClient as unknown as PrismaCompatClient;
export { contract, getPool };
export type * from "../prisma/schema.d.ts";
