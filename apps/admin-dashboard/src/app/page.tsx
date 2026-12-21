import Link from 'next/link';

const summaryCards = [
  {
    title: 'Active Storefronts',
    value: '3',
    detail: 'Custom domains, subdomains & local DB URLs mapped',
    href: '/stores',
    cta: 'Manage Stores',
  },
  {
    title: 'Catalog & Libraries',
    value: '128',
    detail: 'Physical SKUs, S3 digital assets & library templates',
    href: '/catalog',
    cta: 'Open Catalog',
  },
  {
    title: 'Developer Hub & Plugins',
    value: 'Pi Mainnet',
    detail: 'Custom JS extensions, marketplace registry & U2A payments',
    href: '/developer-hub',
    cta: 'Open Developer Hub',
  },
  {
    title: 'AI Copilot & pgvector',
    value: 'Indexed',
    detail: 'Auto-SEO copywriter & semantic product search',
    href: '/ai-copilot',
    cta: 'Launch AI Studio',
  },
];

export default function AdminDashboardHomePage() {
  return (
    <div className="max-w-6xl space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Admin Overview &amp; Operations
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Monitor multi-storefront commerce, compliance status, custom JS extensions, and Pi Network Mainnet integrations.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/developer-hub"
            className="rounded-lg bg-amber-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-amber-400 transition"
          >
            Publish Custom Plugin
          </Link>
          <Link
            href="/stores"
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 transition"
          >
            New Storefront
          </Link>
        </div>
      </div>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {summaryCards.map((card) => (
          <div
            key={card.title}
            className="rounded-xl border border-slate-200 bg-white p-6 flex flex-col justify-between shadow-xs"
          >
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                {card.title}
              </p>
              <p className="text-2xl font-bold text-slate-900 mt-2">{card.value}</p>
              <p className="text-xs text-slate-600 mt-2 leading-relaxed">{card.detail}</p>
            </div>

            <Link
              href={card.href}
              className="mt-5 inline-block text-xs font-semibold text-slate-900 underline underline-offset-4 hover:text-slate-600"
            >
              {card.cta} →
            </Link>
          </div>
        ))}
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
        <h2 className="text-base font-bold text-slate-900">Quick Workspace Shortcuts</h2>
        <div className="grid gap-3 sm:grid-cols-3 text-sm">
          <Link
            href="/kyb-onboarding"
            className="rounded-lg border border-slate-200 p-4 hover:bg-slate-50 transition"
          >
            <div className="font-semibold text-slate-900">1. Complete KYB &amp; KYC</div>
            <div className="text-xs text-slate-500 mt-1">Verify business entity for payouts</div>
          </Link>
          <Link
            href="/page-builder"
            className="rounded-lg border border-slate-200 p-4 hover:bg-slate-50 transition"
          >
            <div className="font-semibold text-slate-900">2. Build Storefront Pages</div>
            <div className="text-xs text-slate-500 mt-1">Edit visual templates &amp; dynamic forms</div>
          </Link>
          <Link
            href="/extensions"
            className="rounded-lg border border-slate-200 p-4 hover:bg-slate-50 transition"
          >
            <div className="font-semibold text-slate-900">3. Configure Webhooks &amp; Scripts</div>
            <div className="text-xs text-slate-500 mt-1">Connect external endpoints &amp; deep links</div>
          </Link>
        </div>
      </div>
    </div>
  );
}
