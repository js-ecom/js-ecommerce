import { fileURLToPath } from "node:url";
import fs from "node:fs";
import path from "node:path";
const __databaseDir = (() => {
  if (typeof __dirname !== "undefined") return __dirname;
  try {
    return path.dirname(fileURLToPath(new Function("return import.meta.url;")()));
  } catch {
    return process.cwd();
  }
})();

import { MongoClient, type Db, type Document } from "mongodb";

const candidatePaths = [
  path.resolve(__databaseDir, "../prisma/schema.json"),
  path.resolve(__databaseDir, "../../prisma/schema.json"),
  path.resolve(process.cwd(), "packages/database/prisma/schema.json"),
];

const schemaPath = candidatePaths.find((p) => fs.existsSync(p));
const contract = schemaPath
  ? JSON.parse(fs.readFileSync(schemaPath, "utf8"))
  : {};

const globalForMongo = globalThis as typeof globalThis & {
  __jsEcommerceMongoClient?: MongoClient;
  __jsEcommerceMongoPromise?: Promise<MongoClient>;
};

async function getMongoClient(): Promise<MongoClient | null> {
  const uri = process.env.MONGODB_URI;
  if (!uri) return null;

  if (globalForMongo.__jsEcommerceMongoClient) {
    return globalForMongo.__jsEcommerceMongoClient;
  }

  if (!globalForMongo.__jsEcommerceMongoPromise) {
    const client = new MongoClient(uri, {
      maxPoolSize: 5,
      serverSelectionTimeoutMS: 5000,
    });
    globalForMongo.__jsEcommerceMongoPromise = client
      .connect()
      .then((connected) => {
        globalForMongo.__jsEcommerceMongoClient = connected;
        return connected;
      })
      .catch((err) => {
        globalForMongo.__jsEcommerceMongoPromise = undefined;
        throw err;
      });
  }

  return globalForMongo.__jsEcommerceMongoPromise;
}

async function getDb(): Promise<Db | null> {
  const client = await getMongoClient();
  if (!client) return null;
  return client.db(process.env.MONGODB_DB_NAME || "jsecommerce");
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
  localDbUrl?: string | null;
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
          html: '<section class="wrap"><h1>JS Ecommerce Storefront</h1><p>Fallback storefront active while MongoDB is unseeded or unreachable.</p><a class="cta" href="/checkout">Go to Checkout</a></section>',
        },
      },
    ],
    extensions: [],
  };
}

function normalizeId(doc: Document): string {
  if (typeof doc.id === "string" && doc.id) return doc.id;
  if (doc._id != null) return String(doc._id);
  return "";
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

  if (!process.env.MONGODB_URI) {
    return allowFallback ? buildFallbackStore(primaryDomain) : null;
  }

  try {
    const db = await getDb();
    if (!db) {
      return allowFallback ? buildFallbackStore(primaryDomain) : null;
    }

    const storesCol = db.collection<Document>("stores");
    let storeDoc: Document | null = null;

    if (typeof where?.id === "string" && where.id.trim()) {
      storeDoc = await storesCol.findOne({ id: where.id.trim() });
    } else if (candidates.size > 0) {
      const list = Array.from(candidates);
      storeDoc = await storesCol.findOne({
        $or: [
          { customDomainLower: { $in: list } },
          { slugLower: { $in: list } },
          { customDomain: { $in: list } },
          { localDbUrl: { $in: list } },
          { slug: { $in: list } },
        ],
      });
    } else {
      storeDoc = await storesCol.findOne({});
    }

    if (!storeDoc) {
      return allowFallback ? buildFallbackStore(primaryDomain) : null;
    }

    const storeId = normalizeId(storeDoc);
    const pagesInclude =
      include && typeof include.pages === "object" && include.pages !== null
        ? (include.pages as { where?: Record<string, unknown> })
        : undefined;
    const pagePathFilter = pagesInclude?.where?.path;

    const pageQuery: Document = {
      storeId,
      isPublished: true,
    };
    if (typeof pagePathFilter === "string") {
      pageQuery.path = pagePathFilter;
    }

    const [pageDocs, extDocs] = await Promise.all([
      db
        .collection<Document>("store_pages")
        .find(pageQuery)
        .toArray()
        .catch(() => []),
      db
        .collection<Document>("installed_extensions")
        .find({ storeId, $or: [{ isEnabled: true }, { isActive: true }] })
        .toArray()
        .catch(() => []),
    ]);

    const pages: StorePageRecord[] = pageDocs.map((p) => ({
      id: normalizeId(p),
      storeId: String(p.storeId ?? storeId),
      title: String(p.title ?? "Page"),
      path: String(p.path ?? "/"),
      layoutJson: p.layoutJson ?? { html: "", css: "" },
      seoMeta: p.seoMeta ?? null,
      isPublished: Boolean(p.isPublished ?? true),
    }));

    const extensions: StoreExtensionRecord[] = extDocs.map((e) => {
      const nested =
        e.extension && typeof e.extension === "object"
          ? (e.extension as Record<string, unknown>)
          : undefined;
      const slug = (e.slug ?? nested?.slug ?? null) as string | null;
      const name = (e.name ?? nested?.name ?? null) as string | null;
      const webpageScriptUrl = (e.webpageScriptUrl ??
        nested?.webpageScriptUrl ??
        null) as string | null;

      return {
        id: normalizeId(e),
        storeId: String(e.storeId ?? storeId),
        extensionId: String(e.extensionId ?? ""),
        isEnabled: Boolean(e.isEnabled ?? e.isActive ?? true),
        isActive: Boolean(e.isActive ?? e.isEnabled ?? true),
        slug,
        name,
        webpageScriptUrl,
        extension: { slug, name, webpageScriptUrl },
      };
    });

    const gaId =
      (storeDoc.gaMeasurementId as string | null | undefined) ??
      (storeDoc.googleAnalyticsId as string | null | undefined) ??
      null;

    return {
      ...(storeDoc as unknown as StoreRecord),
      id: storeId,
      name: String(storeDoc.name ?? "Store"),
      slug: String(storeDoc.slug ?? "store"),
      customDomain: (storeDoc.customDomain as string | null | undefined) ?? null,
      theme: (storeDoc.theme as Record<string, unknown> | null | undefined) ?? null,
      seoTitle: (storeDoc.seoTitle as string | null | undefined) ?? null,
      seoDescription: (storeDoc.seoDescription as string | null | undefined) ?? null,
      gaMeasurementId: gaId,
      googleAnalyticsId: gaId,
      pages,
      extensions,
    };
  } catch (err) {
    console.error("[packages/database] mongodb store query failed:", err);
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
      if (prop === "$queryRaw" || prop === "$executeRaw") {
        return async () => [];
      }
      return Reflect.get(target, prop, receiver);
    },
  },
);

export const prisma = rawClient as unknown as PrismaCompatClient;
export { contract, getDb, getMongoClient };
export type * from "../prisma/schema.d.ts";
