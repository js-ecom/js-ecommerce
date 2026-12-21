'use client';

import { useState } from 'react';

export default function KybOnboardingPage() {
  const [status, setStatus] = useState<'UNVERIFIED' | 'PENDING_REVIEW'>('UNVERIFIED');
  const [form, setForm] = useState({
    legalName: '',
    registrationNumber: '',
    countryCode: 'IN',
    businessType: 'PVT_LTD',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/compliance/register-kyb', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    });
    if (res.ok) setStatus('PENDING_REVIEW');
  };

  return (
    <div className="max-w-2xl bg-white p-8 rounded-xl border shadow-sm">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Business Registration & KYB</h1>
          <p className="text-sm text-gray-500">Verify legal entity to unlock Fiat, UPI & Crypto payouts.</p>
        </div>
        <span className="px-3 py-1 text-xs font-semibold rounded-full bg-amber-100 text-amber-800">
          {status}
        </span>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium mb-1">Registered Legal Business Name</label>
          <input
            required
            value={form.legalName}
            onChange={(e) => setForm({ ...form, legalName: e.target.value })}
            placeholder="Acme Retail Technologies Pvt Ltd"
            className="w-full p-2.5 border rounded-lg"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-1">Country</label>
            <select
              value={form.countryCode}
              onChange={(e) => setForm({ ...form, countryCode: e.target.value })}
              className="w-full p-2.5 border rounded-lg"
            >
              <option value="IN">India (GSTIN / CIN)</option>
              <option value="US">United States (EIN)</option>
              <option value="GB">United Kingdom (CRN / VAT)</option>
              <option value="AE">UAE (Trade License)</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Entity Structure</label>
            <select
              value={form.businessType}
              onChange={(e) => setForm({ ...form, businessType: e.target.value })}
              className="w-full p-2.5 border rounded-lg"
            >
              <option value="PVT_LTD">Private Limited / Corp</option>
              <option value="LLC">LLC / LLP</option>
              <option value="SOLE_PROP">Sole Proprietorship</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">Tax / Registration ID (GSTIN / EIN / VAT)</label>
          <input
            required
            value={form.registrationNumber}
            onChange={(e) => setForm({ ...form, registrationNumber: e.target.value })}
            placeholder="---pi----"
            className="w-full p-2.5 border rounded-lg"
          />
        </div>

        <button
          type="submit"
          className="w-full bg-slate-900 text-white py-3 rounded-lg font-medium hover:bg-slate-800"
        >
          Submit KYB & Launch Director KYC Verification
        </button>
      </form>
    </div>
  );
}
