import NetInfo from '@react-native-community/netinfo';
import { db } from '../db/database';

export class MobileSyncEngine {
  private unsubscribeNetInfo: (() => void) | null = null;
  private isSyncing = false;

  constructor(private readonly apiBaseUrl: string) {}

  start() {
    // Listen to real-time network connectivity changes
    this.unsubscribeNetInfo = NetInfo.addEventListener((state) => {
      if (state.isConnected && state.isInternetReachable) {
        console.log('🌐 Mobile network restored. Flushing offline orders queue...');
        this.flushOfflineQueue();
      } else {
        console.log('📴 Mobile device is offline. Saving transactions locally.');
      }
    });
  }

  stop() {
    if (this.unsubscribeNetInfo) {
      this.unsubscribeNetInfo();
    }
  }

  // Save order locally if offline
  async saveOfflineOrder(order: {
    id: string;
    storeId: string;
    items: Array<{ productId: string; quantity: number; price: number }>;
    totalAmount: number;
    paymentRail: string;
  }) {
    const createdAt = new Date().toISOString();
    const itemsJson = JSON.stringify(order.items);

    db.execute(
      `INSERT INTO offline_orders (id, storeId, itemsJson, totalAmount, paymentRail, createdAt, synced) VALUES (?, ?, ?, ?, ?, ?, 0);`,
      [order.id, order.storeId, itemsJson, order.totalAmount, order.paymentRail, createdAt]
    );

    console.log(`📦 Order ${order.id} saved to local SQLite queue.`);
    
    // Attempt immediate sync if online
    const netState = await NetInfo.fetch();
    if (netState.isConnected) {
      this.flushOfflineQueue();
    }
  }

  // Sync queued offline orders to NestJS API Gateway
  async flushOfflineQueue() {
    if (this.isSyncing) return;
    this.isSyncing = true;

    try {
      const results = db.execute(`SELECT * FROM offline_orders WHERE synced = 0 LIMIT 10;`);
      const rows = results.rows?._array || [];

      if (rows.length === 0) {
        this.isSyncing = false;
        return;
      }

      console.log(`🔄 Syncing ${rows.length} mobile offline orders to cloud API...`);

      for (const row of rows) {
        const response = await fetch(`${this.apiBaseUrl}/pos/sync-order`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            localOrderId: row.id,
            storeId: row.storeId,
            items: JSON.parse(row.itemsJson),
            totalAmount: row.totalAmount,
            paymentRail: row.paymentRail,
            createdAt: row.createdAt,
          }),
        });

        if (response.ok) {
          db.execute(`UPDATE offline_orders SET synced = 1 WHERE id = ?;`, [row.id]);
        }
      }
      console.log('✅ Mobile offline order batch successfully reconciled.');
    } catch (error) {
      console.error('❌ Mobile sync failed:', error);
    } finally {
      this.isSyncing = false;
    }
  }
}
