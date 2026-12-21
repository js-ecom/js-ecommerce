'use client';

import { useState } from 'react';

export default function StoresManagerPage() {
  const [stores, setStores] = useState([
    {
      id: 'st_1',
      name: 'Urban Fashion India',
      localDbUrl: 'fashionstore.local',
      customDomain: 'shop.urbanfashion.in',
      currency: 'INR',
      rails: ['UPI', 'STRIPE', 'CRYPTO'],
    },
    {
      id: 'st_2',
      name: 'DevTemplates Marketplace',
      localDbUrl: 'digitalassets.local',
      customDomain: 'templates.devhub.io',
      currency: 'USD',
      rails: ['STRIPE', 'CRYPTO'],
    },
  ]);

  const [newStore, setNewStore] = useState({
    name: '',
    slug: '',
    localDbUrl: '',
    customDomain: '',
    defaultCurrency: 'USD',
  });

  const handleCreateStore = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/stores', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newStore),
    });
    if (res.ok) {
      const created = await res.json();
      setStores([...stores, created]);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold">Multi-Storefront & Domain Controller</h1>
        <p className="text-sm text-gray-500">
          Launch isolated storefronts with custom domains and local DB URLs from one admin panel.
        </p>
      </div>

      {/* Create New Storefront Form */}
      <form onSubmit={handleCreateStore} className="bg-white p-6 rounded-xl border grid grid-cols-5 gap-4 items-end">
        <div>
          <label className="block text-xs font-medium mb-1">Store Name</label>
          <input
            required
            placeholder="Tech Gadgets"
            value={newStore.name}
            onChange={(e) => setNewStore({ ...newStore, name: e.target.value })}
            className="w-full p-2 border rounded-lg text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Local DB URL</label>
          <input
            required
            placeholder="gadgets.local"
            value={newStore.localDbUrl}
            onChange={(e) => setNewStore({ ...newStore, localDbUrl: e.target.value })}
            className="w-full p-2 border rounded-lg text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Live Custom Domain</label>
          <input
            placeholder="store.gadgets.com"
            value={newStore.customDomain}
            onChange={(e) => setNewStore({ ...newStore, customDomain: e.target.value })}
            className="w-full p-2 border rounded-lg text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Base Currency</label>
          <select
            value={newStore.defaultCurrency}
            onChange={(e) => setNewStore({ ...newStore, defaultCurrency: e.target.value })}
            className="w-full p-2 border rounded-lg text-sm"
          >
            <option value="USD">USD ($)</option>
            <option value="INR">INR (₹)</option>
            <option value="EUR">EUR (€)</option>
          </select>
        </div>
        <button type="submit" className="bg-black text-white py-2 px-4 rounded-lg text-sm font-medium">
          + Launch Storefront
        </button>
      </form>

      {/* Active Storefronts Table */}
      <div className="bg-white rounded-xl border overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50 border-b">
            <tr>
              <th className="p-4">Storefront</th>
              <th className="p-4">Local DB URL</th>
              <th className="p-4">Production Domain</th>
              <th className="p-4">Currency</th>
              <th className="p-4">Payment Rails</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {stores.map((s) => (
              <tr key={s.id}>
                <td className="p-4 font-semibold">{s.name}</td>
                <td className="p-4 font-mono text-xs text-blue-600">http://{s.localDbUrl}:3000</td>
                <td className="p-4 font-mono text-xs">{s.customDomain}</td>
                <td className="p-4">{s.currency}</td>
                <td className="p-4 flex gap-1">
                  {s.rails.map((r) => (
                    <span key={r} className="px-2 py-0.5 bg-gray-100 rounded text-xs font-medium">
                      {r}
                    </span>
                  ))}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
