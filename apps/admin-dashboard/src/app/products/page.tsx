'use client';

import { useState } from 'react';

export default function ProductsCatalogPage() {
  const [kind, setKind] = useState<'PHYSICAL' | 'DIGITAL' | 'LIBRARY_TEMPLATE'>('PHYSICAL');
  const [title, setTitle] = useState('');
  const [price, setPrice] = useState('');
  const [cryptoEth, setCryptoEth] = useState('');
  const [aiSeoPreview, setAiSeoPreview] = useState<string | null>(null);

  const generateAiSeo = async () => {
    const res = await fetch('/api/ai/generate-seo', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title, kind }),
    });
    const data = await res.json();
    setAiSeoPreview(`${data.seoTitle} — ${data.metaDescription}`);
  };

  return (
    <div className="max-w-3xl bg-white p-8 rounded-xl border space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Add Product / Template Library Item</h1>
        <p className="text-sm text-gray-500">
          Supports physical shipping SKUs, encrypted digital downloads, and reusable product library templates.
        </p>
      </div>

      <div className="flex gap-3">
        {(['PHYSICAL', 'DIGITAL', 'LIBRARY_TEMPLATE'] as const).map((type) => (
          <button
            key={type}
            type="button"
            onClick={() => setKind(type)}
            className={`px-4 py-2 rounded-lg text-xs font-bold border ${
              kind === type ? 'bg-black text-white' : 'bg-gray-50 text-gray-700'
            }`}
          >
            {type.replace('_', ' ')}
          </button>
        ))}
      </div>

      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium mb-1">Product / Template Title</label>
          <div className="flex gap-2">
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Minimalist SaaS Storefront Kit"
              className="flex-1 p-2.5 border rounded-lg"
            />
            <button
              type="button"
              onClick={generateAiSeo}
              className="px-4 py-2 bg-purple-600 text-white rounded-lg text-sm font-medium"
            >
              AI Auto-SEO
            </button>
          </div>
          {aiSeoPreview && (
            <p className="mt-2 p-2.5 bg-purple-50 text-purple-900 text-xs rounded border border-purple-200">
              {aiSeoPreview}
            </p>
          )}
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-1">Fiat Price (USD / INR)</label>
            <input
              type="number"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="49.00"
              className="w-full p-2.5 border rounded-lg"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Crypto Price (ETH)</label>
            <input
              type="text"
              value={cryptoEth}
              onChange={(e) => setCryptoEth(e.target.value)}
              placeholder="0.015"
              className="w-full p-2.5 border rounded-lg"
            />
          </div>
        </div>

        {kind === 'PHYSICAL' && (
          <div className="grid grid-cols-2 gap-4 p-4 bg-gray-50 rounded-lg border">
            <input placeholder="Weight (grams) for Shippo/Shiprocket" className="p-2 border rounded bg-white text-sm" />
            <input placeholder="Stock Quantity" type="number" className="p-2 border rounded bg-white text-sm" />
          </div>
        )}

        {kind !== 'PHYSICAL' && (
          <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
            <label className="block text-xs font-semibold text-blue-900 mb-1">
              Upload Digital Asset (.zip / .pdf) or Template JSON Blueprint
            </label>
            <input type="file" className="text-sm" />
          </div>
        )}

        <button className="w-full bg-black text-white py-3 rounded-lg font-semibold">
          Save & Index in Vector Search
        </button>
      </div>
    </div>
  );
}
