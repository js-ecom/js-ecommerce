'use client';

import React, { useState, type FormEvent } from 'react';

export interface DynamicFieldConfig {
  name: string;
  label: string;
  type?: 'text' | 'email' | 'number' | 'textarea' | 'select';
  placeholder?: string;
  required?: boolean;
  options?: string[];
}

interface DynamicFormProps {
  fields: DynamicFieldConfig[];
  submitLabel?: string;
  onSubmit: (values: Record<string, string>) => Promise<void> | void;
}

export function DynamicForm({
  fields,
  submitLabel = 'Submit',
  onSubmit,
}: DynamicFormProps) {
  const [values, setValues] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (name: string, value: string) => {
    setValues((prev) => ({ ...prev, [name]: value }));
  };

  const handleFormSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await onSubmit(values);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleFormSubmit} className="space-y-4">
      {fields.map((field) => {
        const type = field.type || 'text';
        const val = values[field.name] ?? '';

        return (
          <div key={field.name} className="space-y-1">
            <label className="block text-sm font-medium text-slate-700">
              {field.label}
              {field.required && <span className="text-red-500 ml-0.5">*</span>}
            </label>

            {type === 'textarea' ? (
              <textarea
                rows={4}
                required={field.required}
                placeholder={field.placeholder}
                value={val}
                onChange={(e) => handleChange(field.name, e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
              />
            ) : type === 'select' ? (
              <select
                required={field.required}
                value={val}
                onChange={(e) => handleChange(field.name, e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
              >
                <option value="">Select an option</option>
                {(field.options || []).map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            ) : (
              <input
                type={type}
                required={field.required}
                placeholder={field.placeholder}
                value={val}
                onChange={(e) => handleChange(field.name, e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
              />
            )}
          </div>
        );
      })}

      <button
        type="submit"
        disabled={submitting}
        className="w-full rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
      >
        {submitting ? 'Submitting...' : submitLabel}
      </button>
    </form>
  );
}
