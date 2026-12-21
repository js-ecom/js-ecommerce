'use client';

import React from 'react';
import { Web3WalletBtn } from './Web3WalletBtn';
import { Web3PayButton } from './Web3PayButton';

interface Web3PayProps {
  merchantAddress: `0x${string}`;
  amountInEth: string;
  onPaid?: (txHash: string) => void;
}

export function Web3Pay({ merchantAddress, amountInEth, onPaid }: Web3PayProps) {
  return (
    <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/60 p-4">
      <Web3WalletBtn />
      <Web3PayButton
        merchantAddress={merchantAddress}
        amountInEth={amountInEth}
        onSuccess={(txHash: string) => onPaid?.(txHash)}
      />
    </div>
  );
}
