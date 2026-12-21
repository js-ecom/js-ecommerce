export interface PiPaymentCallbacks {
  apiBaseUrl: string;
  storeId: string;
  orderId: string;
  onApproved?: (paymentId: string) => void;
  onCompleted?: (paymentId: string, txid: string) => void;
  onCancel?: (paymentId: string) => void;
  onError?: (error: Error, payment?: unknown) => void;
}

declare global {
  interface Window {
    Pi?: {
      init: (config: { version: string; sandbox?: boolean }) => void;
      authenticate: (
        scopes: string[],
        onIncompletePaymentFound: (payment: { identifier: string; transaction?: { txid: string } }) => void,
      ) => Promise<{ accessToken: string; user: { uid: string; username: string } }>;
      createPayment: (
        paymentData: { amount: number; memo: string; metadata: Record<string, unknown> },
        callbacks: {
          onReadyForServerApproval: (paymentId: string) => void;
          onReadyForServerCompletion: (paymentId: string, txid: string) => void;
          onCancel: (paymentId: string) => void;
          onError: (error: Error, payment?: unknown) => void;
        },
      ) => void;
    };
  }
}

export async function loadPiMainnetSdk(): Promise<NonNullable<Window['Pi']>> {
  if (typeof window === 'undefined') {
    throw new Error('Pi Mainnet SDK requires a browser environment (Pi Browser).');
  }

  if (!window.Pi) {
    await new Promise<void>((resolve, reject) => {
      const existing = document.querySelector<HTMLScriptElement>('script[data-pi-sdk="true"]');
      if (existing) {
        existing.addEventListener('load', () => resolve());
        existing.addEventListener('error', () => reject(new Error('Failed to load Pi SDK script.')));
        return;
      }

      const script = document.createElement('script');
      script.src = 'https://sdk.minepi.com/pi-sdk.js';
      script.async = true;
      script.dataset.piSdk = 'true';
      script.onload = () => resolve();
      script.onerror = () => reject(new Error('Failed to load Pi SDK script.'));
      document.head.appendChild(script);
    });
  }

  if (!window.Pi) {
    throw new Error('window.Pi unavailable. Open this storefront inside the Pi Browser.');
  }

  // Mainnet deployment: sandbox is explicitly false
  window.Pi.init({ version: '2.0', sandbox: false });
  return window.Pi;
}

export async function authenticatePiMainnetUser(apiBaseUrl: string) {
  const pi = await loadPiMainnetSdk();

  const authResult = await pi.authenticate(
    ['username', 'payments'],
    async (incompletePayment) => {
      await fetch(`${apiBaseUrl}/pi/payments/incomplete`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          paymentId: incompletePayment.identifier,
          txid: incompletePayment.transaction?.txid,
        }),
      });
    },
  );

  await fetch(`${apiBaseUrl}/pi/auth/verify`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ accessToken: authResult.accessToken }),
  });

  return authResult.user;
}

export async function startPiMainnetPayment(
  amountPi: number,
  memo: string,
  callbacks: PiPaymentCallbacks,
) {
  const pi = await loadPiMainnetSdk();

  pi.createPayment(
    {
      amount: amountPi,
      memo,
      metadata: {
        storeId: callbacks.storeId,
        orderId: callbacks.orderId,
        network: 'mainnet',
      },
    },
    {
      onReadyForServerApproval: async (paymentId) => {
        const res = await fetch(`${callbacks.apiBaseUrl}/pi/payments/approve`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            paymentId,
            storeId: callbacks.storeId,
            orderId: callbacks.orderId,
          }),
        });
        if (!res.ok) {
          callbacks.onError?.(new Error('Server failed to approve Pi payment.'));
          return;
        }
        callbacks.onApproved?.(paymentId);
      },
      onReadyForServerCompletion: async (paymentId, txid) => {
        const res = await fetch(`${callbacks.apiBaseUrl}/pi/payments/complete`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            paymentId,
            txid,
            storeId: callbacks.storeId,
            orderId: callbacks.orderId,
          }),
        });
        if (!res.ok) {
          callbacks.onError?.(new Error('Server failed to complete Pi payment.'));
          return;
        }
        callbacks.onCompleted?.(paymentId, txid);
      },
      onCancel: (paymentId) => callbacks.onCancel?.(paymentId),
      onError: (error, payment) => callbacks.onError?.(error, payment),
    },
  );
}
