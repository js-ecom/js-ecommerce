import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy | JS Hardware Store",
  description: "How JS Hardware Store handles account, order, Stripe, and Pi Mainnet data.",
};

const STORE_ID = process.env.NEXT_PUBLIC_DEFAULT_STORE_ID ?? "js-hardware-store";

export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-12 space-y-6">
      <header className="space-y-2 border-b pb-6">
        <p className="text-xs uppercase tracking-wider text-neutral-500">Store ID: {STORE_ID}</p>
        <h1 className="text-3xl font-semibold">Privacy Policy</h1>
        <p className="text-sm text-neutral-500">Last updated: December 22, 2026</p>
      </header>

      <section className="space-y-2">
        <h2 className="text-xl font-medium">1. Scope</h2>
        <p>
          This Privacy Policy applies to storefronts, checkout flows, and API gateway integrations
          operated for <strong>{STORE_ID}</strong> (<code>apps/storefront</code> and{" "}
          <code>apps/api-gateway</code>).
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-xl font-medium">2. Information We Collect</h2>
        <ul className="list-disc pl-6 space-y-1">
          <li>Order, fulfillment, shipping, and support contact details.</li>
          <li>Account, KYB/merchant, and session identifiers needed to operate your store.</li>
          <li>Security and anti-fraud telemetry (IP address, user agent, request timestamps).</li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="text-xl font-medium">3. Payments &amp; Billing</h2>
        <p>
          Card payments and subscription billing are processed by Stripe. Pi Mainnet checkout
          relies on public transaction/payment identifiers and server-verified webhooks. Private keys,
          API keys, and webhook signing secrets are kept server-side and are never exposed in{" "}
          <code>NEXT_PUBLIC_*</code> client variables.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-xl font-medium">4. Hosting &amp; Infrastructure</h2>
        <p>
          Source code is hosted on GitHub, storefront builds are served via Vercel, and API traffic
          routes through your configured API Gateway. Third-party processing is governed by each
          provider&apos;s privacy disclosures.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-xl font-medium">5. Retention, Rights &amp; Contact</h2>
        <p>
          To request access, correction, export, or deletion of your data, contact{" "}
          <a className="underline" href="mailto:privacy@jshardwarestore.com">
            privacy@jshardwarestore.com
          </a>{" "}
          (replace with your monitored address and applicable regional disclosures such as DPDP/GDPR/CCPA).
        </p>
      </section>
    </main>
  );
}
