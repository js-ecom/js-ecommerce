import { open } from 'react-native-quick-sqlite';

// Open or create local SQLite database file
const db = open({ name: 'js_mobile.db' });

export function initMobileDatabase() {
  // 1. Cached product catalog for mobile POS browsing
  db.execute(`
    CREATE TABLE IF NOT EXISTS local_products (
      id TEXT PRIMARY KEY,
      storeId TEXT NOT NULL,
      title TEXT NOT NULL,
      price REAL NOT NULL,
      stock INTEGER NOT NULL
    );
  `);

  // 2. Pending orders queue for offline checkouts
  db.execute(`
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

  console.log('📱 Mobile local SQLite tables initialized.');
}

export { db };
