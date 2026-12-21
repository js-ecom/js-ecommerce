'use client';

import { useState } from 'react';
import { Sparkles, Search, Database, Send, CheckCircle2, Copy } from 'lucide-react';

interface SeoResult {
  seoTitle: string;
  metaDescription: string;
  keywords: string[];
  enhancedDescription: string;
  jsonLdSnippet: string;
}

export default function AiCopilotPage() {
  const [selectedStore, setSelectedStore] = useState('fashionstore.local');
  const [productTitle, setProductTitle] = useState('');
  const [rawNotes, setRawNotes] = useState('');
  const [seoResult, setSeoResult] = useState<SeoResult | null>(null);
  const [loadingSeo, setLoadingSeo] = useState(false);

  // Vector Search & Re-indexing state
  const [indexing, setIndexing] = useState(false);
  const [indexedCount, setIndexedCount] = useState<number | null>(null);
  const [semanticQuery, setSemanticQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Array<{ id: string; title: string; similarity: number }>>([]);

  // Copilot Assistant state
  const [prompt, setPrompt] = useState('');
  const [messages, setMessages] = useState<Array<{ role: 'user' | 'assistant'; content: string }>>([
    {
      role: 'assistant',
      content: 'Ask me to optimize storefront conversion rates, generate multi-currency pricing tiers, or audit page SEO.',
    },
  ]);
  const [chatLoading, setChatLoading] = useState(false);

  const handleGenerateSeo = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoadingSeo(true);
    try {
      const res = await fetch('/api/ai-copilot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'GENERATE_SEO',
          storeDomain: selectedStore,
          title: productTitle,
          notes: rawNotes,
        }),
      });
      const data = await res.json();
      setSeoResult(data);
    } finally {
      setLoadingSeo(false);
    }
  };

  const handleReindexVectors = async () => {
    setIndexing(true);
    try {
      const res = await fetch('/api/ai-copilot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'REINDEX_PGVECTOR',
          storeDomain: selectedStore,
        }),
      });
      const data = await res.json();
      setIndexedCount(data.indexed ?? 0);
    } finally {
      setIndexing(false);
    }
  };

  const handleSemanticTest = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/ai-copilot', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'SEMANTIC_SEARCH',
        storeDomain: selectedStore,
        query: semanticQuery,
      }),
    });
    const data = await res.json();
    setSearchResults(data.matches || []);
  };

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim()) return;

    const userMsg = { role: 'user' as const, content: prompt };
    setMessages((prev) => [...prev, userMsg]);
    setPrompt('');
    setChatLoading(true);

    try {
      const res = await fetch('/api/ai-copilot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'COPILOT_CHAT',
          storeDomain: selectedStore,
          messages: [...messages, userMsg],
        }),
      });
      const data = await res.json();
      setMessages((prev) => [...prev, { role: 'assistant', content: data.reply }]);
    } finally {
      setChatLoading(false);
    }
  };

  return (
    <div className="space-y-8 max-w-6xl">
      {/* Header & Storefront Selector */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white p-6 rounded-xl border shadow-sm">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Sparkles className="w-6 h-6 text-purple-600" />
            AI Studio, Auto-SEO & Vector Search
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Generate structured SEO metadata, sync pgvector embeddings, and run AI merchandising workflows.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <label className="text-xs font-semibold uppercase tracking-wider text-gray-500">Target Storefront:</label>
          <select
            value={selectedStore}
            onChange={(e) => setSelectedStore(e.target.value)}
            className="border rounded-lg px-3 py-2 text-sm font-mono bg-gray-50"
          >
            <option value="fashionstore.local">fashionstore.local</option>
            <option value="digitalassets.local">digitalassets.local</option>
            <option value="gadgets.local">gadgets.local</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left Column: Auto-SEO & Product Copy Generator */}
        <div className="bg-white p-6 rounded-xl border shadow-sm space-y-5">
          <h2 className="text-lg font-bold">1. AI Product Copy & Schema.org SEO</h2>
          <form onSubmit={handleGenerateSeo} className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1">Product / Library Template Name</label>
              <input
                required
                value={productTitle}
                onChange={(e) => setProductTitle(e.target.value)}
                placeholder="e.g., Handloom Linen Kurta Set or Next.js SaaS Starter"
                className="w-full p-2.5 border rounded-lg text-sm"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Key Features, Materials, or License Specs</label>
              <textarea
                rows={3}
                value={rawNotes}
                onChange={(e) => setRawNotes(e.target.value)}
                placeholder="Breathable organic linen, express shipping across India, supports UPI & Crypto..."
                className="w-full p-2.5 border rounded-lg text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={loadingSeo}
              className="w-full bg-purple-600 text-white py-2.5 rounded-lg text-sm font-semibold hover:bg-purple-700 disabled:opacity-50"
            >
              {loadingSeo ? 'Generating SEO & Structured Data...' : 'Generate Copy & JSON-LD SEO'}
            </button>
          </form>

          {seoResult && (
            <div className="p-4 bg-slate-50 rounded-lg border space-y-3 text-sm">
              <div>
                <span className="text-xs font-bold text-slate-500 uppercase">Meta Title (60 chars)</span>
                <p className="font-semibold text-slate-900">{seoResult.seoTitle}</p>
              </div>
              <div>
                <span className="text-xs font-bold text-slate-500 uppercase">Meta Description</span>
                <p className="text-slate-700">{seoResult.metaDescription}</p>
              </div>
              <div>
                <span className="text-xs font-bold text-slate-500 uppercase">Enhanced Storefront Copy</span>
                <p className="text-slate-700 leading-relaxed">{seoResult.enhancedDescription}</p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {seoResult.keywords?.map((kw) => (
                  <span key={kw} className="px-2 py-0.5 bg-purple-100 text-purple-800 rounded text-xs">
                    #{kw}
                  </span>
                ))}
              </div>
              <button
                type="button"
                onClick={() => navigator.clipboard.writeText(JSON.stringify(seoResult, null, 2))}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-black"
              >
                <Copy className="w-3.5 h-3.5" /> Copy JSON Payload
              </button>
            </div>
          )}
        </div>

        {/* Right Column: pgvector Semantic Search & AI Merchandising Chat */}
        <div className="space-y-6">
          {/* pgvector Sync & Test */}
          <div className="bg-white p-6 rounded-xl border shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold flex items-center gap-2">
                <Database className="w-4 h-4 text-emerald-600" />
                2. pgvector Semantic Search Engine
              </h2>
              <button
                onClick={handleReindexVectors}
                disabled={indexing}
                className="px-3 py-1.5 bg-slate-900 text-white rounded-lg text-xs font-semibold hover:bg-slate-800"
              >
                {indexing ? 'Syncing Embeddings...' : 'Sync Store Vectors'}
              </button>
            </div>

            {indexedCount !== null && (
              <p className="text-xs text-emerald-700 flex items-center gap-1.5 bg-emerald-50 p-2 rounded">
                <CheckCircle2 className="w-4 h-4" /> Successfully embedded {indexedCount} catalog items into PostgreSQL.
              </p>
            )}

            <form onSubmit={handleSemanticTest} className="flex gap-2">
              <input
                value={semanticQuery}
                onChange={(e) => setSemanticQuery(e.target.value)}
                placeholder="Test natural language search (e.g., 'gift for developer under $50')"
                className="flex-1 p-2 border rounded-lg text-sm"
              />
              <button type="submit" className="px-4 py-2 border rounded-lg text-sm font-medium hover:bg-gray-50 flex items-center gap-1">
                <Search className="w-4 h-4" /> Test
              </button>
            </form>

            {searchResults.length > 0 && (
              <ul className="divide-y border rounded-lg text-xs">
                {searchResults.map((item) => (
                  <li key={item.id} className="p-2.5 flex justify-between items-center">
                    <span className="font-medium">{item.title}</span>
                    <span className="font-mono text-emerald-700">
                      {(item.similarity * 100).toFixed(1)}% match
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Merchandising Copilot */}
          <div className="bg-white p-6 rounded-xl border shadow-sm flex flex-col h-80">
            <h2 className="text-lg font-bold mb-3">3. Storefront AI Copilot</h2>
            <div className="flex-1 overflow-y-auto space-y-3 pr-1 mb-3">
              {messages.map((m, idx) => (
                <div
                  key={idx}
                  className={`p-3 rounded-lg text-sm ${
                    m.role === 'user'
                      ? 'bg-slate-900 text-white ml-10'
                      : 'bg-gray-100 text-gray-800 mr-10'
                  }`}
                >
                  {m.content}
                </div>
              ))}
              {chatLoading && <div className="text-xs text-gray-400">Thinking...</div>}
            </div>

            <form onSubmit={handleSendChat} className="flex gap-2">
              <input
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Ask AI about pricing, bundles, or SEO..."
                className="flex-1 p-2 border rounded-lg text-sm"
              />
              <button
                type="submit"
                disabled={chatLoading}
                className="px-4 py-2 bg-black text-white rounded-lg text-sm font-medium flex items-center gap-1"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
