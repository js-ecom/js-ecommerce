'use client';

import React from 'react';

export interface PricingTier {
  id: 'FREE' | 'PRO' | 'ENTERPRISE';
  name: string;
  price: string;
  interval: string;
  description: string;
  features: string[];
  highlighted?: boolean;
  ctaLabel: string;
}

interface PricingCardProps {
  tier: PricingTier;
  isLoading: boolean;
  onSelect: (tierId: PricingTier['id']) => void;
}

export function PricingCard({ tier, isLoading, onSelect }: PricingCardProps) {
  return (
    <div
      style={{
        border: tier.highlighted ? '2px solid #2563EB' : '1px solid #E2E8F0',
        borderRadius: '16px',
        padding: '28px',
        backgroundColor: '#FFFFFF',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        boxShadow: tier.highlighted ? '0 10px 25px -5px rgba(37, 99, 235, 0.15)' : 'none',
      }}
    >
      <div>
        {tier.highlighted && (
          <span
            style={{
              display: 'inline-block',
              backgroundColor: '#DBEAFE',
              color: '#1D4ED8',
              fontSize: '12px',
              fontWeight: 700,
              padding: '4px 10px',
              borderRadius: '9999px',
              marginBottom: '12px',
            }}
          >
            MOST POPULAR
          </span>
        )}
        <h3 style={{ fontSize: '20px', fontWeight: 700, color: '#0F172A', margin: 0 }}>
          {tier.name}
        </h3>
        <p style={{ fontSize: '14px', color: '#64748B', marginTop: '8px' }}>
          {tier.description}
        </p>

        <div style={{ margin: '20px 0' }}>
          <span style={{ fontSize: '36px', fontWeight: 800, color: '#0F172A' }}>
            {tier.price}
          </span>
          <span style={{ fontSize: '14px', color: '#64748B' }}>{tier.interval}</span>
        </div>

        <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 24px 0' }}>
          {tier.features.map((feature) => (
            <li
              key={feature}
              style={{
                fontSize: '14px',
                color: '#334155',
                padding: '6px 0',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
              }}
            >
              <span style={{ color: '#16A34A', fontWeight: 700 }}>✓</span>
              {feature}
            </li>
          ))}
        </ul>
      </div>

      <button
        onClick={() => onSelect(tier.id)}
        disabled={isLoading}
        style={{
          width: '100%',
          padding: '12px 16px',
          borderRadius: '10px',
          border: 'none',
          backgroundColor: tier.highlighted ? '#2563EB' : '#0F172A',
          color: '#FFFFFF',
          fontSize: '15px',
          fontWeight: 600,
          cursor: isLoading ? 'not-allowed' : 'pointer',
          opacity: isLoading ? 0.65 : 1,
        }}
      >
        {isLoading ? 'Redirecting to Checkout...' : tier.ctaLabel}
      </button>
    </div>
  );
}
