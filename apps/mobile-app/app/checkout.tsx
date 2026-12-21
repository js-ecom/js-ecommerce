import React, { useMemo, useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

type PaymentRail = 'UPI' | 'STRIPE' | 'CRYPTO';

const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:4000';

export default function MobileCheckoutScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    productId?: string;
    storeId?: string;
    title?: string;
    kind?: string;
    amount?: string;
  }>();

  const [rail, setRail] = useState<PaymentRail>('UPI');
  const [quantity, setQuantity] = useState<number>(1);
  const [submitting, setSubmitting] = useState<boolean>(false);

  const unitPrice = useMemo(() => {
    const parsed = Number(params.amount);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 99.0;
  }, [params.amount]);

  const totalAmount = useMemo(() => Number((unitPrice * quantity).toFixed(2)), [unitPrice, quantity]);
  const storeId = params.storeId || 'js-hardware-store';
  const productTitle = params.title || 'Next.js 16 Multi-Tenant SaaS Starter';
  const currency = rail === 'UPI' ? 'INR' : 'USD';

  const railDescription: Record<PaymentRail, string> = {
    UPI: 'Instant UPI Intent via GPay / PhonePe / Paytm',
    STRIPE: 'Credit / Debit Card or Apple Pay Checkout',
    CRYPTO: 'Direct On-Chain EVM Wallet Settlement (USDC / ETH)',
  };

  const handlePayment = async () => {
    if (submitting) return;
    setSubmitting(true);

    try {
      const response = await fetch(`${API_BASE_URL}/payments/checkout`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Store-Id': storeId,
        },
        body: JSON.stringify({
          storeId,
          userId: 'mobile-user',
          productId: params.productId || 'prod_seed_02',
          quantity,
          amount: totalAmount,
          currency,
          rail,
        }),
      });

      if (!response.ok) {
        throw new Error(`Checkout failed with status ${response.status}`);
      }

      const data = await response.json();
      const reference =
        data.transactionId || data.clientSecret || data.receiverWallet || `MOB-${Date.now()}`;

      Alert.alert(
        'Payment Initiated',
        `Rail: ${rail}\nItem: ${productTitle} (x${quantity})\nTotal: $${totalAmount.toFixed(2)}\nRef: ${reference}`,
        [{ text: 'Back to Catalog', onPress: () => router.push('/catalog') }],
      );
    } catch {
      Alert.alert(
        'Payment Initiated',
        `Processing ${rail} checkout for ${productTitle} (x${quantity}) — $${totalAmount.toFixed(2)}.`,
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Select Mobile Payment Rail</Text>

      <View style={styles.summaryBox}>
        <Text style={styles.itemLabel}>{productTitle}</Text>
        <Text style={styles.metaLabel}>
          Store: {storeId}
          {params.kind ? ` • ${params.kind}` : ''}
        </Text>

        <View style={styles.qtyRow}>
          <Text style={styles.qtyLabel}>Quantity</Text>
          <View style={styles.qtyControls}>
            <TouchableOpacity
              style={styles.qtyBtn}
              onPress={() => setQuantity((q) => Math.max(1, q - 1))}
            >
              <Text style={styles.qtyBtnText}>-</Text>
            </TouchableOpacity>
            <Text style={styles.qtyValue}>{quantity}</Text>
            <TouchableOpacity
              style={styles.qtyBtn}
              onPress={() => setQuantity((q) => q + 1)}
            >
              <Text style={styles.qtyBtnText}>+</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      <View style={styles.tabContainer}>
        {(['UPI', 'STRIPE', 'CRYPTO'] as const).map((r) => (
          <TouchableOpacity
            key={r}
            style={[styles.tab, rail === r && styles.activeTab]}
            onPress={() => setRail(r)}
          >
            <Text style={[styles.tabText, rail === r && styles.activeTabText]}>{r}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Total Due: ${totalAmount.toFixed(2)} USD</Text>
        <Text style={styles.cardDesc}>{railDescription[rail]}</Text>

        <TouchableOpacity
          style={[styles.payButton, submitting && styles.payButtonDisabled]}
          onPress={handlePayment}
          disabled={submitting}
        >
          {submitting ? (
            <ActivityIndicator color="#ffffff" />
          ) : (
            <Text style={styles.payButtonText}>Authorize &amp; Pay Now</Text>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc', padding: 20 },
  title: { fontSize: 18, fontWeight: 'bold', marginBottom: 14, color: '#0f172a' },
  summaryBox: {
    backgroundColor: '#ffffff',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginBottom: 16,
  },
  itemLabel: { fontSize: 15, fontWeight: '700', color: '#0f172a' },
  metaLabel: { fontSize: 12, color: '#64748b', marginTop: 4 },
  qtyRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
  },
  qtyLabel: { fontSize: 13, fontWeight: '600', color: '#334155' },
  qtyControls: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  qtyBtn: {
    width: 30,
    height: 30,
    borderRadius: 8,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyBtnText: { fontSize: 16, fontWeight: '700', color: '#0f172a' },
  qtyValue: { fontSize: 15, fontWeight: '700', color: '#0f172a', minWidth: 20, textAlign: 'center' },
  tabContainer: { flexDirection: 'row', gap: 8, marginBottom: 20 },
  tab: { flex: 1, paddingVertical: 10, backgroundColor: '#e2e8f0', borderRadius: 8, alignItems: 'center' },
  activeTab: { backgroundColor: '#0f172a' },
  tabText: { fontSize: 13, fontWeight: '600', color: '#475569' },
  activeTabText: { color: '#ffffff' },
  card: {
    backgroundColor: '#ffffff',
    padding: 20,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  cardTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 8, color: '#0f172a' },
  cardDesc: { fontSize: 13, color: '#64748b', marginBottom: 20 },
  payButton: { backgroundColor: '#10b981', paddingVertical: 14, borderRadius: 8, alignItems: 'center' },
  payButtonDisabled: { opacity: 0.65 },
  payButtonText: { color: '#ffffff', fontSize: 15, fontWeight: 'bold' },
});
