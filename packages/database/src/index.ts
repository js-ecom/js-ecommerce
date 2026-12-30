import { MongoClient, Collection } from 'mongodb';

declare global {
  // eslint-disable-next-line no-var
  var __jsEcommerceMongoClient: MongoClient | undefined;
  // eslint-disable-next-line no-var
  var __jsEcommerceMongoPromise: Promise<MongoClient> | undefined;
}

const dbName = process.env.MONGO_DB_NAME || 'jsecommerce';

function resolveMongoUri(): string {
  const uri = process.env.MONGODB_URI || process.env.DATABASE_URL;
  if (uri) return uri;
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Missing MONGODB_URI or DATABASE_URL in production environment.');
  }
  return 'mongodb://127.0.0.1:27017';
}

async function getDb() {
  if (!globalThis.__jsEcommerceMongoClient) {
    if (!globalThis.__jsEcommerceMongoPromise) {
      const uri = resolveMongoUri();
      const client = new MongoClient(uri, { maxPoolSize: 10 });
      globalThis.__jsEcommerceMongoPromise = client.connect().then((connected) => {
        globalThis.__jsEcommerceMongoClient = connected;
        return connected;
      });
    }
    await globalThis.__jsEcommerceMongoPromise;
  }
  return globalThis.__jsEcommerceMongoClient!.db(dbName);
}

async function getCollection(name: string): Promise<Collection> {
  const db = await getDb();
  return db.collection(name);
}

const mapId = (doc: any) => (doc ? { ...doc, id: doc.id || String(doc._id) } : null);

const productDelegate = {
  async findMany({ where = {}, take }: any = {}) {
    const col = await getCollection('products');
    const cursor = col.find(where);
    if (take) cursor.limit(take);
    return (await cursor.toArray()).map(mapId);
  },
  async findUnique({ where }: any) {
    const col = await getCollection('products');
    return mapId(await col.findOne(where));
  },
  async create({ data }: any) {
    const col = await getCollection('products');
    const doc = { id: data.id || `prod_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`, ...data, createdAt: new Date(), updatedAt: new Date() };
    await col.insertOne(doc);
    return doc;
  },
  async update({ where, data }: any) {
    const col = await getCollection('products');
    await col.updateOne(where, { $set: { ...data, updatedAt: new Date() } });
    return mapId(await col.findOne(where));
  },
  async delete({ where }: any) {
    const col = await getCollection('products');
    const existing = await col.findOne(where);
    await col.deleteOne(where);
    return mapId(existing);
  },
};

const userDelegate = {
  async findUnique({ where }: any) {
    const col = await getCollection('users');
    return mapId(await col.findOne(where));
  },
  async findMany({ where = {} }: any = {}) {
    const col = await getCollection('users');
    return (await col.find(where).toArray()).map(mapId);
  },
  async upsert({ where, update, create }: any) {
    const col = await getCollection('users');
    const existing = await col.findOne(where);
    if (existing) {
      await col.updateOne(where, { $set: { ...update, updatedAt: new Date() } });
      return mapId({ ...existing, ...update });
    }
    const doc = { id: create.id || `usr_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`, role: create.role || 'CUSTOMER', ...create, createdAt: new Date(), updatedAt: new Date() };
    await col.insertOne(doc);
    return doc;
  },
};

const orderDelegate = {
  async findFirst({ where }: any) {
    const col = await getCollection('orders');
    return mapId(await col.findOne(where));
  },
  async findMany({ where = {} }: any = {}) {
    const col = await getCollection('orders');
    return (await col.find(where).sort({ createdAt: -1 }).toArray()).map(mapId);
  },
  async create({ data }: any) {
    const col = await getCollection('orders');
    const doc = { id: data.id || `ord_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`, ...data, createdAt: new Date(), updatedAt: new Date() };
    await col.insertOne(doc);
    return doc;
  },
  async update({ where, data }: any) {
    const col = await getCollection('orders');
    await col.updateOne(where, { $set: { ...data, updatedAt: new Date() } });
    return mapId(await col.findOne(where));
  },
};

const customerTicketDelegate = {
  async findMany({ where = {} }: any = {}) {
    const col = await getCollection('customer_tickets');
    return (await col.find(where).sort({ createdAt: -1 }).toArray()).map(mapId);
  },
  async create({ data }: any) {
    const col = await getCollection('customer_tickets');
    const doc = { id: data.id || `tkt_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`, status: 'OPEN', ...data, createdAt: new Date(), updatedAt: new Date() };
    await col.insertOne(doc);
    return doc;
  },
  async update({ where, data }: any) {
    const col = await getCollection('customer_tickets');
    await col.updateOne(where, { $set: { ...data, updatedAt: new Date() } });
    return mapId(await col.findOne(where));
  },
};

const delegates: Record<string, any> = {
  product: productDelegate,
  user: userDelegate,
  order: orderDelegate,
  customerTicket: customerTicketDelegate,
};

export const prisma: any = new Proxy(
  {},
  {
    get(_target, prop: string) {
      if (prop === '$transaction') {
        return async (fnOrOps: any) =>
          typeof fnOrOps === 'function' ? fnOrOps(prisma) : Promise.all(fnOrOps);
      }
      if (prop === '$connect') return getDb;
      if (prop === '$disconnect') return async () => {
        await globalThis.__jsEcommerceMongoClient?.close();
        globalThis.__jsEcommerceMongoClient = undefined;
        globalThis.__jsEcommerceMongoPromise = undefined;
      };
      return delegates[prop];
    },
  },
);

export class PrismaClient {
  product = productDelegate;
  user = userDelegate;
  order = orderDelegate;
  customerTicket = customerTicketDelegate;
  $connect = getDb;
  $disconnect = async () => {
    await globalThis.__jsEcommerceMongoClient?.close();
    globalThis.__jsEcommerceMongoClient = undefined;
    globalThis.__jsEcommerceMongoPromise = undefined;
  };
  $transaction = async (fnOrOps: any) =>
    typeof fnOrOps === 'function' ? fnOrOps(this) : Promise.all(fnOrOps);
}

export default prisma;
