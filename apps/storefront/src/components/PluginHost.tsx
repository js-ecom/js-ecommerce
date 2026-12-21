'use client';

import React, { useEffect, useState } from 'react';
import { CustomPluginManifest, PluginSlot } from '@jsecommerce/extension-sdk';

export interface PluginHostProps {
  apiBaseUrl?: string;
  storeId: string;
  slot: PluginSlot;
  orderId?: string;
  amountPi?: number;
  memo?: string;
}

declare global {
  interface Window {
    __JS_STORE_ID__?: string;
    __JS_API_BASE_URL__?: string;
    __JS_ORDER_ID__?: string;
    __JS_PI_AMOUNT__?: number;
    __JS_PI_MEMO__?: string;
  }
}

export function PluginHost({
  apiBaseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000',
  storeId,
  slot,
  orderId,
  amountPi,
  memo,
}: PluginHostProps) {
  const [plugins, setPlugins] = useState<CustomPluginManifest[]>([]);

  // Fetch installed plugins for this store and slot
  useEffect(() => {
    let active = true;

    fetch(`${apiBaseUrl}/marketplace/plugins`)
      .then((r) => (r.ok ? r.json() : []))
      .then((items: Array<CustomPluginManifest & { installedStoreIds?: string[] }>) => {
        if (!active) return;
        const activeForStore = items.filter(
          (p) => p.slot === slot && (!p.installedStoreIds || p.installedStoreIds.includes(storeId)),
        );
        setPlugins(activeForStore);
      })
      .catch(() => {
        if (active) setPlugins([]);
      });

    return () => {
      active = false;
    };
  }, [apiBaseUrl, storeId, slot]);

  // Publish dynamic orderId & amountPi to window, mount nodes, and notify scripts
  useEffect(() => {
    window.__JS_STORE_ID__ = storeId;
    window.__JS_API_BASE_URL__ = apiBaseUrl;

    if (orderId !== undefined) {
      window.__JS_ORDER_ID__ = orderId;
    }
    if (amountPi !== undefined) {
      window.__JS_PI_AMOUNT__ = amountPi;
    }
    if (memo !== undefined) {
      window.__JS_PI_MEMO__ = memo;
    }

    for (const plugin of plugins) {
      const mountEl = document.getElementById(`plugin-mount-${plugin.id}`);
      if (mountEl) {
        if (orderId !== undefined) {
          mountEl.setAttribute('data-order-id', orderId);
        }
        if (amountPi !== undefined) {
          mountEl.setAttribute('data-amount-pi', String(amountPi));
        }
        if (memo !== undefined) {
          mountEl.setAttribute('data-memo', memo);
        }
      }

      if (!plugin.entryUrl || !plugin.entryUrl.startsWith('/')) continue;
        const entryUrl: string = plugin.entryUrl;

      const existingScript = document.querySelector<HTMLScriptElement>(
        `script[data-plugin-id="${plugin.id}"]`,
      );

      if (!existingScript) {
        const script = document.createElement('script');
        script.src = entryUrl;
        script.async = true;
        script.dataset.pluginId = plugin.id;
        script.dataset.storeId = storeId;
        script.dataset.apiBaseUrl = apiBaseUrl;
        if (orderId !== undefined) script.dataset.orderId = orderId;
        if (amountPi !== undefined) script.dataset.amountPi = String(amountPi);
        document.body.appendChild(script);
      } else {
        existingScript.dataset.storeId = storeId;
        existingScript.dataset.apiBaseUrl = apiBaseUrl;
        if (orderId !== undefined) existingScript.dataset.orderId = orderId;
        if (amountPi !== undefined) existingScript.dataset.amountPi = String(amountPi);
      }
    }

    window.dispatchEvent(
      new CustomEvent('js:checkout-context-updated', {
        detail: { storeId, slot, orderId, amountPi, memo },
      }),
    );
  }, [plugins, storeId, slot, apiBaseUrl, orderId, amountPi, memo]);

  if (plugins.length === 0) return null;

  return (
    <div data-plugin-slot={slot} className="space-y-2">
      {plugins.map((plugin) => (
        <div
          key={plugin.id}
          id={`plugin-mount-${plugin.id}`}
          data-order-id={orderId ?? ''}
          data-amount-pi={amountPi !== undefined ? String(amountPi) : ''}
          data-memo={memo ?? ''}
          className="rounded-lg border border-slate-200 bg-white p-3 text-xs text-slate-600"
        >
          Extension loaded: <strong>{plugin.name}</strong> (v{plugin.version})
        </div>
      ))}
    </div>
  );
}
