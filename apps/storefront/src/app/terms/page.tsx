import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms of Service | JS Hardware Store",
  description: "Terms governing purchases, Stripe billing, Pi Mainnet checkout, and storefront use.",
};

const STORE_ID = process.env.NEXT_PUBLIC_DEFAULT_STORE_ID ?? "js-hardware-store";

export default function TermsPage() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-12 space-y-6">
      <header className="space-y-2 border-b pb-6">
        <p className="text-xs uppercase tracking-wider text-neutral-500">Store ID: {STORE_ID}</p>
        <h1 className="text-3xl font-semibold">Terms of Service</h1>
        <p className="text-sm text-neutral-500">Last updated: December 22, 2026</p>
      </header>

      <section className="space-y-2">
        <h2 className="text-xl font-medium">1. Acceptance &amp; Eligibility</h2>
        <p>
          By accessing <strong>{STORE_ID}</strong>, you agree to these Terms of Service and confirm
          you have legal authority to enter into orders or merchant agreements.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-xl font-medium">2. Orders, Pricing &amp; Payment Settlement</h2>
        <p>
          Prices, taxes, shipping fees, and token/fiat conversion rates are displayed prior to
          confirmation. Orders are finalized only after Stripe or Pi Mainnet payment verification
          succeeds on the backend.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-xl font-medium">3. Refunds, Chargebacks &amp; Cancellations</h2>
        <p>
          Refund eligibility follows the product listing and your applicable statutory consumer rights.
          On-chain Pi Mainnet settlement finality may limit reversal mechanics; disputed card charges
          are handled through Stripe&apos;s dispute workflow.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-xl font-medium">4. Acceptable Use</h2>
        <p>
          You may not interfere with API Gateway rate limits, forge webhooks, scrape restricted
          endpoints, or submit unlawful or infringing catalog data.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-xl font-medium">5. Disclaimers &amp; Liability</h2>
        <p>
          Services are provided on an &ldquo;as is&rdquo; and &ldquo;as available&rdquo; basis. To
          the maximum extent permitted by governing law, neither the storefront nor its operators are
          liable for indirect damages or third-party network/gateway outages.
        </p>
      </section>
    </main>
  );
}
