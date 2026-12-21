import React, { useState } from 'react';

interface ProductCheckoutEmbedProps {
  productTitle?: string;
  price?: number;
  currency?: string;
  onCheckout?: (details: { country: string; postal: string; rail: string }) => void;
}

export function ProductCheckoutEmbed({
  productTitle = 'Next.js SaaS Boilerplate Kit',
  price = 99.0,
  currency = 'USD',
  onCheckout,
}: ProductCheckoutEmbedProps) {
  const [country, setCountry] = useState('US');
  const [postal, setPostal] = useState('10001');
  const [rail, setRail] = useState('UPI');
  const [shippingText, setShippingText] = useState('Calculating live carrier rates...');

  const handleCountryChange = (selectedCountry: string) => {
    setCountry(selectedCountry);
    if (selectedCountry === 'IN') {
      setShippingText('Shiprocket Standard Surface: ₹60.00 (3-5 Days)');
    } else if (selectedCountry === 'GB') {
      setShippingText('Royal Mail Tracked: £8.50 (2-4 Days)');
    } else if (selectedCountry === 'AE') {
      setShippingText('Emirates Post Express: AED 25.00 (2-3 Days)');
    } else {
      setShippingText('FedEx International Priority: $14.50 (3-5 Days)');
    }
  };

  const handleCheckoutClick = () => {
    if (onCheckout) {
      onCheckout({ country, postal, rail });
    } else {
      alert(`Initiating secure multi-tenant checkout via [${rail}] rail for destination: [${country}].\nConnecting to API Gateway...`);
    }
  };

  return (
    <div style={{
      fontFamily: 'system-ui, -apple-system, sans-serif',
      background: '#f8fafc',
      border: '1px solid #e2e8f0',
      borderRadius: '12px',
      padding: '24px',
      maxWidth: '500px',
      margin: '0 auto',
      color: '#0f172a',
      boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.05)'
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
        <div style={{ fontSize: '18px', fontWeight: 'bold' }}>{productTitle}</div>
        <div style={{ fontSize: '20px', fontWeight: '800', color: '#10b981' }}>
          ${price.toFixed(2)} {currency}
        </div>
      </div>

      <div style={{ marginBottom: '12px' }}>
        <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', color: '#475569', marginBottom: '4px' }}>
          Destination Country / Region
        </label>
        <select
          value={country}
          onChange={(e) => handleCountryChange(e.target.value)}
          style={{ width: '100%', padding: '10px', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '14px', boxSizing: 'border-box', background: '#fff' }}
        >
          <option value="US">United States (US)</option>
          <option value="IN">India (IN)</option>
          <option value="GB">United Kingdom (GB)</option>
          <option value="AE">United Arab Emirates (AE)</option>
        </select>
      </div>

      <div style={{ marginBottom: '12px' }}>
        <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', color: '#475569', marginBottom: '4px' }}>
          Postal Code / ZIP
        </label>
        <input
          type="text"
          value={postal}
          onChange={(e) => setPostal(e.target.value)}
          placeholder="Enter postal code"
          style={{ width: '100%', padding: '10px', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '14px', boxSizing: 'border-box', background: '#fff' }}
        />
      </div>

      <div style={{ marginBottom: '12px' }}>
        <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', color: '#475569', marginBottom: '4px' }}>
          Select Payment Rail
        </label>
        <select
          value={rail}
          onChange={(e) => setRail(e.target.value)}
          style={{ width: '100%', padding: '10px', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '14px', boxSizing: 'border-box', background: '#fff' }}
        >
          <option value="UPI">UPI Intent / GPay / PhonePe (Instant)</option>
          <option value="STRIPE">Stripe Credit Card / Apple Pay</option>
          <option value="CRYPTO">Web3 Crypto Wallet (USDC / ETH)</option>
        </select>
      </div>

      <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '6px', padding: '12px', marginTop: '12px', fontSize: '13px', fontFamily: 'monospace', color: '#334155' }}>
        Estimated Shipping: {shippingText}
      </div>

      <button
        onClick={handleCheckoutClick}
        style={{
          background: '#0f172a',
          color: '#ffffff',
          width: '100%',
          padding: '14px',
          border: 'none',
          borderRadius: '8px',
          fontWeight: 'bold',
          fontSize: '15px',
          cursor: 'pointer',
          marginTop: '16px',
          transition: 'background 0.2s'
        }}
      >
        Proceed to Secure Checkout
      </button>
    </div>
  );
}
