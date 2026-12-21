'use client';

import React, { useState } from 'react';
import { DynamicForm, type DynamicFieldConfig } from './DynamicForm';

interface FormRendererProps {
  formId: string;
  title: string;
  fields: DynamicFieldConfig[];
  endpoint?: string;
}

export function FormRenderer({
  formId,
  title,
  fields,
  endpoint,
}: FormRendererProps) {
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
  const targetUrl = endpoint || `${apiBase}/forms/${encodeURIComponent(formId)}/submit`;

  const handleSubmit = async (values: Record<string, string>) => {
    setError(null);
    const res = await fetch(targetUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ formId, values }),
    });

    if (!res.ok) {
      setError(`Submission failed (${res.status}).`);
      return;
    }

    setSubmitted(true);
  };

  if (submitted) {
    return (
      <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-6 text-center">
        <h3 className="text-base font-bold text-emerald-900">Submission Received</h3>
        <p className="mt-1 text-sm text-emerald-700">
          Thanks! Your response for <strong>{title}</strong> has been recorded.
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
      <h2 className="mb-4 text-lg font-bold text-slate-900">{title}</h2>
      <DynamicForm fields={fields} onSubmit={handleSubmit} />
      {error && <p className="mt-3 text-xs font-medium text-red-600">{error}</p>}
    </div>
  );
}
