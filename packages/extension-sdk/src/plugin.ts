import {
  ExtensionManifest,
  TenantContext,
  CheckoutHookPayload,
  ShippingQuoteHookPayload,
} from './types';

export abstract class JSPlugin {
  abstract readonly manifest: ExtensionManifest;
  protected context?: TenantContext;

  init(context: TenantContext): void {
    this.context = context;
  }

  onBeforeCheckout?(payload: CheckoutHookPayload): Promise<CheckoutHookPayload>;
  onCalculateShipping?(
    payload: ShippingQuoteHookPayload,
  ): Promise<Array<{ service: string; cost: number; currency: string }>>;
}

export class ExtensionRegistry {
  private plugins = new Map<string, JSPlugin>();

  register(plugin: JSPlugin, context: TenantContext): void {
    if (this.plugins.has(plugin.manifest.id)) {
      throw new Error(`Extension "${plugin.manifest.id}" is already registered.`);
    }
    plugin.init(context);
    this.plugins.set(plugin.manifest.id, plugin);
  }

  get(id: string): JSPlugin | undefined {
    return this.plugins.get(id);
  }

  listByCapability(capability: ExtensionManifest['capabilities'][number]): JSPlugin[] {
    return Array.from(this.plugins.values()).filter((p) =>
      p.manifest.capabilities.includes(capability),
    );
  }
}
