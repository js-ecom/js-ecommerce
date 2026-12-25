'use client';

import React, { useMemo, useState } from 'react';
import { PluginHost } from '@/components/PluginHost';

interface CheckoutProps {
  storeId: string;
  cartTotalUsd: number;
  piUsdRate?: number; // e.g., configured PI/USD rate
}

export default function CheckoutView({
  storeId,
  cartTotalUsd,
  piUsdRate = 1,
}: CheckoutProps) {
  const [orderId] = useState<string>(() => `ord_${Date.now()}`);

  const amountPi = useMemo(() => {
    if (!piUsdRate || piUsdRate <= 0) return 0;
    return Number(((Number(cartTotalUsd) || 0) / piUsdRate).toFixed(4));
  }, [cartTotalUsd, piUsdRate]);

  return (
    <div className="max-w-xl mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between border-b pb-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Checkout</h1>
          <p className="text-xs text-slate-500 font-mono">Order: {orderId}</p>
        </div>
        <div className="text-right">
          <div className="text-sm font-semibold text-slate-900">${(Number(cartTotalUsd) || 0).toFixed(2)}</div>
          <div className="text-xs font-medium text-amber-700">{amountPi} PI</div>
        </div>
      </div>

      <PluginHost
        slot="storefront.checkout.payment_methods"
        storeId={storeId}
        orderId={orderId}
        amountPi={amountPi}
        memo={`Order ${orderId} (${storeId})`}
      />
    </div>
  );
}
