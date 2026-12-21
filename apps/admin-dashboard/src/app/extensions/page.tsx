'use client';

import { useState } from 'react';

export default function ExtensionsHubPage() {
  const [ext, setExt] = useState({
    name: '',
    webpageScriptUrl: '',
    appDeepLinkUrl: '',
    webhookTargetUrl: '',
  });

  const handleRegisterExtension = async (e: React.FormEvent) => {
    e.preventDefault();
    await fetch('/api/extensions/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(ext),
    });
    alert('Extension registered across Storefront Web & Mobile/Desktop Apps!');
  };

  return (
    <div className="max-w-2xl bg-white p-8 rounded-xl border space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Webpage & Multi-OS App Extensions</h1>
        <p className="text-sm text-gray-500">
          Connect external script URLs, mobile app deep-links, and real-time order webhooks.
        </p>
      </div>

      <form onSubmit={handleRegisterExtension} className="space-y-4">
        <div>
          <label className="block text-sm font-medium mb-1">Extension Name</label>
          <input
            required
            placeholder="Loyalty Rewards & AI Chat Widget"
            value={ext.name}
            onChange={(e) => setExt({ ...ext, name: e.target.value })}
            className="w-full p-2.5 border rounded-lg"
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Storefront Webpage Script URL</label>
          <input
            placeholder="https://cdn.example.com/widget.js"
            value={ext.webpageScriptUrl}
            onChange={(e) => setExt({ ...ext, webpageScriptUrl: e.target.value })}
            className="w-full p-2.5 border rounded-lg font-mono text-sm"
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Mobile / Desktop App Plugin URL</label>
          <input
            placeholder="jsecommerce://extensions/loyalty"
            value={ext.appDeepLinkUrl}
            onChange={(e) => setExt({ ...ext, appDeepLinkUrl: e.target.value })}
            className="w-full p-2.5 border rounded-lg font-mono text-sm"
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Integration Webhook URL</label>
          <input
            placeholder="https://api.partner.com/webhooks/orders"
            value={ext.webhookTargetUrl}
            onChange={(e) => setExt({ ...ext, webhookTargetUrl: e.target.value })}
            className="w-full p-2.5 border rounded-lg font-mono text-sm"
          />
        </div>

        <button type="submit" className="w-full bg-slate-900 text-white py-3 rounded-lg font-medium">
          Install & Activate Extension
        </button>
      </form>
    </div>
  );
}
