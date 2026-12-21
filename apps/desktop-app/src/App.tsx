import { useEffect, useState } from 'react';
import { invoke } from '@tauri-apps/api/core';
import Database from '@tauri-apps/plugin-sql';
import { Monitor, ShoppingBag, RefreshCw, Printer, ShieldCheck } from 'lucide-react';

interface SystemInfo {
  os: string;
  arch: string;
  app_version: string;
}

export default function App() {
  const [sysInfo, setSysInfo] = useState<SystemInfo | null>(null);
  const [activeMode, setActiveMode] = useState<'POS' | 'ADMIN' | 'STOREFRONT'>('POS');
  const [selectedStore, setSelectedStore] = useState('fashionstore.local');
  const [offlineQueueCount, setOfflineQueueCount] = useState(0);
  const [receiptOutput, setReceiptOutput] = useState<string | null>(null);

  // Quick POS Cart State
  const [cartTotal, setCartTotal] = useState(149.0);
  const [rail, setRail] = useState<'UPI' | 'CARD' | 'CRYPTO'>('UPI');

  useEffect(() => {
    // 1. Fetch native OS info from Rust backend
    invoke<SystemInfo>('get_system_diagnostics').then(setSysInfo);

    // 2. Initialize local SQLite database for offline POS resilience
    async function initOfflineDb() {
      const db = await Database.load('sqlite:jsecommerce_pos.db');
      await db.execute(`
        CREATE TABLE IF NOT EXISTS offline_orders (
          id TEXT PRIMARY KEY,
          store_domain TEXT,
          payment_rail TEXT,
          total_amount REAL,
          currency TEXT,
          synced INTEGER DEFAULT 0
        )
      `);
      const rows = await db.select<Array<{ count: number }>>(
        'SELECT COUNT(*) as count FROM offline_orders WHERE synced = 0'
      );
      setOfflineQueueCount(rows[0]?.count ?? 0);
    }

    initOfflineDb();
  }, []);

  const handleCompletePosOrder = async () => {
    const orderPayload = {
      local_id: `POS-${Date.now()}`,
      store_domain: selectedStore,
      payment_rail: rail,
      total_amount: cartTotal,
      currency: 'USD',
      items_json: JSON.stringify([{ sku: 'SKU-01', qty: 1, price: cartTotal }]),
    };

    // Save locally to SQLite first (works offline)
    const db = await Database.load('sqlite:jsecommerce_pos.db');
    await db.execute(
      'INSERT INTO offline_orders (id, store_domain, payment_rail, total_amount, currency, synced) VALUES ($1, $2, $3, $4, $5, 0)',
      [orderPayload.local_id, orderPayload.store_domain, orderPayload.payment_rail, orderPayload.total_amount, 'USD']
    );
    setOfflineQueueCount((c) => c + 1);

    // Format thermal receipt via Rust native command
    const formattedReceipt = await invoke<string>('format_thermal_receipt', { order: orderPayload });
    setReceiptOutput(formattedReceipt);
  };

  const handleSyncToCloud = async () => {
    const db = await Database.load('sqlite:jsecommerce_pos.db');
    const unsynced = await db.select<any[]>('SELECT * FROM offline_orders WHERE synced = 0');

    for (const order of unsynced) {
      await fetch('http://localhost:4000/orders/pos-sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(order),
      });
      await db.execute('UPDATE offline_orders SET synced = 1 WHERE id = $1', [order.id]);
    }
    setOfflineQueueCount(0);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white flex flex-col">
      {/* Top Native Desktop Title/Control Bar */}
      <header className="h-14 bg-slate-900 border-b border-slate-800 px-6 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <span className="font-bold tracking-tight flex items-center gap-2">
            <Monitor className="w-5 h-5 text-emerald-400" />
            JSEcommerce Multi-OS Terminal
          </span>

          <select
            value={selectedStore}
            onChange={(e) => setSelectedStore(e.target.value)}
            className="bg-slate-800 border border-slate-700 rounded px-3 py-1 text-xs font-mono"
          >
            <option value="fashionstore.local">fashionstore.local</option>
            <option value="digitalassets.local">digitalassets.local</option>
          </select>
        </div>

        <div className="flex items-center gap-2">
          {(['POS', 'ADMIN', 'STOREFRONT'] as const).map((mode) => (
            <button
              key={mode}
              onClick={() => setActiveMode(mode)}
              className={`px-3 py-1.5 rounded text-xs font-semibold transition ${
                activeMode === mode ? 'bg-emerald-600 text-white' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              {mode}
            </button>
          ))}

          <button
            onClick={handleSyncToCloud}
            className="ml-4 flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-500 px-3 py-1.5 rounded text-xs font-semibold"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Sync Queue ({offlineQueueCount})
          </button>
        </div>
      </header>

      {/* Main Workspace Area */}
      <main className="flex-1 flex">
        {activeMode === 'POS' && (
          <div className="flex-1 p-8 grid grid-cols-2 gap-8 max-w-5xl mx-auto items-start">
            <div className="bg-slate-900 border border-slate-800 p-6 rounded-xl space-y-5">
              <h2 className="text-lg font-bold flex items-center gap-2">
                <ShoppingBag className="w-5 h-5 text-emerald-400" />
                In-Store POS Checkout ({selectedStore})
              </h2>

              <div>
                <label className="block text-xs text-slate-400 mb-1">Order Amount (USD)</label>
                <input
                  type="number"
                  value={cartTotal}
                  onChange={(e) => setCartTotal(Number(e.target.value))}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg p-3 font-mono text-lg"
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                {(['UPI', 'CARD', 'CRYPTO'] as const).map((r) => (
                  <button
                    key={r}
                    onClick={() => setRail(r)}
                    className={`py-2.5 rounded-lg text-xs font-bold border ${
                      rail === r ? 'bg-white text-slate-950 border-white' : 'border-slate-700 text-slate-300'
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>

              <button
                onClick={handleCompletePosOrder}
                className="w-full bg-emerald-600 hover:bg-emerald-500 py-3 rounded-lg font-bold text-sm"
              >
                Charge & Print Thermal Receipt
              </button>
            </div>

            {/* Thermal Receipt Preview */}
            <div className="bg-slate-900 border border-slate-800 p-6 rounded-xl space-y-3">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span className="flex items-center gap-1.5">
                  <Printer className="w-4 h-4" /> ESC/POS Receipt Output
                </span>
                {sysInfo && (
                  <span className="font-mono">
                    OS: {sysInfo.os} ({sysInfo.arch})
                  </span>
                )}
              </div>
              <pre className="bg-black text-emerald-400 p-4 rounded-lg font-mono text-xs whitespace-pre-wrap min-h-48">
                {receiptOutput || 'Awaiting POS transaction...'}
              </pre>
            </div>
          </div>
        )}

        {activeMode === 'ADMIN' && (
          <iframe src="http://localhost:3001" className="w-full h-full border-0 bg-white" title="Admin Dashboard" />
        )}

        {activeMode === 'STOREFRONT' && (
          <iframe
            src={`http://${selectedStore}:3000`}
            className="w-full h-full border-0 bg-white"
            title="Live Storefront"
          />
        )}
      </main>

      {/* Bottom OS Status Bar */}
      <footer className="h-8 bg-slate-900 border-t border-slate-800 px-6 flex items-center justify-between text-xs text-slate-400">
        <span className="flex items-center gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" /> Hardware SQLite Offline Storage Ready
        </span>
        <span className="font-mono">Tauri v2 Native Runtime • v{sysInfo?.app_version || '1.0.0'}</span>
      </footer>
    </div>
  );
}
