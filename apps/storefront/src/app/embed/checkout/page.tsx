import React from 'react';
import { ProductCheckoutEmbed, EmbedProduct } from '@jsecommerce/ui';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

interface EmbedPageProps {
  searchParams: Promise<{ storeId?: string; productId?: string }>;
}

async function fetchProduct(storeId: string, productId: string): Promise<EmbedProduct | null> {
  try {
    const res = await fetch(
      `${API_BASE_URL}/catalog/products/${encodeURIComponent(productId)}?storeId=${encodeURIComponent(storeId)}`,
      { cache: 'no-store' }
    );
    if (!res.ok) return null;
    return res.json();
  } catch {
    return null;
  }
}

export default async function EmbedCheckoutPage({ searchParams }: EmbedPageProps) {
  const { storeId = 'js-hardware-store', productId = 'prod_seed_01' } = await searchParams;

  const product = (await fetchProduct(storeId, productId)) || {
    id: productId,
    storeId,
    title: 'Air-Gapped Hardware Wallet DevKit',
    description: 'ESP32-S3 cold storage signer with ATECC608A secure element.',
    price: 129.0,
    currency: 'USD',
  };

  return (
    <div style={{ padding: '8px', background: 'transparent' }}>
      <ProductCheckoutEmbed product={product} apiBaseUrl={API_BASE_URL} />
    </div>
  );
}
