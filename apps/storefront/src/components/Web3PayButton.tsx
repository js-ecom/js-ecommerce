'use client';

import { useAccount, useConnect, useSendTransaction, useWaitForTransactionReceipt } from 'wagmi';
import { injected } from 'wagmi/connectors';
import { parseEther } from 'viem';
import { useState } from 'react';

interface Web3PayButtonProps {
  merchantAddress: `0x${string}`;
  amountInEth: string;
  onSuccess: (txHash: string) => void;
}

export function Web3PayButton({ merchantAddress, amountInEth, onSuccess }: Web3PayButtonProps) {
  const { address, isConnected } = useAccount();
  const { connect } = useConnect();
  const { sendTransaction, data: hash, isPending } = useSendTransaction();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({
    hash,
  });

  if (isSuccess && hash) {
    onSuccess(hash);
    return (
      <div className="p-4 bg-blue-50 text-blue-800 rounded-md text-center font-medium">
        Payment Confirmed! Tx: {hash.slice(0, 10)}...
      </div>
    );
  }

  if (!isConnected) {
    return (
      <button
        onClick={() => connect({ connector: injected() })}
        className="w-full bg-indigo-600 text-white py-3 rounded-lg font-semibold hover:bg-indigo-700 transition"
      >
        Connect Web3 Wallet
      </button>
    );
  }

  return (
    <div className="space-y-3">
      <div className="text-xs text-gray-500 truncate">Connected: {address}</div>
      <button
        onClick={() => {
          try {
            sendTransaction({
              to: merchantAddress,
              value: parseEther(amountInEth),
            });
          } catch (err: any) {
            setErrorMessage(err.message);
          }
        }}
        disabled={isPending || isConfirming}
        className="w-full bg-black text-white py-3 rounded-lg font-semibold hover:bg-gray-800 transition disabled:opacity-50"
      >
        {isPending ? 'Confirm in Wallet...' : isConfirming ? 'Processing on Blockchain...' : `Pay ${amountInEth} ETH`}
      </button>
      {errorMessage && <p className="text-xs text-red-500">{errorMessage}</p>}
    </div>
  );
}
