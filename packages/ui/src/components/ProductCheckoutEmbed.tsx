'use client';

import React, { useState, useEffect, useRef } from 'react';
import styles from './checkout.module.css';

export interface EmbedProduct {
  id: string;
  storeId: string;
  title: string;
  description?: string;
  price: number;
  currency?: string;
}

interface ProductCheckoutEmbedProps {
  product: EmbedProduct;
  apiBaseUrl: string;
}

type Rail = 'STRIPE' | 'UPI' | 'CRYPTO';

export function ProductCheckoutEmbed({ product, apiBaseUrl }: ProductCheckoutEmbedProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [rail, setRail] = useState<Rail>('UPI');
  const [customerEmail, setCustomerEmail] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ text: string; isError?: boolean } | null>(null);

  const totalAmount = Number((product.price * quantity).toFixed(2));
  const currency = product.currency || 'USD';

  // Notify parent host page of dynamic widget height for seamless iframe resizing
  useEffect(() => {
    const sendHeight = () => {
      if (containerRef.current && window.parent !== window) {
        window.parent.postMessage(
          {
            type: 'JSECOMMERCE_WIDGET_RESIZE',
            productId: product.id,
            height: containerRef.current.offsetHeight + 16,
          },
          '*'
        );
      }
    };

    sendHeight();
    const observer = new ResizeObserver(sendHeight);
    if (containerRef.current) observer.observe(containerRef.current);

    return () => observer.disconnect();
  }, [product.id, statusMessage]);

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerEmail) return;

    setSubmitting(true);
    setStatusMessage(null);

    try {
      const response = await fetch(`${apiBaseUrl}/payments/checkout`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Store-Id': product.storeId,
        },
        body: JSON.stringify({
          storeId: product.storeId,
          productId: product.id,
          quantity,
          amount: totalAmount,
          currency,
          customerEmail,
          rail,
        }),
      });

      if (!response.ok) {
        throw new Error(`Payment initialization failed (${response.status})`);
      }

      const data = await response.json();

      // Redirect if payment gateway returns an external checkout URL (e.g., Stripe Hosted)
      if (data.checkoutUrl) {
        window.open(data.checkoutUrl, '_top');
        return;
      }

      setStatusMessage({
        text:
          rail === 'UPI'
            ? `UPI Intent Ready: ${data.upiUri || `upi://pay?pa=merchant@upi&am=${totalAmount}`}`
            : rail === 'CRYPTO'
            ? `Send ${totalAmount} USDC to ${data.depositAddress || '0xdFe...2C7'}`
            : `Order confirmed! Reference: ${data.paymentRef || data.id}`,
      });
    } catch (err: any) {
      setStatusMessage({
        text: err.message || 'Unable to process checkout.',
        isError: true,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div ref={containerRef} className={styles.container}>
      <div className={styles.header}>
        <div>
          <h2 className={styles.title}>{product.title}</h2>
          {product.description && <p className={styles.description}>{product.description}</p>}
        </div>
        <div className={styles.price}>${totalAmount.toFixed(2)}</div>
      </div>

      <form onSubmit={handleCheckout}>
        <div className={styles.fieldGroup}>
          <label className={styles.label} htmlFor="js-email">
            Receipt & Delivery Email
          </label>
          <input
            id="js-email"
            type="email"
            required
            placeholder="you@example.com"
            value={customerEmail}
            onChange={(e) => setCustomerEmail(e.target.value)}
            className={styles.input}
          />
        </div>

        <div className={styles.fieldGroup}>
          <label className={styles.label} htmlFor="js-qty">
            Quantity
          </label>
          <input
            id="js-qty"
            type="number"
            min={1}
            max={99}
            value={quantity}
            onChange={(e) => setQuantity(Math.max(1, Number(e.target.value)))}
            className={styles.input}
          />
        </div>

        <div className={styles.fieldGroup}>
          <span className={styles.label}>Payment Rail</span>
          <div className={styles.railGrid}>
            {(['UPI', 'STRIPE', 'CRYPTO'] as Rail[]).map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => setRail(option)}
                className={`${styles.railButton} ${rail === option ? styles.railButtonActive : ''}`}
              >
                {option}
              </button>
            ))}
          </div>
        </div>

        <button type="submit" disabled={submitting} className={styles.payButton}>
          {submitting ? 'Processing...' : `Pay $${totalAmount.toFixed(2)} via ${rail}`}
        </button>
      </form>

      {statusMessage && (
        <div className={`${styles.statusBox} ${statusMessage.isError ? styles.errorBox : ''}`}>
          {statusMessage.text}
        </div>
      )}
    </div>
  );
}
