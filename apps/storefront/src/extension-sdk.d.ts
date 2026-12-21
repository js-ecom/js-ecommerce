declare module '@jsecommerce/extension-sdk' {
  export interface CustomPluginManifest {
    id?: string;
    name?: string;
    version?: string;
    entryUrl?: string;
    slot?: string;
    [key: string]: unknown;
  }

  export type PluginSlot = string;

  export interface PiPaymentCallbacks {
    onReadyForServerApproval?: (paymentId: string) => void;
    onReadyForServerCompletion?: (paymentId: string, txid: string) => void;
    onCompleted?: (paymentId: string, completedTxid: string) => void;
    onCancel?: (paymentId: string) => void;
    onError?: (err: unknown, payment?: unknown) => void;
  }

  export function authenticatePiMainnetUser(...args: any[]): Promise<any>;
  export function startPiMainnetPayment(...args: any[]): Promise<any>;
  export function createPiPayment(...args: any[]): any;
  export const PiExtensionSDK: Record<string, any>;
}
