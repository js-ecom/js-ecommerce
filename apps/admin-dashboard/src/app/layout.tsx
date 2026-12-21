import './globals.css';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ReactNode } from 'react';
import {
  LayoutDashboard,
  ShieldCheck,
  Store,
  Palette,
  Package,
  Puzzle,
  Code2,
  Sparkles,
} from 'lucide-react';

export const metadata: Metadata = {
  title: 'JSEcommerce Admin Console',
  description: 'Multi-storefront admin, catalog, extensions, and Developer Hub',
};

const navItems = [
  { href: '/', label: 'Overview & KPIs', icon: LayoutDashboard },
  { href: '/kyb-onboarding', label: 'KYC / KYB Onboarding', icon: ShieldCheck },
  { href: '/stores', label: 'Storefronts & Domains', icon: Store },
  { href: '/page-builder', label: 'Template & Form Studio', icon: Palette },
  { href: '/catalog', label: 'Catalog & Templates', icon: Package },
  { href: '/extensions', label: 'Web & App Extensions', icon: Puzzle },
  { href: '/developer-hub', label: 'Developer Hub & Pi Mainnet', icon: Code2 },
  { href: '/ai-copilot', label: 'AI Studio & SEO', icon: Sparkles },
];

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-slate-50 text-slate-900 flex min-h-screen antialiased">
        <aside className="w-64 shrink-0 bg-slate-950 text-white flex flex-col justify-between p-4">
          <div>
            <div className="px-2 py-4 border-b border-slate-800">
              <span className="text-lg font-bold tracking-tight">OmniCommerce</span>
              <p className="text-xs text-slate-400 mt-0.5">Central Super-Admin</p>
            </div>

            <nav className="mt-6 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-slate-300 hover:bg-slate-800 hover:text-white transition"
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="p-3 bg-slate-900 rounded-lg text-xs text-slate-400 space-y-1">
            <div>
              Status: <span className="text-emerald-400 font-medium">Multi-Tenant Live</span>
            </div>
            <div className="font-mono text-[11px] text-slate-500">Pi Mainnet + Extensions</div>
          </div>
        </aside>

        <main className="flex-1 p-8 overflow-y-auto">{children}</main>
      </body>
    </html>
  );
}
