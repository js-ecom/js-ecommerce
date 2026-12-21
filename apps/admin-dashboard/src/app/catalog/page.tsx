'use client';

import { useState, useEffect } from 'react';
import { Package, Plus, FileCode, Download, Cpu, Trash2, Edit, Search } from 'lucide-react';

interface ProductItem {
  id: string;
  title: string;
  slug: string;
  kind: 'PHYSICAL' | 'DIGITAL' | 'LIBRARY_TEMPLATE';
  price: number;
  cryptoPriceEth: number;
  stockQty: number;
  assetStorageKey?: string;
  createdAt: string;
}

export default function CatalogManagementPage() {
  const [products, setProducts] = useState<ProductItem[]>([
    {
      id: 'prod_1',
      title: 'Minimalist SaaS Next.js Boilerplate Template',
      slug: 'saas-boilerplate-kit',
      kind: 'LIBRARY_TEMPLATE',
      price: 99.0,
      cryptoPriceEth: 0.032,
      stockQty: 999,
      assetStorageKey: 's3://bucket/templates/saas-v2.zip',
      createdAt: '2026-03-01',
    },
    {
      id: 'prod_2',
      title: 'Organic Cotton Oversized Hoodie',
      slug: 'organic-cotton-hoodie',
      kind: 'PHYSICAL',
      price: 65.0,
      cryptoPriceEth: 0.021,
      stockQty: 142,
      createdAt: '2026-03-02',
    },
  ]);

  const [activeTab, setActiveTab] = useState<'ALL' | 'PHYSICAL' | 'DIGITAL' | 'LIBRARY_TEMPLATE'>('ALL');
  const [searchFilter, setSearchFilter] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);

  // New Product Form State
  const [form, setForm] = useState({
    title: '',
    slug: '',
    kind: 'PHYSICAL' as const,
    price: '',
    cryptoPriceEth: '',
    stockQty: 50,
    description: '',
    assetStorageKey: '',
  });

  const filteredProducts = products.filter((p) => {
    const matchesTab = activeTab === 'ALL' || p.kind === activeTab;
    const matchesSearch = p.title.toLowerCase().includes(searchFilter.toLowerCase());
    return matchesTab && matchesSearch;
  });

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const newProd: ProductItem = {
      id: `prod_${Date.now()}`,
      title: form.title,
      slug: form.slug || form.title.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      kind: form.kind,
      price: parseFloat(form.price) || 0,
      cryptoPriceEth: parseFloat(form.cryptoPriceEth) || 0,
      stockQty: Number(form.stockQty),
      assetStorageKey: form.assetStorageKey,
      createdAt: new Date().toISOString().split('T')[0],
    };

    setProducts([newProd, ...products]);
    setIsModalOpen(false);
    setForm({ title: '', slug: '', kind: 'PHYSICAL', price: '', cryptoPriceEth: '', stockQty: 50, description: '', assetStorageKey: '' });
  };

  return (
    <div className="space-y-6 max-w-7xl">
      {/* Top Header & Action */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white p-6 rounded-xl border shadow-sm">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Package className="w-6 h-6 text-black" />
            Catalog & Product Library Manager
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Manage physical SKUs, secure digital files, and reusable JSON template blueprints across your storefronts.
          </p>
        </div>

        <button
          onClick={() => setIsModalOpen(true)}
          className="flex items-center gap-2 bg-black text-white px-4 py-2.5 rounded-lg text-sm font-semibold hover:bg-gray-800 transition"
        >
          <Plus className="w-4 h-4" /> Add Catalog Item
        </button>
      </div>

      {/* Filter Tabs & Search Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white p-4 rounded-xl border shadow-sm">
        <div className="flex gap-2">
          {(['ALL', 'PHYSICAL', 'DIGITAL', 'LIBRARY_TEMPLATE'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition ${
                activeTab === tab ? 'bg-slate-900 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {tab.replace('_', ' ')}
            </button>
          ))}
        </div>

        <div className="relative w-72">
          <Search className="absolute left-3 top-2.5 w-4 h-4 text-gray-400" />
          <input
            value={searchFilter}
            onChange={(e) => setSearchFilter(e.target.value)}
            placeholder="Search catalog items..."
            className="w-full pl-9 pr-4 py-2 border rounded-lg text-sm bg-gray-50"
          />
        </div>
      </div>

      {/* Products Table */}
      <div className="bg-white rounded-xl border overflow-hidden shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50 border-b text-gray-600 uppercase text-xs tracking-wider">
            <tr>
              <th className="p-4">Item Name</th>
              <th className="p-4">Classification</th>
              <th className="p-4">Fiat Price</th>
              <th className="p-4">Crypto Price</th>
              <th className="p-4">Inventory / Delivery</th>
              <th className="p-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {filteredProducts.map((p) => (
              <tr key={p.id} className="hover:bg-gray-50/50">
                <td className="p-4">
                  <div className="font-semibold text-gray-900">{p.title}</div>
                  <div className="text-xs font-mono text-gray-400">/{p.slug}</div>
                </td>
                <td className="p-4">
                  <span
                    className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                      p.kind === 'PHYSICAL'
                        ? 'bg-blue-100 text-blue-800'
                        : p.kind === 'DIGITAL'
                        ? 'bg-purple-100 text-purple-800'
                        : 'bg-emerald-100 text-emerald-800'
                    }`}
                  >
                    {p.kind.replace('_', ' ')}
                  </span>
                </td>
                <td className="p-4 font-mono font-medium">${p.price.toFixed(2)}</td>
                <td className="p-4 font-mono text-xs text-indigo-600">Ξ {p.cryptoPriceEth} ETH</td>
                <td className="p-4">
                  {p.kind === 'PHYSICAL' ? (
                    <span className="text-gray-700 font-medium">{p.stockQty} in stock</span>
                  ) : (
                    <span className="text-xs font-mono text-emerald-700 bg-emerald-50 px-2 py-1 rounded border border-emerald-200">
                      Encrypted S3 Delivery
                    </span>
                  )}
                </td>
                <td className="p-4 text-right space-x-2">
                  <button className="p-1.5 hover:bg-gray-200 rounded text-gray-600 transition">
                    <Edit className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setProducts(products.filter((item) => item.id !== p.id))}
                    className="p-1.5 hover:bg-red-50 rounded text-red-600 transition"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Modal: Create Catalog Item */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-6 shadow-2xl">
            <div className="flex justify-between items-center border-b pb-4">
              <h2 className="text-lg font-bold">Add New Catalog Item</h2>
              <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-black">✕</button>
            </div>

            <form onSubmit={handleCreateProduct} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase text-gray-600 mb-1">Item Title</label>
                <input
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="e.g., React Native E-Commerce Template"
                  className="w-full p-2.5 border rounded-lg text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase text-gray-600 mb-1">Product Type</label>
                  <select
                    value={form.kind}
                    onChange={(e) => setForm({ ...form, kind: e.target.value as any })}
                    className="w-full p-2.5 border rounded-lg text-sm bg-white"
                  >
                    <option value="PHYSICAL">Physical Product</option>
                    <option value="DIGITAL">Digital Asset</option>
                    <option value="LIBRARY_TEMPLATE">Product Library Template</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-gray-600 mb-1">Stock Quantity</label>
                  <input
                    type="number"
                    value={form.stockQty}
                    onChange={(e) => setForm({ ...form, stockQty: Number(e.target.value) })}
                    className="w-full p-2.5 border rounded-lg text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase text-gray-600 mb-1">Price (USD)</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: e.target.value })}
                    placeholder="49.00"
                    className="w-full p-2.5 border rounded-lg text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-gray-600 mb-1">Crypto Price (ETH)</label>
                  <input
                    type="number"
                    step="0.001"
                    value={form.cryptoPriceEth}
                    onChange={(e) => setForm({ ...form, cryptoPriceEth: e.target.value })}
                    placeholder="0.015"
                    className="w-full p-2.5 border rounded-lg text-sm font-mono"
                  />
                </div>
              </div>

              {form.kind !== 'PHYSICAL' && (
                <div>
                  <label className="block text-xs font-bold uppercase text-gray-600 mb-1">Digital File Storage Key / S3 URI</label>
                  <input
                    value={form.assetStorageKey}
                    onChange={(e) => setForm({ ...form, assetStorageKey: e.target.value })}
                    placeholder="s3://secure-bucket/item.zip"
                    className="w-full p-2.5 border rounded-lg text-sm font-mono bg-blue-50/50"
                  />
                </div>
              )}

              <div className="flex justify-end gap-3 pt-4 border-t">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 border rounded-lg text-sm font-medium hover:bg-gray-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-black text-white rounded-lg text-sm font-semibold hover:bg-gray-800"
                >
                  Save & Index Item
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
