'use client';

import { useEffect, useState, type FormEvent } from 'react';

type VerificationStatus = 'UNVERIFIED' | 'PENDING_REVIEW' | 'APPROVED' | 'REJECTED';
type CountryCode = 'IN' | 'US' | 'GB' | 'AE';
type BusinessType = 'PVT_LTD' | 'LLC' | 'SOLE_PROP';

interface KybStatusResponse {
  status?: VerificationStatus;
  legalName?: string;
  registrationNumber?: string;
  countryCode?: CountryCode;
  businessType?: BusinessType;
  message?: string;
}

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

export default function OnboardingKybPage() {
  const [storeId, setStoreId] = useState('js-hardware-store');
  const [legalName, setLegalName] = useState('');
  const [countryCode, setCountryCode] = useState<CountryCode>('IN');
  const [businessType, setBusinessType] = useState<BusinessType>('PVT_LTD');
  const [registrationNumber, setRegistrationNumber] = useState('');
  const [taxId, setTaxId] = useState('');
  const [status, setStatus] = useState<VerificationStatus>('UNVERIFIED');
  const [submitting, setSubmitting] = useState(false);
  const [loadingStatus, setLoadingStatus] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadKybStatus = async (targetStoreId: string) => {
    if (!targetStoreId.trim()) return;
    setLoadingStatus(true);
    try {
      const res = await fetch(
        `${API_BASE_URL}/compliance/${encodeURIComponent(targetStoreId.trim())}/status`,
      );
      if (!res.ok) return;
      const data = (await res.json()) as KybStatusResponse;
      if (data.status) setStatus(data.status);
      if (data.legalName) setLegalName(data.legalName);
      if (data.registrationNumber) setRegistrationNumber(data.registrationNumber);
      if (data.countryCode) setCountryCode(data.countryCode);
      if (data.businessType) setBusinessType(data.businessType);
    } catch {
      // Keep current local state if backend is unreachable
    } finally {
      setLoadingStatus(false);
    }
  };

  useEffect(() => {
    loadKybStatus(storeId);
  }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!storeId.trim() || !legalName.trim() || !registrationNumber.trim()) return;

    setSubmitting(true);
    setFeedback(null);

    try {
      const res = await fetch(
        `${API_BASE_URL}/compliance/${encodeURIComponent(storeId.trim())}/register-kyb`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            legalName: legalName.trim(),
            registrationNumber: registrationNumber.trim(),
            countryCode,
            businessType,
            taxId: taxId.trim() || undefined,
          }),
        },
      );

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.message || `KYB submission failed (${res.status})`);
      }

      const nextStatus: VerificationStatus = data?.status || 'PENDING_REVIEW';
      setStatus(nextStatus);
      setFeedback(
        data?.message ||
          `Submitted KYB for "${legalName.trim()}" (${nextStatus}).`,
      );
    } catch (err) {
      setFeedback(
        err instanceof Error ? err.message : 'Unable to submit KYB verification request.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-2xl bg-white p-8 rounded-xl border border-slate-200 shadow-xs space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Business Registration, KYC &amp; KYB
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Register your legal business entity to unlock multi-rail payouts, Pi Network / card settlements, and storefront compliance.
          </p>
        </div>

        <span className="px-3 py-1 text-xs font-semibold rounded-full bg-amber-100 text-amber-800">
          {loadingStatus ? 'CHECKING...' : status}
        </span>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="flex gap-2 items-end">
          <div className="flex-1">
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
              Target Store ID
            </label>
            <input
              required
              value={storeId}
              onChange={(e) => setStoreId(e.target.value)}
              placeholder="js-hardware-store"
              className="w-full p-2.5 border border-slate-300 rounded-lg text-sm font-mono"
            />
          </div>
          <button
            type="button"
            onClick={() => loadKybStatus(storeId)}
            className="px-4 py-2.5 border border-slate-300 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Refresh Status
          </button>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-800 mb-1">
            Registered Legal Business Name
          </label>
          <input
            required
            value={legalName}
            onChange={(e) => setLegalName(e.target.value)}
            placeholder="Acme Retail Technologies Pvt Ltd"
            className="w-full p-2.5 border border-slate-300 rounded-lg text-sm"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-800 mb-1">
              Country / Jurisdiction
            </label>
            <select
              value={countryCode}
              onChange={(e) => setCountryCode(e.target.value as CountryCode)}
              className="w-full p-2.5 border border-slate-300 rounded-lg text-sm bg-white"
            >
              <option value="IN">India (GSTIN / CIN)</option>
              <option value="US">United States (EIN)</option>
              <option value="GB">United Kingdom (CRN / VAT)</option>
              <option value="AE">United Arab Emirates (Trade License)</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-800 mb-1">
              Entity Structure
            </label>
            <select
              value={businessType}
              onChange={(e) => setBusinessType(e.target.value as BusinessType)}
              className="w-full p-2.5 border border-slate-300 rounded-lg text-sm bg-white"
            >
              <option value="PVT_LTD">Private Limited / Corp</option>
              <option value="LLC">LLC / LLP</option>
              <option value="SOLE_PROP">Sole Proprietorship</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-800 mb-1">
              Registration / Tax Number
            </label>
            <input
              required
              value={registrationNumber}
              onChange={(e) => setRegistrationNumber(e.target.value)}
              placeholder="33AABCU9603R1ZM"
              className="w-full p-2.5 border border-slate-300 rounded-lg text-sm font-mono"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-800 mb-1">
              Secondary Tax ID (Optional)
            </label>
            <input
              value={taxId}
              onChange={(e) => setTaxId(e.target.value)}
              placeholder="PAN / VAT / EIN"
              className="w-full p-2.5 border border-slate-300 rounded-lg text-sm font-mono"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full bg-slate-900 text-white py-3 rounded-lg font-semibold text-sm hover:bg-slate-800 disabled:opacity-50 transition"
        >
          {submitting
            ? 'Submitting KYB...'
            : 'Submit KYB & Start Director KYC Verification'}
        </button>
      </form>

      {feedback && (
        <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-800">
          {feedback}
        </div>
      )}
    </div>
  );
}
