'use client';

import { useEffect, useRef, useState } from 'react';
import grapesjs, { Editor } from 'grapesjs';
import 'grapesjs/dist/css/grapes.min.css';

export default function VisualPageBuilder() {
  const editorRef = useRef<Editor | null>(null);
  const [selectedPagePath, setSelectedPagePath] = useState('/');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (editorRef.current) return;

    const editor = grapesjs.init({
      container: '#gjs-canvas',
      height: '75vh',
      width: 'auto',
      storageManager: false,
      blockManager: {
        blocks: [
          {
            id: 'hero-banner',
            label: 'Hero Section',
            content: `<section class="p-16 text-center bg-slate-900 text-white">
              <h1 class="text-4xl font-bold">New Collection 2026</h1>
              <p class="mt-3 text-slate-300">AI-curated products with instant global shipping.</p>
            </section>`,
          },
          {
            id: 'product-grid',
            label: 'Dynamic Product Grid',
            content: `<div data-widget="product-grid" class="p-8 grid grid-cols-3 gap-6">
              <div class="border p-4 rounded">Product Card Slot</div>
            </div>`,
          },
          {
            id: 'custom-form-slot',
            label: 'Form Manager Embed',
            content: `<div data-form-slug="contact-us" class="p-6 border-2 border-dashed rounded-lg text-center">
              [Embedded Custom Form: contact-us]
            </div>`,
          },
        ],
      },
    });

    editorRef.current = editor;
  }, []);

  const handleSaveTemplate = async () => {
    if (!editorRef.current) return;
    setSaving(true);

    const payload = {
      path: selectedPagePath,
      layoutJson: {
        html: editorRef.current.getHtml(),
        css: editorRef.current.getCss(),
      },
    };

    await fetch('/api/templates/publish', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    setSaving(false);
    alert(`Published page template for route: ${selectedPagePath}`);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between bg-white p-4 rounded-xl border">
        <div className="flex items-center gap-4">
          <h1 className="text-lg font-bold">Multi-Page Template & Form Editor</h1>
          <select
            value={selectedPagePath}
            onChange={(e) => setSelectedPagePath(e.target.value)}
            className="border rounded-lg px-3 py-1.5 text-sm font-mono"
          >
            <option value="/">/ (Home Page)</option>
            <option value="/about">/about (About Us)</option>
            <option value="/shop">/shop (Catalog Page)</option>
            <option value="/contact">/contact (Form Page)</option>
          </select>
        </div>

        <button
          onClick={handleSaveTemplate}
          disabled={saving}
          className="bg-emerald-600 text-white px-5 py-2 rounded-lg text-sm font-semibold hover:bg-emerald-700"
        >
          {saving ? 'Publishing...' : 'Publish Page to Storefront'}
        </button>
      </div>

      {/* GrapesJS Drag-and-Drop Canvas */}
      <div id="gjs-canvas" className="border rounded-xl overflow-hidden shadow-sm" />
    </div>
  );
}
