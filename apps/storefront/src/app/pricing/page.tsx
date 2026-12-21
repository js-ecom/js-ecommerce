"use client";

import React, { useState } from "react";
import { PricingCard, PricingTier } from "@jsecommerce/ui";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

const PRICING_TIERS: PricingTier[] = [
  {
    id: "FREE",
    name: "Free Starter",
    price: "$0",
    interval: "/month",
    description:
      "Launch an embeddable storefront or single-register POS with zero upfront fees.",
    features: [
      "Up to 25 active products",
      "Stripe & UPI checkout rails",
      "Embeddable Google Sites & blog checkout widget",
      "1 offline-ready POS terminal (Desktop or Mobile)",
    ],
    ctaLabel: "Start Free",
  },
  {
    id: "PRO",
    name: "Pro Scale",
    price: "$49",
    interval: "/month",
    description:
      "Full multi-rail commerce, AI semantic search, and multi-terminal POS sync.",
    features: [
      "Unlimited products & pgvector AI semantic search",
      "Stripe, UPI & EVM Crypto payment rails",
      "Live Shippo & Shiprocket carrier rate quotes",
      "Up to 10 synced Tauri & Mobile POS terminals",
      "Custom Extension SDK & webhook access",
    ],
    highlighted: true,
    ctaLabel: "Upgrade to Pro",
  },
  {
    id: "ENTERPRISE",
    name: "Enterprise JS Ecommerce",
    price: "$299",
    interval: "/month",
    description:
      "Dedicated infrastructure, custom SLAs, and white-label hardware wallet POS.",
    features: [
      "Unlimited stores & POS terminals",
      "Dedicated PostgreSQL + pgvector cluster",
      "Custom smart contract settlement hooks",
      "24/7 priority engineering support",
    ],
    ctaLabel: "Contact & Provision",
  },
];

export default function PricingPage() {
  const [loadingTier, setLoadingTier] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // In production, pull active storeId & ownerEmail from your Auth session context
  const activeStoreId = "js-hardware-store";
  const ownerEmail = "admin@jshardware.pi";

  const handleSelectPlan = async (plan: PricingTier["id"]) => {
    setErrorMessage(null);

    if (plan === "FREE") {
      window.location.href = "/dashboard?plan=FREE";
      return;
    }

    setLoadingTier(plan);
    try {
      const response = await fetch(
        `${API_BASE_URL}/subscriptions/checkout-session`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            storeId: activeStoreId,
            email: ownerEmail,
            plan,
            successUrl: `${window.location.origin}/pricing?status=success&plan=${plan}`,
            cancelUrl: `${window.location.origin}/pricing?status=cancelled`,
          }),
        },
      );

      if (!response.ok) {
        throw new Error("Failed to initialize Stripe Billing session.");
      }

      const data: { checkoutUrl: string } = await response.json();
      window.location.href = data.checkoutUrl;
    } catch (err: any) {
      setErrorMessage(err.message || "Unable to start checkout.");
      setLoadingTier(null);
    }
  };

  return (
    <main
      style={{ maxWidth: "1120px", margin: "0 auto", padding: "64px 20px" }}
    >
      <div style={{ textAlign: "center", marginBottom: "48px" }}>
        <h1
          style={{
            fontSize: "36px",
            fontWeight: 800,
            color: "#0F172A",
            marginBottom: "12px",
          }}
        >
          Simple, Transparent Commerce Infrastructure
        </h1>
        <p
          style={{
            fontSize: "16px",
            color: "#475569",
            maxWidth: "620px",
            margin: "0 auto",
          }}
        >
          Start free with embedded widgets and offline POS, then scale into AI
          semantic search, live carrier rates, and multi-rail crypto/UPI
          settlements.
        </p>
      </div>

      {errorMessage && (
        <div
          style={{
            backgroundColor: "#FEE2E2",
            color: "#991B1B",
            padding: "12px 16px",
            borderRadius: "8px",
            marginBottom: "24px",
            textAlign: "center",
          }}
        >
          {errorMessage}
        </div>
      )}

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
          gap: "24px",
        }}
      >
        {PRICING_TIERS.map((tier) => (
          <PricingCard
            key={tier.id}
            tier={tier}
            isLoading={loadingTier === tier.id}
            onSelect={handleSelectPlan}
          />
        ))}
      </div>
    </main>
  );
}
