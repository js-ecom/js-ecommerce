import { getLocalDb } from '../db/local-db';

export class SyncEngine {
  private isSyncing = false;
  private syncInterval: any = null;

  constructor(private readonly apiBaseUrl: string, private readonly storeId: string) {}

  start() {
    // Listen to browser / webview online/offline window events
    window.addEventListener('online', () => this.flushOfflineQueue());
    window.addEventListener('offline', () => console.log('📴 POS is currently offline. Operating on local SQLite.'));

    // Periodic background sync check every 30 seconds
    this.syncInterval = setInterval(() => {
      if (navigator.onLine) {
        this.flushOfflineQueue();
      }
    }, 30000);
  }

  stop() {
    if (this.syncInterval) clearInterval(this.syncInterval);
  }

  // Push local offline orders to NestJS API Gateway
  async flushOfflineQueue() {
    if (this.isSyncing || !navigator.onLine) return;
    this.isSyncing = true;

    try {
      const db = await getLocalDb();
      const unsyncedOrders: Array<{
        id: string;
        storeId: string;
        itemsJson: string;
        totalAmount: number;
        paymentRail: string;
        createdAt: string;
      }> = await db.select(
        `SELECT * FROM offline_orders WHERE synced = 0 LIMIT 20;`
      );

      if (unsyncedOrders.length === 0) {
        this.isSyncing = false;
        return;
      }

      console.log(`🔄 Syncing ${unsyncedOrders.length} offline transactions to cloud...`);

      for (const order of unsyncedOrders) {
        const response = await fetch(`${this.apiBaseUrl}/pos/sync-order`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            localOrderId: order.id,
            storeId: order.storeId,
            items: JSON.parse(order.itemsJson),
            totalAmount: order.totalAmount,
            paymentRail: order.paymentRail,
            createdAt: order.createdAt,
          }),
        });

        if (response.ok) {
          // Mark as successfully synced in local SQLite
          await db.execute(
            `UPDATE offline_orders SET synced = 1 WHERE id = ?;`,
            [order.id]
          );
        }
      }
      console.log('✅ Offline synchronization batch completed successfully.');
    } catch (error) {
      console.error('❌ Sync failed, will retry on next interval:', error);
    } finally {
      this.isSyncing = false;
    }
  }
}
