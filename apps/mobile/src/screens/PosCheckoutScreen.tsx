import React, { useEffect, useState, useMemo } from 'react';
import {
  SafeAreaView,
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from 'react-native';
import NetInfo from '@react-native-community/netinfo';
import { db, initMobileDatabase } from '../db/database';
import { MobileSyncEngine } from '../services/mobile-sync';

type PaymentRail = 'STRIPE' | 'UPI' | 'CRYPTO';

interface LocalProduct {
  id: string;
  storeId: string;
  title: string;
  price: number;
  stock: number;
}

interface CartItem extends LocalProduct {
  quantity: number;
}

const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:4000';
const ACTIVE_STORE_ID = 'js-hardware-s3-store';

export function PosCheckoutScreen() {
  const [products, setProducts] = useState<LocalProduct[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [selectedRail, setSelectedRail] = useState<PaymentRail>('UPI');
  const [isOnline, setIsOnline] = useState<boolean>(true);
  const [pendingSyncCount, setPendingSyncCount] = useState<number>(0);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);

  const syncEngine = useMemo(() => new MobileSyncEngine(API_BASE_URL), []);

  // Initialize local SQLite DB, network listener, and product catalog
  useEffect(() => {
    initMobileDatabase();
    syncEngine.start();
    loadLocalProducts();
    refreshPendingCount();

    const unsubscribe = NetInfo.addEventListener((state) => {
      const connected = Boolean(state.isConnected && state.isInternetReachable !== false);
      setIsOnline(connected);
      if (connected) {
        syncEngine.flushOfflineQueue().then(refreshPendingCount);
      }
    });

    return () => {
      unsubscribe();
      syncEngine.stop();
    };
  }, [syncEngine]);

  const loadLocalProducts = () => {
    const res = db.execute(`SELECT * FROM local_products WHERE storeId = ?;`, [ACTIVE_STORE_ID]);
    const rows = (res.rows?._array || []) as LocalProduct[];
    setProducts(rows);
  };

  const refreshPendingCount = () => {
    const res = db.execute(`SELECT COUNT(*) as count FROM offline_orders WHERE synced = 0;`);
    const count = res.rows?._array?.[0]?.count ?? 0;
    setPendingSyncCount(count);
  };

  const addToCart = (product: LocalProduct) => {
    if (product.stock <= 0) {
      Alert.alert('Out of Stock', `${product.title} has no remaining inventory.`);
      return;
    }

    setCart((prev) => {
      const existing = prev.find((item) => item.id === product.id);
      if (existing) {
        if (existing.quantity >= product.stock) return prev;
        return prev.map((item) =>
          item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [...prev, { ...product, quantity: 1 }];
    });
  };

  const updateQuantity = (productId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.id === productId ? { ...item, quantity: item.quantity + delta } : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const totalAmount = useMemo(
    () => cart.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [cart]
  );

  const handleCheckout = async () => {
    if (cart.length === 0 || isProcessing) return;
    setIsProcessing(true);

    const localOrderId = `mob_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

    try {
      // 1. Optimistically decrement local SQLite inventory
      for (const item of cart) {
        db.execute(`UPDATE local_products SET stock = MAX(0, stock - ?) WHERE id = ?;`, [
          item.quantity,
          item.id,
        ]);
      }

      // 2. Save to SQLite offline_orders queue & flush immediately if online
      await syncEngine.saveOfflineOrder({
        id: localOrderId,
        storeId: ACTIVE_STORE_ID,
        items: cart.map((item) => ({
          productId: item.id,
          quantity: item.quantity,
          price: item.price,
        })),
        totalAmount,
        paymentRail: selectedRail,
      });

      // 3. Refresh local UI state
      setCart([]);
      loadLocalProducts();
      refreshPendingCount();

      Alert.alert(
        isOnline ? 'Order Completed & Synced' : 'Saved Offline',
        isOnline
          ? `Order ${localOrderId} processed via ${selectedRail}.`
          : `No internet detected. Order ${localOrderId} queued in SQLite and will auto-sync when online.`
      );
    } catch (err) {
      Alert.alert('Checkout Error', 'Could not record transaction locally.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleManualSync = async () => {
    if (!isOnline) {
      Alert.alert('Offline', 'Reconnect to the internet to flush queued orders.');
      return;
    }
    await syncEngine.flushOfflineQueue();
    refreshPendingCount();
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Top Status Bar */}
      <View style={styles.header}>
        <View>
          <Text style={styles.storeTitle}>OmniCommerce POS</Text>
          <Text style={styles.storeSubtitle}>{ACTIVE_STORE_ID}</Text>
        </View>

        <View style={styles.statusRow}>
          {pendingSyncCount > 0 && (
            <TouchableOpacity style={styles.syncBadge} onPress={handleManualSync}>
              <Text style={styles.syncBadgeText}>↻ {pendingSyncCount} Queued</Text>
            </TouchableOpacity>
          )}
          <View style={[styles.statusPill, isOnline ? styles.onlinePill : styles.offlinePill]}>
            <Text style={styles.statusText}>{isOnline ? 'ONLINE' : 'OFFLINE'}</Text>
          </View>
        </View>
      </View>

      {/* Cached Product Grid */}
      <Text style={styles.sectionLabel}>Cached Catalog ({products.length})</Text>
      <FlatList
        data={products}
        keyExtractor={(item) => item.id}
        numColumns={2}
        columnWrapperStyle={styles.gridRow}
        contentContainerStyle={styles.gridContainer}
        ListEmptyComponent={
          <Text style={styles.emptyText}>No cached products found in local SQLite.</Text>
        }
        renderItem={({ item }) => (
          <TouchableOpacity
            style={[styles.productCard, item.stock === 0 && styles.disabledCard]}
            onPress={() => addToCart(item)}
            disabled={item.stock === 0}
          >
            <Text style={styles.productTitle} numberOfLines={2}>
              {item.title}
            </Text>
            <View style={styles.productMeta}>
              <Text style={styles.productPrice}>${item.price.toFixed(2)}</Text>
              <Text style={styles.productStock}>{item.stock} left</Text>
            </View>
          </TouchableOpacity>
        )}
      />

      {/* Active Cart & Multi-Rail Checkout Drawer */}
      <View style={styles.checkoutDrawer}>
        <Text style={styles.sectionLabel}>Active Cart ({cart.length})</Text>

        {cart.map((item) => (
          <View key={item.id} style={styles.cartRow}>
            <Text style={styles.cartItemTitle} numberOfLines={1}>
              {item.title}
            </Text>
            <View style={styles.qtyControls}>
              <TouchableOpacity
                style={styles.qtyBtn}
                onPress={() => updateQuantity(item.id, -1)}
              >
                <Text style={styles.qtyBtnText}>-</Text>
              </TouchableOpacity>
              <Text style={styles.qtyValue}>{item.quantity}</Text>
              <TouchableOpacity
                style={styles.qtyBtn}
                onPress={() => updateQuantity(item.id, 1)}
              >
                <Text style={styles.qtyBtnText}>+</Text>
              </TouchableOpacity>
            </View>
            <Text style={styles.cartItemTotal}>
              ${(item.price * item.quantity).toFixed(2)}
            </Text>
          </View>
        ))}

        {/* Payment Rail Selector */}
        <View style={styles.railSelector}>
          {(['UPI', 'STRIPE', 'CRYPTO'] as PaymentRail[]).map((rail) => (
            <TouchableOpacity
              key={rail}
              style={[styles.railBtn, selectedRail === rail && styles.railBtnActive]}
              onPress={() => setSelectedRail(rail)}
            >
              <Text
                style={[
                  styles.railBtnText,
                  selectedRail === rail && styles.railBtnTextActive,
                ]}
              >
                {rail}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Charge Button */}
        <TouchableOpacity
          style={[
            styles.chargeBtn,
            (cart.length === 0 || isProcessing) && styles.chargeBtnDisabled,
          ]}
          onPress={handleCheckout}
          disabled={cart.length === 0 || isProcessing}
        >
          {isProcessing ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.chargeBtnText}>
              {isOnline ? 'Charge' : 'Queue Offline Order'} • ${totalAmount.toFixed(2)}
            </Text>
          )}
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  storeTitle: { fontSize: 18, fontWeight: '700', color: '#0F172A' },
  storeSubtitle: { fontSize: 12, color: '#64748B', marginTop: 2 },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  syncBadge: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  syncBadgeText: { fontSize: 12, fontWeight: '600', color: '#92400E' },
  statusPill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  onlinePill: { backgroundColor: '#DCFCE7' },
  offlinePill: { backgroundColor: '#FEE2E2' },
  statusText: { fontSize: 11, fontWeight: '700', color: '#0F172A' },
  sectionLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: '#475569',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 8,
  },
  gridContainer: { paddingHorizontal: 12, paddingBottom: 16 },
  gridRow: { justifyContent: 'space-between', marginBottom: 10 },
  productCard: {
    width: '48.5%',
    backgroundColor: '#FFFFFF',
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    justifyContent: 'space-between',
    minHeight: 100,
  },
  disabledCard: { opacity: 0.45 },
  productTitle: { fontSize: 14, fontWeight: '600', color: '#1E293B' },
  productMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
  },
  productPrice: { fontSize: 15, fontWeight: '700', color: '#0F172A' },
  productStock: { fontSize: 12, color: '#64748B' },
  emptyText: { textAlign: 'center', color: '#94A3B8', marginTop: 32 },
  checkoutDrawer: {
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    paddingBottom: 20,
  },
  cartRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 6,
  },
  cartItemTitle: { flex: 1, fontSize: 14, color: '#1E293B', marginRight: 8 },
  qtyControls: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  qtyBtn: {
    width: 28,
    height: 28,
    borderRadius: 6,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyBtnText: { fontSize: 16, fontWeight: '700', color: '#0F172A' },
  qtyValue: { fontSize: 14, fontWeight: '600', minWidth: 16, textAlign: 'center' },
  cartItemTotal: { width: 70, textAlign: 'right', fontSize: 14, fontWeight: '600' },
  railSelector: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 16,
    marginTop: 12,
  },
  railBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    alignItems: 'center',
  },
  railBtnActive: { backgroundColor: '#0F172A', borderColor: '#0F172A' },
  railBtnText: { fontSize: 12, fontWeight: '700', color: '#475569' },
  railBtnTextActive: { color: '#FFFFFF' },
  chargeBtn: {
    marginHorizontal: 16,
    marginTop: 14,
    backgroundColor: '#2563EB',
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
  },
  chargeBtnDisabled: { backgroundColor: '#94A3B8' },
  chargeBtnText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
});
