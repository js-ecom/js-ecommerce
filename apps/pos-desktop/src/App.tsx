import React, { useEffect, useState, useMemo } from 'react';
import { getLocalDb } from './db/local-db';
import { SyncEngine } from './services/sync-engine';

interface Product {
  id: string;
  title: string;
  price: number;
  stock: number;
  barcode?: string;
}

interface CartItem extends Product {
  quantity: number;
}

const API_BASE_URL = 'http://localhost:4000';
const ACTIVE_STORE_ID = 'js-hardware-s3-store';

export function App() {
  const [products, setProducts] = useState<Product[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [paymentRail, setPaymentRail] = useState<'UPI' | 'STRIPE' | 'CRYPTO'>('UPI');
  const [isOnline, setIsOnline] = useState<boolean>(navigator.onLine);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);

  const syncEngine = useMemo(
    () => new SyncEngine(API_BASE_URL, ACTIVE_STORE_ID),
    []
  );

  // Initialize SQLite cache, background sync engine, and network listeners
  useEffect(() => {
    async function init() {
      try {
        const db = await getLocalDb();

        // Seed sample offline catalog if empty
        const countRes: Array<{ count: number }> = await db.select(
          `SELECT COUNT(*) as count FROM local_products;`
        );
        if (countRes[0].count === 0) {
          await db.execute(
            `INSERT INTO local_products (id, title, price, stock, barcode) VALUES 
            ('prod_seed_01', 'Air-Gapped Hardware Wallet DevKit', 129.00, 45, '8901234567891'),
            ('prod_seed_02', 'Next.js 16 Multi-Tenant SaaS Starter', 99.00, 999, '8901234567892'),
            ('prod_seed_03', 'Minimalist UI Figma Design System', 29.00, 500, '8901234567893');`
          );
        }

        // Load cached products into state
        const rows: Product[] = await db.select(`SELECT * FROM local_products;`);
        setProducts(rows);
      } catch (err) {
        console.error('Failed to initialize SQLite local catalog:', err);
      }
    }

    init();
    syncEngine.start();

    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      syncEngine.stop();
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [syncEngine]);

  const addToCart = (product: Product) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [...prev, { ...product, quantity: 1 }];
    });
  };

  const totalAmount = useMemo(
    () => cart.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [cart]
  );

  const handleCheckout = async () => {
    if (cart.length === 0 || isProcessing) return;
    setIsProcessing(true);

    const localOrderId = `pos_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

    try {
      const db = await getLocalDb();

      // 1. Save order to offline queue in SQLite
      await db.execute(
        `INSERT INTO offline_orders (id, storeId, itemsJson, totalAmount, paymentRail, createdAt, synced) VALUES (?, ?, ?, ?, ?, ?, 0);`,
        [
          localOrderId,
          ACTIVE_STORE_ID,
          JSON.stringify(
            cart.map((i) => ({ productId: i.id, quantity: i.quantity, price: i.price }))
          ),
          totalAmount,
          paymentRail,
          new Date().toISOString(),
        ]
      );

      // 2. Decrement local stock
      for (const item of cart) {
        await db.execute(
          `UPDATE local_products SET stock = MAX(0, stock - ?) WHERE id = ?;`,
          [item.quantity, item.id]
        );
      }

      // 3. Refresh product catalog state
      const updatedRows: Product[] = await db.select(`SELECT * FROM local_products;`);
      setProducts(updatedRows);
      setCart([]);

      alert(
        isOnline
          ? `Order ${localOrderId} completed and synced via ${paymentRail}!`
          : `Offline mode: Order ${localOrderId} saved to SQLite queue and will sync upon reconnection.`
      );

      // Trigger background sync flush if online
      if (isOnline) {
        syncEngine.flushOfflineQueue();
      }
    } catch (err) {
      console.error('Checkout failed:', err);
      alert('Failed to process transaction locally.');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div style={{ display: 'flex', height: '100vh', fontFamily: 'system-ui, sans-serif', background: '#F8FAFC' }}>
      {/* Left Pane: Product Catalog */}
      <div style={{ flex: 2, padding: '24px', borderRight: '1px solid #E2E8F0', overflowY: 'auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <h1 style={{ fontSize: '22px', fontWeight: 800, color: '#0F172A', margin: 0 }}>
            OmniCommerce Desktop POS
          </h1>
          <span
            style={{
              padding: '6px 12px',
              borderRadius: '9999px',
              fontSize: '12px',
              fontWeight: 700,
              backgroundColor: isOnline ? '#DCFCE7' : '#FEE2E2',
              color: isOnline ? '#166534' : '#991B1B',
            }}
          >
            {isOnline ? '🟢 Online (Cloud Synced)' : '🔴 Offline (Local SQLite)'}
          </span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '16px' }}>
          {products.map((product) => (
            <div
              key={product.id}
              onClick={() => product.stock > 0 && addToCart(product)}
              style={{
                background: '#FFFFFF',
                borderRadius: '12px',
                padding: '16px',
                border: '1px solid #E2E8F0',
                cursor: product.stock > 0 ? 'pointer' : 'not-allowed',
                opacity: product.stock > 0 ? 1 : 0.5,
              }}
            >
              <h3 style={{ fontSize: '15px', fontWeight: 600, color: '#1E293B', margin: '0 0 8px 0' }}>
                {product.title}
              </h3>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '16px', fontWeight: 700, color: '#0F172A' }}>
                  ${product.price.toFixed(2)}
                </span>
                <span style={{ fontSize: '12px', color: '#64748B' }}>{product.stock} in stock</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Right Pane: Active Cart & Checkout */}
      <div style={{ flex: 1, background: '#FFFFFF', padding: '24px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
        <div>
          <h2 style={{ fontSize: '18px', fontWeight: 700, color: '#0F172A', marginTop: 0, borderBottom: '1px solid #E2E8F0', paddingBottom: '12px' }}>
            Current Register Cart
          </h2>

          <div style={{ maxHeight: '350px', overflowY: 'auto', margin: '12px 0' }}>
            {cart.length === 0 ? (
              <p style={{ color: '#94A3B8', textAlign: 'center', marginTop: '40px' }}>Cart is empty. Click products to add.</p>
            ) : (
              cart.map((item) => (
                <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: '1px solid #F1F5F9' }}>
                  <div>
                    <div style={{ fontSize: '14px', fontWeight: 600, color: '#1E293B' }}>{item.title}</div>
                    <div style={{ fontSize: '12px', color: '#64748B' }}>Qty: {item.quantity} × ${item.price.toFixed(2)}</div>
                  </div>
                  <div style={{ fontSize: '14px', fontWeight: 700, color: '#0F172A' }}>
                    ${(item.price * item.quantity).toFixed(2)}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div>
          {/* Payment Rail Selector */}
          <div style={{ marginBottom: '16px' }}>
            <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#475569', marginBottom: '8px' }}>
              PAYMENT RAIL
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
              {(['UPI', 'STRIPE', 'CRYPTO'] as const).map((rail) => (
                <button
                  key={rail}
                  onClick={() => setPaymentRail(rail)}
                  style={{
                    padding: '10px',
                    borderRadius: '8px',
                    border: paymentRail === rail ? '2px solid #2563EB' : '1px solid #CBD5E1',
                    background: paymentRail === rail ? '#EFF6FF' : '#F8FAFC',
                    color: paymentRail === rail ? '#1D4ED8' : '#334155',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {rail}
                </button>
              ))}
            </div>
          </div>

          {/* Total & Charge Button */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', borderTop: '1px solid #E2E8F0', paddingTop: '16px' }}>
            <span style={{ fontSize: '16px', fontWeight: 600, color: '#475569' }}>Total Due</span>
            <span style={{ fontSize: '24px', fontWeight: 800, color: '#0F172A' }}>${totalAmount.toFixed(2)}</span>
          </div>

          <button
            onClick={handleCheckout}
            disabled={cart.length === 0 || isProcessing}
            style={{
              width: '100%',
              padding: '14px',
              borderRadius: '10px',
              border: 'none',
              background: cart.length === 0 || isProcessing ? '#94A3B8' : '#2563EB',
              color: '#FFFFFF',
              fontSize: '16px',
              fontWeight: 700,
              cursor: cart.length === 0 || isProcessing ? 'not-allowed' : 'pointer',
            }}
          >
            {isProcessing ? 'Processing Transaction...' : `Charge $${totalAmount.toFixed(2)}`}
          </button>
        </div>
      </div>
    </div>
  );
}

export default App;
