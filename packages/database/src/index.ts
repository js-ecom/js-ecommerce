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

function isLocalConnectionString(connStr: string | undefined): boolean {
  if (!connStr) return true;
  return /@(localhost|127\.0\.0\.1)(:\d+)?(\/|$|\?)/i.test(connStr);
}

function getPool(): Pool {
  if (!globalForDb.__jsEcommercePgPool) {
    const connStr = process.env.DATABASE_URL;
    const useSsl =
      process.env.DATABASE_SSL === "require" ||
      (!isLocalConnectionString(connStr) && process.env.DATABASE_SSL !== "disable");

    globalForDb.__jsEcommercePgPool = new Pool({
      connectionString: connStr,
      ssl: useSsl ? { rejectUnauthorized: false } : undefined,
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
  isActive?: boolean;
  slug?: string | null;
  name?: string | null;
  webpageScriptUrl?: string | null;
  extension?: {
    slug?: string | null;
    name?: string | null;
    webpageScriptUrl?: string | null;
  };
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

function buildFallbackStore(domainHint: string): StoreRecord {
  const cleanDomain = (domainHint || "jsecommerce.vercel.app").toLowerCase();
  return {
    id: "fallback-store",
    name: "JS Ecommerce",
    slug: "jsecommerce",
    customDomain: cleanDomain,
    googleAnalyticsId: null,
    gaMeasurementId: null,
    pages: [
      {
        id: "fallback-home",
        storeId: "fallback-store",
        title: "Home",
        path: "/",
        isPublished: true,
        layoutJson: {
          css: "body{font-family:system-ui,sans-serif;margin:0;padding:4rem 1.5rem;background:#f8fafc;color:#0f172a}.wrap{max-width:48rem;margin:0 auto}.cta{display:inline-block;margin-top:1.5rem;padding:.75rem 1.25rem;background:#0f172a;color:#fff;border-radius:.5rem;text-decoration:none}",
          html: "<section class=\"wrap\"><h1>JS Ecommerce Storefront</h1><p>Fallback storefront active while waiting for a hosted PostgreSQL connection.</p><a class=\"cta\" href=\"/checkout\">Go to Checkout</a></section>",
        },
      },
    ],
    extensions: [],
  };
}

async function queryStoreByWhere(
  where: Record<string, unknown> | undefined,
  include?: Record<string, unknown>,
): Promise<StoreRecord | null> {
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
    addDomain(where.localDbUrl);
    addDomain(where.slug);
    addDomain(where.domain);
    if (Array.isArray(where.OR)) {
      for (const entry of where.OR) {
        if (entry && typeof entry === "object") {
          const rec = entry as Record<string, unknown>;
          addDomain(rec.customDomain);
          addDomain(rec.localDbUrl);
          addDomain(rec.slug);
          addDomain(rec.domain);
        }
      }
    }
  }

  const primaryDomain = Array.from(candidates)[0] ?? "jsecommerce.vercel.app";
  const allowFallback = process.env.DISABLE_STORE_FALLBACK !== "1";

  if (!process.env.DATABASE_URL) {
    return allowFallback ? buildFallbackStore(primaryDomain) : null;
  }

  const pool = getPool();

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
         WHERE LOWER(COALESCE("customDomain", '')) = ANY($1::text[])
            OR LOWER(COALESCE("localDbUrl", '')) = ANY($1::text[])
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
      return allowFallback ? buildFallbackStore(primaryDomain) : null;
    }

    const storeId = String(storeRow.id);
    const pagesInclude =
      include && typeof include.pages === "object" && include.pages !== null
        ? (include.pages as { where?: Record<string, unknown> })
        : undefined;
    const pagePathFilter = pagesInclude?.where?.path;

    const pagesSql =
      typeof pagePathFilter === "string"
        ? `SELECT "id", "storeId", "title", "path", "layoutJson", "seoMeta", "isPublished"
           FROM "StorePage"
           WHERE "storeId" = $1 AND "isPublished" = true AND "path" = $2
           ORDER BY "createdAt" ASC`
        : `SELECT "id", "storeId", "title", "path", "layoutJson", "seoMeta", "isPublished"
           FROM "StorePage"
           WHERE "storeId" = $1 AND "isPublished" = true
           ORDER BY CASE WHEN "path" = '/' THEN 0 ELSE 1 END, "createdAt" ASC`;

    const pagesParams =
      typeof pagePathFilter === "string" ? [storeId, pagePathFilter] : [storeId];

    const [pagesRes, extRes] = await Promise.all([
      pool
        .query(pagesSql, pagesParams)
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

    const extensions: StoreExtensionRecord[] = (extRes.rows ?? []).map((row) => ({
      id: String(row.id),
      storeId: String(row.storeId),
      extensionId: String(row.extensionId),
      isEnabled: Boolean(row.isEnabled),
      isActive: Boolean(row.isEnabled),
      slug: (row.slug as string | null | undefined) ?? null,
      name: (row.name as string | null | undefined) ?? null,
      webpageScriptUrl: (row.webpageScriptUrl as string | null | undefined) ?? null,
      extension: {
        slug: (row.slug as string | null | undefined) ?? null,
        name: (row.name as string | null | undefined) ?? null,
        webpageScriptUrl: (row.webpageScriptUrl as string | null | undefined) ?? null,
      },
    }));

    return {
      ...(storeRow as unknown as StoreRecord),
      theme: (storeRow.theme as Record<string, unknown> | null | undefined) ?? null,
      seoTitle: (storeRow.seoTitle as string | null | undefined) ?? null,
      seoDescription: (storeRow.seoDescription as string | null | undefined) ?? null,
      gaMeasurementId: gaId,
      googleAnalyticsId: gaId,
      pages: (pagesRes.rows as unknown as StorePageRecord[]) ?? [],
      extensions,
    };
  } catch (err) {
    console.error("[packages/database] store query failed:", err);
    return allowFallback ? buildFallbackStore(primaryDomain) : null;
  }
}

const storeDelegate = {
  findFirst: (args?: Record<string, unknown>) =>
    queryStoreByWhere(
      args?.where as Record<string, unknown> | undefined,
      args?.include as Record<string, unknown> | undefined,
    ),
  findUnique: (args?: Record<string, unknown>) =>
    queryStoreByWhere(
      args?.where as Record<string, unknown> | undefined,
      args?.include as Record<string, unknown> | undefined,
    ),
  findMany: async (args?: Record<string, unknown>) => {
    const one = await queryStoreByWhere(
      args?.where as Record<string, unknown> | undefined,
      args?.include as Record<string, unknown> | undefined,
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
