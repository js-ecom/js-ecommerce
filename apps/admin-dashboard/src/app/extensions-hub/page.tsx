'use client';

import { useState, type FormEvent } from 'react';

interface RegisteredExtension {
  id: string;
  name: string;
  slug: string;
  webpageScriptUrl?: string;
  appDeepLinkUrl?: string;
  webhookTargetUrl?: string;
  isActive?: boolean;
}

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

export default function ExtensionsHubPage() {
  const [storeId, setStoreId] = useState('js-hardware-store');
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [description, setDescription] = useState('');
  const [webpageScriptUrl, setWebpageScriptUrl] = useState('');
  const [appDeepLinkUrl, setAppDeepLinkUrl] = useState('');
  const [webhookTargetUrl, setWebhookTargetUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [installedList, setInstalledList] = useState<RegisteredExtension[]>([]);

  const toSlug = (value: string) =>
    value
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');

  const handleNameChange = (value: string) => {
    setName(value);
    if (!slug || slug === toSlug(name)) {
      setSlug(toSlug(value));
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!storeId.trim() || !name.trim()) return;

    setSubmitting(true);
    setStatusMessage(null);

    const normalizedSlug = toSlug(slug || name);
    const payload = {
      name: name.trim(),
      slug: normalizedSlug,
      description: description.trim(),
      webpageScriptUrl: webpageScriptUrl.trim() || undefined,
      appDeepLinkUrl: appDeepLinkUrl.trim() || undefined,
      webhookTargetUrl: webhookTargetUrl.trim() || undefined,
      scopes: ['read:orders', 'write:products'],
    };

    try {
      const res = await fetch(
        `${API_BASE_URL}/extensions/${encodeURIComponent(storeId.trim())}/install`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        },
      );

      if (!res.ok) {
        const text = await res.text();
        throw new Error(text || `Request failed (${res.status})`);
      }

      const data = await res.json();
      const extRecord: RegisteredExtension = data?.extension
        ? {
            id: data.extension.id || `${normalizedSlug}-${Date.now()}`,
            name: data.extension.name || payload.name,
            slug: data.extension.slug || normalizedSlug,
            webpageScriptUrl: data.extension.webpageScriptUrl ?? payload.webpageScriptUrl,
            appDeepLinkUrl: data.extension.appDeepLinkUrl ?? payload.appDeepLinkUrl,
            webhookTargetUrl: data.extension.webhookTargetUrl ?? payload.webhookTargetUrl,
            isActive: data.isActive ?? true,
          }
        : {
            id: `${normalizedSlug}-${Date.now()}`,
            ...payload,
            isActive: true,
          };

      setInstalledList((prev) => [extRecord, ...prev]);
      setStatusMessage(`Installed "${extRecord.name}" (${extRecord.slug}) for store "${storeId}".`);
      setName('');
      setSlug('');
      setDescription('');
      setWebpageScriptUrl('');
      setAppDeepLinkUrl('');
      setWebhookTargetUrl('');
    } catch (err) {
      setStatusMessage(
        err instanceof Error ? err.message : 'Failed to install extension on API Gateway.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Extensions Hub — Web Scripts, App Deep Links &amp; Webhooks
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Register and activate storefront script bundles, native app deep links, and HMAC-signed webhook endpoints per store.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white border border-slate-200 rounded-xl p-6 space-y-4 shadow-xs"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
              Target Store ID
            </label>
            <input
              required
              value={storeId}
              onChange={(e) => setStoreId(e.target.value)}
              placeholder="js-hardware-store"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
              Extension Name
            </label>
            <input
              required
              value={name}
              onChange={(e) => handleNameChange(e.target.value)}
              placeholder="Loyalty & Pi Checkout Booster"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
              Slug
            </label>
            <input
              required
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              placeholder="loyalty-pi-booster"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
              Description
            </label>
            <input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Injects storefront widget and listens for order/payment events"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
            Storefront Webpage Script URL
          </label>
          <input
            value={webpageScriptUrl}
            onChange={(e) => setWebpageScriptUrl(e.target.value)}
            placeholder="/plugins/pi-mainnet-checkout.js or https://cdn.example.com/plugin.js"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
              Mobile / Desktop App Deep Link URL
            </label>
            <input
              value={appDeepLinkUrl}
              onChange={(e) => setAppDeepLinkUrl(e.target.value)}
              placeholder="jsecommerce://extensions/loyalty"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
              Webhook Target URL
            </label>
            <input
              value={webhookTargetUrl}
              onChange={(e) => setWebhookTargetUrl(e.target.value)}
              placeholder="https://example.com/webhooks/jsecommerce"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
            />
          </div>
        </div>

        <div className="flex items-center justify-between pt-2">
          <span className="text-xs text-slate-500 font-mono">
            POST {API_BASE_URL}/extensions/:storeId/install
          </span>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
          >
            {submitting ? 'Installing...' : 'Register & Install Extension'}
          </button>
        </div>

        {statusMessage && (
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-800">
            {statusMessage}
          </div>
        )}
      </form>

      {installedList.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
          <h2 className="text-base font-bold text-slate-900">Recently Installed in Session</h2>
          <div className="divide-y divide-slate-100 text-sm">
            {installedList.map((item) => (
              <div key={item.id} className="py-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-semibold text-slate-900">
                    {item.name}{' '}
                    <span className="font-mono text-xs text-slate-500">({item.slug})</span>
                  </div>
                  <div className="text-xs font-mono text-slate-500 mt-0.5">
                    {[
                      item.webpageScriptUrl && `script: ${item.webpageScriptUrl}`,
                      item.appDeepLinkUrl && `app: ${item.appDeepLinkUrl}`,
                      item.webhookTargetUrl && `webhook: ${item.webhookTargetUrl}`,
                    ]
                      .filter(Boolean)
                      .join(' · ') || 'No URLs configured'}
                  </div>
                </div>
                <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                  Active
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
