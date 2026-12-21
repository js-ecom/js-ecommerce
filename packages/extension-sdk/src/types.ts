export type ExtensionCapability =
  | 'PAYMENT_RAIL'
  | 'SHIPPING_CARRIER'
  | 'STOREFRONT_WIDGET'
  | 'POS_HARDWARE'
  | 'AI_AGENT';

export interface ExtensionManifest {
  id: string;
  name: string;
  version: string;
  capabilities: ExtensionCapability[];
  requiredScopes: Array<'catalog:read' | 'catalog:write' | 'orders:read' | 'orders:write' | 'payments:process'>;
}

export interface TenantContext {
  storeId: string;
  plan: 'FREE' | 'PRO' | 'ENTERPRISE';
  apiBaseUrl: string;
  apiKey?: string;
}

export interface CheckoutHookPayload {
  storeId: string;
  amount: number;
  currency: string;
  items: Array<{ productId: string; quantity: number; price: number }>;
  metadata?: Record<string, unknown>;
}

export interface ShippingQuoteHookPayload {
  storeId: string;
  destinationCountry: string;
  postalCode: string;
  weightKg: number;
}
