'use client';

import React, { useEffect, useState } from 'react';
import { CustomPluginManifest, PluginSlot } from '@jsecommerce/extension-sdk';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

export default function DeveloperHubPage() {
  const [storeId, setStoreId] = useState('js-hardware-store');
  const [plugins, setPlugins] = useState<Array<CustomPluginManifest & { installedStoreIds?: string[] }>>([]);
  const [form, setForm] = useState({
    id: '',
    name: '',
    version: '1.0.0',
    author: '',
    category: 'pi-mainnet' as CustomPluginManifest['category'],
    priceUsd: 0,
    slot: 'storefront.checkout.payment_methods' as PluginSlot,
    entryUrl: '/plugins/custom-extension.js',
    piMainnetCompatible: true,
  });
  const [message, setMessage] = useState<string | null>(null);

  const loadPlugins = async () => {
    const res = await fetch(`${API_BASE_URL}/marketplace/plugins`);
    if (res.ok) {
      setPlugins(await res.json());
    }
  };

  useEffect(() => {
    loadPlugins();
  }, []);

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    const res = await fetch(`${API_BASE_URL}/marketplace/plugins`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...form,
        priceUsd: Number(form.priceUsd),
        permissions: ['read:orders', 'write:orders', 'pi:payments'],
      }),
    });
    if (res.ok) {
      setMessage('Plugin published to Developer Hub & Marketplace.');
      await loadPlugins();
    } else {
      setMessage('Failed to publish plugin. Check manifest fields.');
    }
  };

  const handleInstall = async (pluginId: string) => {
    const res = await fetch(`${API_BASE_URL}/marketplace/plugins/${pluginId}/install`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ storeId }),
    });
    if (res.ok) {
      setMessage(`Installed "${pluginId}" on store "${storeId}".`);
      await loadPlugins();
    }
  };

  return (
    <div className="mx-auto max-w-5xl p-8 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b pb-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Developer Hub & Plugin Marketplace</h1>
          <p className="text-sm text-slate-600">
            Build custom JS extensions, publish to the marketplace, and deploy Pi Network Mainnet apps.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <label className="text-xs font-medium text-slate-600">Target Store ID:</label>
          <input
            value={storeId}
            onChange={(e) => setStoreId(e.target.value)}
            className="rounded-md border px-3 py-1.5 text-sm"
          />
        </div>
      </div>

      {message && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {message}
        </div>
      )}

      <div className="grid gap-8 md:grid-cols-2">
        <form onSubmit={handlePublish} className="rounded-xl border bg-white p-6 space-y-4">
          <h2 className="text-lg font-semibold">Publish Custom JS Plugin</h2>
          <input
            required
            placeholder="Plugin ID (e.g. pi-loyalty-booster)"
            value={form.id}
            onChange={(e) => setForm({ ...form, id: e.target.value })}
            className="w-full rounded-lg border p-2.5 text-sm"
          />
          <input
            required
            placeholder="Plugin Name"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="w-full rounded-lg border p-2.5 text-sm"
          />
          <div className="grid grid-cols-2 gap-3">
            <input
              required
              placeholder="Version (1.0.0)"
              value={form.version}
              onChange={(e) => setForm({ ...form, version: e.target.value })}
              className="rounded-lg border p-2.5 text-sm"
            />
            <input
              required
              placeholder="Author / Studio"
              value={form.author}
              onChange={(e) => setForm({ ...form, author: e.target.value })}
              className="rounded-lg border p-2.5 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <select
              value={form.category}
              onChange={(e) =>
                setForm({ ...form, category: e.target.value as CustomPluginManifest['category'] })
              }
              className="rounded-lg border p-2.5 text-sm"
            >
              <option value="pi-mainnet">Pi Mainnet</option>
              <option value="payments">Payments</option>
              <option value="marketing">Marketing</option>
              <option value="analytics">Analytics</option>
            </select>
            <input
              type="number"
              min="0"
              step="0.01"
              placeholder="Price USD (0 = Free)"
              value={form.priceUsd}
              onChange={(e) => setForm({ ...form, priceUsd: Number(e.target.value) })}
              className="rounded-lg border p-2.5 text-sm"
            />
          </div>
          <select
            value={form.slot}
            onChange={(e) => setForm({ ...form, slot: e.target.value as PluginSlot })}
            className="w-full rounded-lg border p-2.5 text-sm"
          >
            <option value="storefront.checkout.payment_methods">Checkout Payment Methods Slot</option>
            <option value="storefront.product.after_price">Product Price Slot</option>
            <option value="storefront.header.actions">Header Actions Slot</option>
            <option value="admin.sidebar.items">Admin Sidebar Slot</option>
          </select>
          <input
            required
            placeholder="JS Entry URL (e.g. /plugins/pi-loyalty.js)"
            value={form.entryUrl}
            onChange={(e) => setForm({ ...form, entryUrl: e.target.value })}
            className="w-full rounded-lg border p-2.5 font-mono text-sm"
          />
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={form.piMainnetCompatible}
              onChange={(e) => setForm({ ...form, piMainnetCompatible: e.target.checked })}
            />
            Pi Network Mainnet Compatible
          </label>
          <button
            type="submit"
            className="w-full rounded-lg bg-slate-900 py-2.5 text-sm font-medium text-white hover:bg-slate-800"
          >
            Publish to Marketplace
          </button>
        </form>

        <div className="rounded-xl border bg-white p-6 space-y-4">
          <h2 className="text-lg font-semibold">Marketplace & Installed Plugins</h2>
          <div className="space-y-3">
            {plugins.map((plugin) => {
              const installed = plugin.installedStoreIds?.includes(storeId);
              return (
                <div
                  key={plugin.id}
                  className="flex items-center justify-between rounded-lg border p-4"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-slate-900">{plugin.name}</span>
                      <span className="rounded bg-slate-100 px-2 py-0.5 text-xs text-slate-600">
                        v{plugin.version}
                      </span>
                      {plugin.piMainnetCompatible && (
                        <span className="rounded bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800">
                          Pi Mainnet
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 mt-1">
                      by {plugin.author} Â· {plugin.priceUsd === 0 ? 'Free' : `$${plugin.priceUsd}`}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleInstall(plugin.id)}
                    className={`rounded-lg px-3.5 py-1.5 text-xs font-medium ${
                      installed
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-slate-900 text-white hover:bg-slate-800'
                    }`}
                  >
                    {installed ? 'Installed' : 'Install'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
