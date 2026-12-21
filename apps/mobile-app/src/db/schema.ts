export interface LocalProductRow {
  id: string;
  storeId: string;
  title: string;
  price: number;
  stock: number;
}

export interface OfflineOrderItemPayload {
  productId: string;
  quantity: number;
  price: number;
}

export interface OfflineOrderRow {
  id: string;
  storeId: string;
  itemsJson: string;
  totalAmount: number;
  paymentRail: string;
  createdAt: string;
  synced: number;
}

export const CREATE_LOCAL_PRODUCTS_TABLE_SQL = `
  CREATE TABLE IF NOT EXISTS local_products (
    id TEXT PRIMARY KEY,
    storeId TEXT NOT NULL,
    title TEXT NOT NULL,
    price REAL NOT NULL,
    stock INTEGER NOT NULL DEFAULT 0
  );
`;

export const CREATE_OFFLINE_ORDERS_TABLE_SQL = `
  CREATE TABLE IF NOT EXISTS offline_orders (
    id TEXT PRIMARY KEY,
    storeId TEXT NOT NULL,
    itemsJson TEXT NOT NULL,
    totalAmount REAL NOT NULL,
    paymentRail TEXT NOT NULL,
    createdAt TEXT NOT NULL,
    synced INTEGER NOT NULL DEFAULT 0
  );
`;

export const INITIAL_SQLITE_TABLES: string[] = [
  CREATE_LOCAL_PRODUCTS_TABLE_SQL,
  CREATE_OFFLINE_ORDERS_TABLE_SQL,
];
