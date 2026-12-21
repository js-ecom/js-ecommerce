'use client';

import React from 'react';

export interface StorefrontPlan {
  id: 'FREE' | 'PRO' | 'ENTERPRISE';
  name: string;
  price: string;
  period: string;
  description: string;
  features: string[];
  featured?: boolean;
}

interface PricingTableProps {
  plans?: StorefrontPlan[];
  selectedPlanId?: StorefrontPlan['id'];
  onSelectPlan: (planId: StorefrontPlan['id']) => void;
}

const DEFAULT_PLANS: StorefrontPlan[] = [
  {
    id: 'FREE',
    name: 'Starter Free',
    price: '$0',
    period: '/mo',
    description: 'Launch a storefront or embeddable checkout widget at no monthly cost.',
    features: ['Up to 50 products', 'Stripe & UPI checkout', 'Community support'],
  },
  {
    id: 'PRO',
    name: 'Pro Scale',
    price: '$49',
    period: '/mo',
    description: 'Custom domains, Pi & Web3 payments, live shipping rates, and AI tools.',
    features: ['Custom & .local domains', 'Pi Mainnet, Stripe, UPI & Crypto', 'Live carrier rates & AI SEO'],
    featured: true,
  },
  {
    id: 'ENTERPRISE',
    name: 'Enterprise',
    price: '$299',
    period: '/mo',
    description: 'Multi-store scale, dedicated support, and custom extension hooks.',
    features: ['Unlimited stores & terminals', 'Priority SLA & webhooks', 'Custom settlement flows'],
  },
];

export function PricingTable({
  plans = DEFAULT_PLANS,
  selectedPlanId,
  onSelectPlan,
}: PricingTableProps) {
  return (
    <div className="grid gap-6 md:grid-cols-3">
      {plans.map((plan) => {
        const isSelected = selectedPlanId === plan.id;
        return (
          <div
            key={plan.id}
            className={`flex flex-col justify-between rounded-2xl border p-6 ${
              plan.featured
                ? 'border-slate-900 bg-slate-900 text-white shadow-lg'
                : 'border-slate-200 bg-white text-slate-900'
            }`}
          >
            <div>
              <h3 className="text-lg font-bold">{plan.name}</h3>
              <p
                className={`mt-1 text-sm ${
                  plan.featured ? 'text-slate-300' : 'text-slate-600'
                }`}
              >
                {plan.description}
              </p>
              <div className="my-5 flex items-baseline gap-1">
                <span className="text-3xl font-extrabold">{plan.price}</span>
                <span
                  className={`text-xs ${
                    plan.featured ? 'text-slate-400' : 'text-slate-500'
                  }`}
                >
                  {plan.period}
                </span>
              </div>
              <ul className="mb-6 space-y-2 text-sm">
                {plan.features.map((feat) => (
                  <li key={feat}>✓ {feat}</li>
                ))}
              </ul>
            </div>

            <button
              type="button"
              onClick={() => onSelectPlan(plan.id)}
              className={`w-full rounded-lg px-4 py-2.5 text-sm font-semibold transition ${
                plan.featured
                  ? 'bg-emerald-500 text-white hover:bg-emerald-600'
                  : isSelected
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-900 text-white hover:bg-slate-800'
              }`}
            >
              {isSelected ? `Selected: ${plan.name}` : `Choose ${plan.name}`}
            </button>
          </div>
        );
      })}
    </div>
  );
}
