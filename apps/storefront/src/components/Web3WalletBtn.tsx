'use client';

import React from 'react';
import { useAccount, useConnect, useDisconnect } from 'wagmi';
import { injected } from 'wagmi/connectors';

export function Web3WalletBtn() {
  const { address, isConnected, chain } = useAccount();
  const { connect, isPending } = useConnect();
  const { disconnect } = useDisconnect();

  if (isConnected && address) {
    return (
      <div className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs">
        <div>
          <div className="font-mono font-semibold text-slate-900">
            {address.slice(0, 6)}...{address.slice(-4)}
          </div>
          {chain?.name && <div className="text-[11px] text-slate-500">{chain.name}</div>}
        </div>
        <button
          type="button"
          onClick={() => disconnect()}
          className="rounded border border-slate-300 bg-white px-2.5 py-1 font-semibold text-slate-700 hover:bg-slate-100"
        >
          Disconnect
        </button>
      </div>
    );
  }

  return (
    <button
      type="button"
      disabled={isPending}
      onClick={() => connect({ connector: injected() })}
      className="w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
    >
      {isPending ? 'Connecting Wallet...' : 'Connect Web3 Wallet'}
    </button>
  );
}
