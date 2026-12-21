// apps/storefront/src/components/PiMainnetCheckout.tsx
'use client';

import React, { useState } from 'react';
import {
  authenticatePiMainnetUser,
  startPiMainnetPayment,
} from '@jsecommerce/extension-sdk';

interface PiMainnetCheckoutProps {
  apiBaseUrl?: string;
  storeId: string;
  orderId: string;
  amountPi: number;
  memo: string;
  onPaymentComplete?: (txid: string) => void;
}

export function PiMainnetCheckout({
  apiBaseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000',
  storeId,
  orderId,
  amountPi,
  memo,
  onPaymentComplete,
}: PiMainnetCheckoutProps) {
  const [piUsername, setPiUsername] = useState<string | null>(null);
  const [status, setStatus] = useState<string>('Ready for Pi Mainnet');
  const [txid, setTxid] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleConnect = async () => {
    setLoading(true);
    setStatus('Connecting to Pi Mainnet...');
    try {
      const user = await authenticatePiMainnetUser(apiBaseUrl);
      setPiUsername(user.username);
      setStatus(`Connected as @${user.username}`);
    } catch (err) {
      setStatus(err instanceof Error ? (err instanceof Error ? err.message : String(err)) : 'Pi authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  const handlePay = async () => {
    setLoading(true);
    setStatus('Creating Pi Mainnet payment...');
    try {
      await startPiMainnetPayment(amountPi, memo, {
        apiBaseUrl,
        storeId,
        orderId,
        onApproved: () => setStatus('Approved by server. Sign in Pi Wallet...'),
        onCompleted: (_paymentId: string, completedTxid: string) => {
          setTxid(completedTxid);
          setStatus('Mainnet payment confirmed!');
          setLoading(false);
          onPaymentComplete?.(completedTxid);
        },
        onCancel: () => {
          setStatus('Payment cancelled.');
          setLoading(false);
        },
        onError: (err: unknown) => {
          setStatus((err instanceof Error ? err.message : String(err)));
          setLoading(false);
        },
      });
    } catch (err) {
      setStatus(err instanceof Error ? (err instanceof Error ? err.message : String(err)) : 'Payment initiation failed.');
      setLoading(false);
    }
  };

  return (
    <div className="rounded-xl border border-amber-300 bg-amber-50/50 p-5 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-semibold text-slate-900">Pi Network Mainnet</h3>
          <p className="text-xs text-slate-600">Pay {amountPi} PI directly via Pi Browser</p>
        </div>
        <span className="rounded-full bg-amber-500/15 px-3 py-1 text-xs font-medium text-amber-800">
          Mainnet Live
        </span>
      </div>

      {!piUsername ? (
        <button
          type="button"
          onClick={handleConnect}
          disabled={loading}
          className="w-full rounded-lg bg-amber-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-amber-700 disabled:opacity-50"
        >
          {loading ? 'Connecting...' : 'Sign in with Pi Mainnet'}
        </button>
      ) : (
        <button
          type="button"
          onClick={handlePay}
          disabled={loading || Boolean(txid)}
          className="w-full rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
        >
          {txid ? `Paid (${txid.slice(0, 12)}...)` : loading ? 'Processing...' : `Pay ${amountPi} PI`}
        </button>
      )}

      <p className="text-xs text-slate-700">{status}</p>
    </div>
  );
}
