import Database from '@tauri-apps/plugin-sql';

let dbInstance: Database | null = async function getDb() {
  if (!dbInstance) {
    dbInstance = await Database.load('sqlite:js_pos.db');
    await initLocalTables(dbInstance);
  }
  return dbInstance;
}();

async function initLocalTables(db: Database) {
  // 1. Cached product catalog for offline barcode scanning
  await db.execute(`
    CREATE TABLE IF NOT EXISTS local_products (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      price REAL NOT NULL,
      stock INTEGER NOT NULL,
      barcode TEXT
    );
  `);

  // 2. Local queue for transactions executed while offline
  await db.execute(`
    CREATE TABLE IF NOT EXISTS offline_orders (
      id TEXT PRIMARY KEY,
      storeId TEXT NOT NULL,
      itemsJson TEXT NOT NULL,
      totalAmount REAL NOT NULL,
      paymentRail TEXT NOT NULL,
      createdAt TEXT NOT NULL,
      synced INTEGER DEFAULT 0
    );
  `);
}

export async function getLocalDb(): Promise<Database> {
  return dbInstance;
}
