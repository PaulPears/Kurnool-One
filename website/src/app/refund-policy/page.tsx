import React from 'react';
import Link from 'next/link';
import { CreditCard, ArrowLeft, RefreshCw, AlertCircle } from 'lucide-react';

export const metadata = {
  title: 'Refund & Cancellation Policy | Kurnool One',
  description: 'Pricing, renewal, and refund policies for Kurnool One directory listings.',
};

export default function RefundPolicyPage() {
  return (
    <div className="min-h-screen bg-slate-100 py-12 px-4 sm:px-6">
      <div className="max-w-4xl mx-auto space-y-6">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-xs font-bold text-slate-600 hover:text-slate-900 transition"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Kurnool One Home</span>
        </Link>

        <div className="bg-white rounded-3xl border border-slate-200 shadow-xl p-6 sm:p-10 space-y-8">
          <div className="space-y-2 border-b border-slate-100 pb-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 text-blue-800 text-xs font-bold">
              <CreditCard className="w-4 h-4 text-blue-600" />
              <span>Commercial Terms</span>
            </div>
            <h1 className="text-3xl font-black text-slate-900 tracking-tight">Refund & Cancellation Policy</h1>
            <p className="text-xs text-slate-500">
              Last Updated: December 2026 • Applicable to Paid Business &amp; Professional Visibility Plans
            </p>
          </div>

          <section className="space-y-3">
            <h2 className="text-base font-bold text-slate-900">1. Listing Subscription Fees</h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              Kurnool One offers paid visibility plans — <strong>6-Month Standard</strong> and <strong>1-Year Featured / Elite</strong> packages for local businesses and skilled professionals — providing priority search ranking, direct WhatsApp inquiries, and offer/bazaar publishing privileges. All fees are one-time term payments in Indian Rupees (INR) with no automatic recurring debit.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-base font-bold text-slate-900">2. Cancellation & Non-Renewal</h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              Because paid plans are non-recurring, you will not be auto-charged when your 6-month or 1-year term ends. To request early deactivation of a listing or assistance with billing, contact our support team at <a href="mailto:kurnoolone1@gmail.com" className="text-blue-600 font-bold hover:underline">kurnoolone1@gmail.com</a>. After a paid term expires, the listing automatically reverts to the Free tier unless renewed.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-base font-bold text-slate-900">3. Refund Eligibility (7-Day Window)</h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              Once a paid listing is activated, subscription fees are generally non-refundable. However, a full refund will be issued if you experience a <strong>duplicate charge</strong> or a <strong>verified technical activation failure</strong> and report it within <strong>7 days of payment</strong> to <a href="mailto:kurnoolone1@gmail.com" className="text-blue-600 font-bold hover:underline">kurnoolone1@gmail.com</a> with your Razorpay Payment ID.
            </p>
            <p className="text-xs text-slate-600 leading-relaxed">
              Approved refunds are credited to the original payment method (via Razorpay UPI / Netbanking / Card) within 5–7 business days.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-base font-bold text-slate-900">4. Non-Refundable Scenarios</h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              Refunds will not be issued for listings suspended due to fraud, deceptive advertising, or violation of Kurnool One community terms.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
