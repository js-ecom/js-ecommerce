import NetInfo from '@react-native-community/netinfo';
import { db, initMobileDatabase } from '../db/database';

export interface OfflineOrderItemInput {
  productId: string;
  quantity: number;
  price: number;
}

export interface SaveOfflineOrderInput {
  id: string;
  storeId: string;
  items: OfflineOrderItemInput[];
  totalAmount: number;
  paymentRail: string;
}

interface OfflineOrderRow {
  id: string;
  storeId: string;
  itemsJson: string;
  totalAmount: number;
  paymentRail: string;
  createdAt: string;
  synced: number;
}

export class MobileSyncEngine {
  private unsubscribeNetInfo: (() => void) | null = null;
  private isSyncing = false;

  constructor(
    private readonly apiBaseUrl: string = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:4000',
  ) {}

  start() {
    initMobileDatabase();

    if (this.unsubscribeNetInfo) {
      this.unsubscribeNetInfo();
    }

    this.unsubscribeNetInfo = NetInfo.addEventListener((state) => {
      const connected = Boolean(state.isConnected && state.isInternetReachable !== false);
      if (connected) {
        void this.flushOfflineQueue();
      }
    });

    void this.flushOfflineQueue();
  }

  stop() {
    if (this.unsubscribeNetInfo) {
      this.unsubscribeNetInfo();
      this.unsubscribeNetInfo = null;
    }
  }

  async saveOfflineOrder(order: SaveOfflineOrderInput): Promise<void> {
    initMobileDatabase();
    const createdAt = new Date().toISOString();
    const itemsJson = JSON.stringify(order.items);

    db.execute(
      `INSERT OR IGNORE INTO offline_orders (id, storeId, itemsJson, totalAmount, paymentRail, createdAt, synced)
       VALUES (?, ?, ?, ?, ?, ?, 0);`,
      [order.id, order.storeId, itemsJson, order.totalAmount, order.paymentRail, createdAt],
    );

    const netState = await NetInfo.fetch();
    const connected = Boolean(netState.isConnected && netState.isInternetReachable !== false);
    if (connected) {
      await this.flushOfflineQueue();
    }
  }

  async flushOfflineQueue(): Promise<number> {
    if (this.isSyncing) return 0;

    const netState = await NetInfo.fetch();
    const connected = Boolean(netState.isConnected && netState.isInternetReachable !== false);
    if (!connected) return 0;

    this.isSyncing = true;
    let syncedCount = 0;

    try {
      initMobileDatabase();
      const result = db.execute(`SELECT * FROM offline_orders WHERE synced = 0 LIMIT 20;`);
      const rows = (result.rows?._array || []) as OfflineOrderRow[];

      for (const row of rows) {
        const response = await fetch(`${this.apiBaseUrl}/pos/sync-order`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Store-Id': row.storeId,
          },
          body: JSON.stringify({
            localOrderId: row.id,
            storeId: row.storeId,
            items: JSON.parse(row.itemsJson),
            totalAmount: Number(row.totalAmount),
            paymentRail: row.paymentRail,
            createdAt: row.createdAt,
          }),
        });

        if (response.ok) {
          db.execute(`UPDATE offline_orders SET synced = 1 WHERE id = ?;`, [row.id]);
          syncedCount += 1;
        }
      }

      return syncedCount;
    } catch (error) {
      console.error('[MobileSyncEngine] Failed to flush offline queue:', error);
      return syncedCount;
    } finally {
      this.isSyncing = false;
    }
  }
}
