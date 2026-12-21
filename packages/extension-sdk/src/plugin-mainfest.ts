export type PluginSlot =
  | 'storefront.checkout.payment_methods'
  | 'storefront.product.after_price'
  | 'storefront.header.actions'
  | 'admin.sidebar.items';

export interface CustomPluginManifest {
  id: string;
  name: string;
  version: string;
  author: string;
  category: 'payments' | 'marketing' | 'analytics' | 'pi-mainnet';
  priceUsd: number; // 0 for free community plugins, > 0 for paid marketplace plugins
  slot: PluginSlot;
  entryUrl: string;
  permissions: Array<'read:products' | 'read:orders' | 'write:orders' | 'pi:payments'>;
  piMainnetCompatible?: boolean;
}

export function validatePluginManifest(input: unknown): CustomPluginManifest {
  const manifest = input as CustomPluginManifest;
  if (!manifest?.id || !manifest?.name || !manifest?.version || !manifest?.entryUrl) {
    throw new Error('Plugin manifest requires id, name, version, and entryUrl.');
  }
  if (!Array.isArray(manifest.permissions)) {
    throw new Error('Plugin manifest permissions must be an array.');
  }
  return manifest;
}
