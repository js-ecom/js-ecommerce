import React from "react";

export interface PricingTableProps {
  onSelectPlan?: (planId: string) => void;
}

export function PricingTable({ onSelectPlan }: PricingTableProps) {
  return (
    <div className="js-pricing-container">
      <div className="js-price-card">
        <h3 className="js-price-title">Starter</h3>
        <div className="js-price-amount">$0 / mo</div>
        <ul className="js-price-features">
          <li>Basic storefront access</li>
          <li>Pi payments ready</li>
        </ul>
        <button
          type="button"
          className="js-btn"
          onClick={() => onSelectPlan?.("starter")}
        >
          Get Started
        </button>
      </div>

      <div className="js-price-card pro">
        <h3 className="js-price-title">Pro</h3>
        <div className="js-price-amount">$29 / mo</div>
        <ul className="js-price-features">
          <li>Custom domain &amp; analytics</li>
          <li>Priority webhook &amp; checkout support</li>
        </ul>
        <button
          type="button"
          className="js-btn"
          onClick={() => onSelectPlan?.("pro")}
        >
          Upgrade to Pro
        </button>
      </div>
    </div>
  );
}

export default PricingTable;
