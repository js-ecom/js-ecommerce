import { TenantContext } from './types';

export class JSEcommerceClient {
  constructor(private readonly context: TenantContext) {}

  private async request<T>(path: string, init?: RequestInit): Promise<T> {
    const response = await fetch(`${this.context.apiBaseUrl}${path}`, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        'X-Store-Id': this.context.storeId,
        ...(this.context.apiKey ? { Authorization: `Bearer ${this.context.apiKey}` } : {}),
        ...init?.headers,
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`JSEcommerce API Error (${response.status}): ${errorText}`);
    }

    return response.json() as Promise<T>;
  }

  catalog = {
    listProducts: () =>
      this.request<Array<{ id: string; title: string; price: number; stock: number }>>(
        `/catalog/products?storeId=${encodeURIComponent(this.context.storeId)}`,
      ),
    semanticSearch: (queryText: string) =>
      this.request(`/catalog/search`, {
        method: 'POST',
        body: JSON.stringify({ storeId: this.context.storeId, queryText }),
      }),
  };

  shipping = {
    getRates: (destinationCountry: string, postalCode: string, weightKg = 0.5) =>
      this.request(`/shipping/rates`, {
        method: 'POST',
        body: JSON.stringify({
          storeId: this.context.storeId,
          destinationCountry,
          postalCode,
          weightKg,
        }),
      }),
  };

  payments = {
    createCheckout: (payload: {
      userId: string;
      amount: number;
      currency: string;
      rail: 'STRIPE' | 'UPI' | 'CRYPTO';
    }) =>
      this.request(`/payments/checkout`, {
        method: 'POST',
        body: JSON.stringify({ storeId: this.context.storeId, ...payload }),
      }),
  };
}
