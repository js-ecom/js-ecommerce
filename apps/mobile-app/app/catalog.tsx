import React, { useMemo, useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  FlatList,
  TouchableOpacity,
  TextInput,
} from 'react-native';
import { useRouter } from 'expo-router';

export type ProductKind = 'PHYSICAL' | 'DIGITAL' | 'LIBRARY_TEMPLATE';

export interface MobileCatalogItem {
  id: string;
  storeId: string;
  title: string;
  kind: ProductKind;
  priceUsd: number;
  stock?: number;
}

const DEFAULT_CATALOG: MobileCatalogItem[] = [
  {
    id: 'prod_seed_01',
    storeId: 'js-hardware-store',
    title: 'Air-Gapped Hardware Wallet DevKit',
    kind: 'PHYSICAL',
    priceUsd: 129.0,
    stock: 45,
  },
  {
    id: 'prod_seed_02',
    storeId: 'js-hardware-store',
    title: 'Next.js 16 Multi-Tenant SaaS Starter',
    kind: 'LIBRARY_TEMPLATE',
    priceUsd: 99.0,
    stock: 999,
  },
  {
    id: 'prod_seed_03',
    storeId: 'js-hardware-store',
    title: 'Encrypted Vector Search Plugin',
    kind: 'DIGITAL',
    priceUsd: 29.0,
  },
];

export default function MobileCatalogScreen() {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedKind, setSelectedKind] = useState<'ALL' | ProductKind>('ALL');
  const [products] = useState<MobileCatalogItem[]>(DEFAULT_CATALOG);

  const filteredProducts = useMemo(() => {
    return products.filter((item) => {
      const matchesKind = selectedKind === 'ALL' || item.kind === selectedKind;
      const matchesQuery =
        !searchQuery.trim() ||
        item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.kind.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesKind && matchesQuery;
    });
  }, [products, selectedKind, searchQuery]);

  const handleSelectItem = (item: MobileCatalogItem) => {
    router.push({
      pathname: '/checkout',
      params: {
        productId: item.id,
        storeId: item.storeId,
        title: item.title,
        kind: item.kind,
        amount: String(item.priceUsd),
      },
    });
  };

  return (
    <View style={styles.container}>
      <Text style={styles.headerTitle}>Catalog &amp; Library Templates</Text>

      <TextInput
        value={searchQuery}
        onChangeText={setSearchQuery}
        placeholder="Search physical, digital, or templates..."
        placeholderTextColor="#94a3b8"
        style={styles.searchInput}
      />

      <View style={styles.filterRow}>
        {(['ALL', 'PHYSICAL', 'DIGITAL', 'LIBRARY_TEMPLATE'] as const).map((kind) => (
          <TouchableOpacity
            key={kind}
            style={[styles.filterChip, selectedKind === kind && styles.filterChipActive]}
            onPress={() => setSelectedKind(kind)}
          >
            <Text
              style={[
                styles.filterChipText,
                selectedKind === kind && styles.filterChipTextActive,
              ]}
            >
              {kind === 'LIBRARY_TEMPLATE' ? 'TEMPLATES' : kind}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <FlatList
        data={filteredProducts}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <Text style={styles.emptyText}>No matching products or templates found.</Text>
        }
        renderItem={({ item }) => (
          <View style={styles.card}>
            <View style={styles.cardInfo}>
              <Text style={styles.itemTitle}>{item.title}</Text>
              <Text style={styles.itemKind}>
                {item.kind}
                {typeof item.stock === 'number' && item.kind === 'PHYSICAL'
                  ? ` • ${item.stock} in stock`
                  : ''}
              </Text>
            </View>
            <View style={styles.cardRight}>
              <Text style={styles.itemPrice}>${item.priceUsd.toFixed(2)}</Text>
              <TouchableOpacity
                style={styles.buyButton}
                onPress={() => handleSelectItem(item)}
              >
                <Text style={styles.buyButtonText}>Buy Now</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc', padding: 16 },
  headerTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 12, color: '#0f172a' },
  searchInput: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
    color: '#0f172a',
    marginBottom: 12,
  },
  filterRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 },
  filterChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#e2e8f0',
  },
  filterChipActive: { backgroundColor: '#0f172a' },
  filterChipText: { fontSize: 11, fontWeight: '700', color: '#475569' },
  filterChipTextActive: { color: '#ffffff' },
  listContent: { paddingBottom: 24 },
  card: {
    backgroundColor: '#ffffff',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  cardInfo: { flex: 1, marginRight: 12 },
  itemTitle: { fontSize: 15, fontWeight: '600', color: '#0f172a' },
  itemKind: { fontSize: 11, color: '#64748b', marginTop: 4, textTransform: 'uppercase' },
  cardRight: { alignItems: 'flex-end' },
  itemPrice: { fontSize: 16, fontWeight: 'bold', color: '#0f172a', marginBottom: 8 },
  buyButton: { backgroundColor: '#0f172a', paddingVertical: 6, paddingHorizontal: 12, borderRadius: 6 },
  buyButtonText: { color: '#ffffff', fontSize: 12, fontWeight: '600' },
  emptyText: { textAlign: 'center', color: '#64748b', marginTop: 32, fontSize: 14 },
});
