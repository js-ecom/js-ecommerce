import { BadRequestException, InternalServerErrorException } from '@nestjs/common';

export type BillingPlanTier = 'pro' | 'enterprise';

export interface BillingPlanConfig {
  tier: BillingPlanTier;
  name: string;
  priceEnvKey: 'STRIPE_PRO_PRICE_ID' | 'STRIPE_ENTERPRISE_PRICE_ID';
  priceId: string;
}

export function getBillingPlanConfig(tier: BillingPlanTier): BillingPlanConfig {
  if (tier === 'pro') {
    const priceId = process.env.STRIPE_PRO_PRICE_ID?.trim();
    if (!priceId) {
      throw new InternalServerErrorException('STRIPE_PRO_PRICE_ID is not configured.');
    }
    return {
      tier: 'pro',
      name: 'Pro',
      priceEnvKey: 'STRIPE_PRO_PRICE_ID',
      priceId,
    };
  }

  if (tier === 'enterprise') {
    const priceId = process.env.STRIPE_ENTERPRISE_PRICE_ID?.trim();
    if (!priceId) {
      throw new InternalServerErrorException('STRIPE_ENTERPRISE_PRICE_ID is not configured.');
    }
    return {
      tier: 'enterprise',
      name: 'Enterprise',
      priceEnvKey: 'STRIPE_ENTERPRISE_PRICE_ID',
      priceId,
    };
  }

  throw new BadRequestException(`Unsupported billing plan tier: ${String(tier)}`);
}

export function resolveTierFromPriceId(priceId?: string | null): BillingPlanTier | null {
  if (!priceId) return null;
  if (priceId === process.env.STRIPE_PRO_PRICE_ID?.trim()) return 'pro';
  if (priceId === process.env.STRIPE_ENTERPRISE_PRICE_ID?.trim()) return 'enterprise';
  return null;
}

export function listConfiguredPlans() {
  return [
    {
      tier: 'pro' as const,
      name: 'Pro',
      priceId: process.env.STRIPE_PRO_PRICE_ID?.trim() || null,
    },
    {
      tier: 'enterprise' as const,
      name: 'Enterprise',
      priceId: process.env.STRIPE_ENTERPRISE_PRICE_ID?.trim() || null,
    },
  ];
}
