import { MongoClient, Collection } from 'mongodb';

let client: MongoClient | null = null;
const dbName = process.env.MONGO_DB_NAME || 'jsecommerce';

async function getDb() {
  if (!client) {
    const uri = process.env.MONGODB_URI || process.env.DATABASE_URL || 'mongodb://127.0.0.1:27017';
    client = new MongoClient(uri);
    await client.connect();
  }
  return client.db(dbName);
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
  async updateMany({ where = {}, data = {} }: any = {}) {
    const col = await getCollection('products');
    const setFields: Record<string, any> = { updatedAt: new Date() };
    const incFields: Record<string, number> = {};

    for (const [key, val] of Object.entries(data)) {
      if (val && typeof val === 'object' && !Array.isArray(val)) {
        const op = val as Record<string, any>;
        if (typeof op.decrement === 'number') {
          incFields[key] = (incFields[key] ?? 0) - op.decrement;
          continue;
        }
        if (typeof op.increment === 'number') {
          incFields[key] = (incFields[key] ?? 0) + op.increment;
          continue;
        }
      }
      setFields[key] = val;
    }

    const updateDoc: Record<string, any> = { $set: setFields };
    if (Object.keys(incFields).length > 0) {
      updateDoc.$inc = incFields;
    }

    const res = await col.updateMany(where, updateDoc);
    return { count: res.modifiedCount ?? 0 };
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
  async updateMany({ where = {}, data = {} }: any = {}) {
    const col = await getCollection('orders');
    const setFields: Record<string, any> = { updatedAt: new Date() };
    const incFields: Record<string, number> = {};

    for (const [key, val] of Object.entries(data)) {
      if (val && typeof val === 'object' && !Array.isArray(val)) {
        const op = val as Record<string, any>;
        if (typeof op.decrement === 'number') {
          incFields[key] = (incFields[key] ?? 0) - op.decrement;
          continue;
        }
        if (typeof op.increment === 'number') {
          incFields[key] = (incFields[key] ?? 0) + op.increment;
          continue;
        }
      }
      setFields[key] = val;
    }

    const updateDoc: Record<string, any> = { $set: setFields };
    if (Object.keys(incFields).length > 0) {
      updateDoc.$inc = incFields;
    }

    const res = await col.updateMany(where, updateDoc);
    return { count: res.modifiedCount ?? 0 };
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
  async updateMany({ where = {}, data = {} }: any = {}) {
    const col = await getCollection('customer_tickets');
    const setFields: Record<string, any> = { updatedAt: new Date() };
    const incFields: Record<string, number> = {};

    for (const [key, val] of Object.entries(data)) {
      if (val && typeof val === 'object' && !Array.isArray(val)) {
        const op = val as Record<string, any>;
        if (typeof op.decrement === 'number') {
          incFields[key] = (incFields[key] ?? 0) - op.decrement;
          continue;
        }
        if (typeof op.increment === 'number') {
          incFields[key] = (incFields[key] ?? 0) + op.increment;
          continue;
        }
      }
      setFields[key] = val;
    }

    const updateDoc: Record<string, any> = { $set: setFields };
    if (Object.keys(incFields).length > 0) {
      updateDoc.$inc = incFields;
    }

    const res = await col.updateMany(where, updateDoc);
    return { count: res.modifiedCount ?? 0 };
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
      if (prop === '$disconnect') return async () => client?.close();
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
  $disconnect = async () => client?.close();
  $transaction = async (fnOrOps: any) =>
    typeof fnOrOps === 'function' ? fnOrOps(this) : Promise.all(fnOrOps);
}

export default prisma;

export { prisma as db };
