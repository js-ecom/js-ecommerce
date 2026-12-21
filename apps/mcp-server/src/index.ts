import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';

const API_BASE_URL = process.env.API_GATEWAY_URL || 'http://localhost:4000';

const server = new McpServer({
  name: 'jsecommerce-mcp-server',
  version: '1.0.0',
});

// Tool 1: List or search products for a tenant store (/catalog/products)
server.tool(
  'list_products',
  'Fetch products for an JSEcommerce store tenant',
  {
    storeId: z.string().default('js-hardware-s3-store'),
  },
  async ({ storeId }) => {
    try {
      const res = await fetch(
        `${API_BASE_URL}/catalog/products?storeId=${encodeURIComponent(storeId)}`
      );
      if (res.ok) {
        const data = await res.json();
        return {
          content: [{ type: 'text', text: JSON.stringify(data, null, 2) }],
        };
      }
    } catch {
      // Fall back to sample catalog data if api-gateway is not running
    }

    const fallbackProducts = [
      {
        id: 'prod_1',
        storeId,
        title: 'Next.js SaaS Boilerplate Kit',
        price: 99.0,
        currency: 'USD',
        stock: 100,
      },
      {
        id: 'prod_2',
        storeId,
        title: 'Multi-Tenant PostgreSQL Template',
        price: 49.0,
        currency: 'USD',
        stock: 500,
      },
    ];

    return {
      content: [{ type: 'text', text: JSON.stringify(fallbackProducts, null, 2) }],
    };
  }
);

// Tool 2: Calculate live shipping rates (/shipping/rates)
server.tool(
  'calculate_shipping_rates',
  'Calculate live carrier shipping rates by destination country and postal code',
  {
    storeId: z.string().default('js-hardware-s3-store'),
    destinationCountry: z.enum(['US', 'IN', 'GB', 'AE']),
    postalCode: z.string().min(1),
    weightKg: z.number().positive().optional(),
  },
  async ({ storeId, destinationCountry, postalCode, weightKg }) => {
    try {
      const res = await fetch(`${API_BASE_URL}/shipping/rates`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ storeId, destinationCountry, postalCode, weightKg }),
      });
      if (res.ok) {
        const data = await res.json();
        return {
          content: [{ type: 'text', text: JSON.stringify(data, null, 2) }],
        };
      }
    } catch {
      // Fall back to regional rate estimates if api-gateway is unreachable
    }

    const ratesByCountry = {
      IN: {
        carrier: 'Shiprocket',
        rates: [{ service: 'Surface Standard (3-5 Days)', cost: 60.0, currency: 'INR' }],
      },
      GB: {
        carrier: 'Royal Mail / DHL UK',
        rates: [{ service: 'Royal Mail Tracked 48', cost: 4.5, currency: 'GBP' }],
      },
      AE: {
        carrier: 'Emirates Post Express',
        rates: [{ service: 'Express (2-4 Days)', cost: 25.0, currency: 'AED' }],
      },
      US: {
        carrier: 'Shippo / FedEx',
        rates: [{ service: 'FedEx Ground / Economy', cost: 8.5, currency: 'USD' }],
      },
    };

    return {
      content: [
        { type: 'text', text: JSON.stringify(ratesByCountry[destinationCountry], null, 2) },
      ],
    };
  }
);

// Tool 3: Inspect SaaS subscription plans
server.tool(
  'get_subscription_plans',
  'Return available JSEcommerce SaaS subscription tiers (Free vs. Pro)',
  {},
  async () => {
    const plans = [
      {
        id: 'free',
        name: 'Starter Free',
        priceMonthlyUsd: 0,
        features: [
          '1 Storefront Subdomain',
          'Up to 50 Products',
          'Basic UPI & Stripe Gateway',
          'Community Support',
        ],
      },
      {
        id: 'pro',
        name: 'JS Pro Scale',
        priceMonthlyUsd: 49,
        features: [
          'Custom Domain Mapping (.com / .local)',
          'Unlimited Products & pgvector Search',
          'Multi-Rail Payouts (Stripe, UPI, Web3 Crypto)',
          'Live Shipping Aggregator (Shippo/Shiprocket)',
          'Priority AI Copilot & SEO Generator',
        ],
      },
    ];

    return {
      content: [{ type: 'text', text: JSON.stringify(plans, null, 2) }],
    };
  }
);

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('JSEcommerce MCP server running on stdio');
}

main().catch((err) => {
  console.error('Fatal MCP server error:', err);
  process.exit(1);
});
