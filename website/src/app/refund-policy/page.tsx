import React from 'react';
import Link from 'next/link';
import { SUPPORT_CONTACT } from '@/config/contact';
import { CreditCard, ArrowLeft } from 'lucide-react';

export const metadata = {
  title: 'Refund & Cancellation Policy | Kurnool One',
  description: 'Pricing (inclusive of all applicable taxes), renewal, and refund policies for Kurnool One directory listings.',
  alternates: { canonical: 'https://kurnoolone.com/refund-policy' },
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
              Last Updated: December 2026 • Operated by <strong className="text-slate-700">Virtual Net Hub (Proprietor: M Paul Pears)</strong> • Udyam Reg: UDYAM-AP-07-0117005
            </p>
          </div>

          <section className="space-y-3">
            <h2 className="text-base font-bold text-slate-900">1. Listing Subscription Plans &amp; Transparent Pricing (INR)</h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              Kurnool One charges only for optional digital listing plans (₹399 or ₹999 for a business; ₹199 or ₹499 for a professional on KurnoolOne.com via Cashfree Payments, or the applicable platform-inclusive Google Play Billing price for optional Android in-app upgrades when enabled). Paid tiers sync automatically across both the Website and Android App. Kurnool One does not collect rent, deposits, item prices, or brokerage. All fees are one-time term payments in Indian Rupees (INR) with <strong>no automatic recurring debit</strong> (inclusive of applicable taxes; currently exempt from GST under statutory threshold limits).
            </p>
            <div className="overflow-x-auto rounded-2xl border border-slate-200">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-700 border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3 font-bold">Plan Name</th>
                    <th className="px-4 py-3 font-bold">Category</th>
                    <th className="px-4 py-3 font-bold">Validity</th>
                    <th className="px-4 py-3 font-bold">Website Price (INR)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  <tr>
                    <td className="px-4 py-3 font-semibold text-slate-900">Standard Business Listing</td>
                    <td className="px-4 py-3">Local Business</td>
                    <td className="px-4 py-3">6 Months (180 Days)</td>
                    <td className="px-4 py-3 font-bold text-slate-900">₹399</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3 font-semibold text-slate-900">Premium Featured Business</td>
                    <td className="px-4 py-3">Local Business</td>
                    <td className="px-4 py-3">1 Year (365 Days)</td>
                    <td className="px-4 py-3 font-bold text-slate-900">₹999</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3 font-semibold text-slate-900">Standard Pro Listing</td>
                    <td className="px-4 py-3">Skilled Professional</td>
                    <td className="px-4 py-3">6 Months (180 Days)</td>
                    <td className="px-4 py-3 font-bold text-slate-900">₹199</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3 font-semibold text-slate-900">Elite Pro Listing</td>
                    <td className="px-4 py-3">Skilled Professional</td>
                    <td className="px-4 py-3">1 Year (365 Days)</td>
                    <td className="px-4 py-3 font-bold text-slate-900">₹499</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          <section className="space-y-3">
            <h2 className="text-base font-bold text-slate-900">2. Service Delivery / Shipping Policy (Digital Services)</h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              Kurnool One provides purely digital directory and visibility services. Paid listing upgrades, verified/featured badges, and dashboard features are activated <strong>digitally and instantaneously</strong> upon successful online payment confirmation (or within 15 minutes in case of bank/UPI confirmation delay). <strong>No physical goods or shipping are involved.</strong>
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-base font-bold text-slate-900">3. Cancellation &amp; Non-Renewal</h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              Because paid plans are non-recurring, you will not be auto-charged when your 6-month or 1-year term ends. To request early deactivation of a listing or assistance with billing, contact our support team at <a href="mailto:kurnoolone1@gmail.com" className="text-blue-600 font-bold hover:underline">kurnoolone1@gmail.com</a>. After a paid term expires, the listing automatically reverts to the Free tier unless renewed.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-base font-bold text-slate-900">4. Refund Eligibility (7-Day Window)</h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              Once a paid listing is activated, subscription fees are generally non-refundable. However, a full refund will be issued if you experience a <strong>duplicate charge</strong> or a <strong>verified technical activation failure</strong> and report it within <strong>7 days of payment</strong> to <a href="mailto:kurnoolone1@gmail.com" className="text-blue-600 font-bold hover:underline">kurnoolone1@gmail.com</a> with your Payment ID.
            </p>
            <p className="text-xs text-slate-600 leading-relaxed">
              Approved website (Cashfree) refunds are credited to the original payment method via Standard Refund: <strong>up to 5 working days for UPI</strong>, <strong>5–7 working days for Cards</strong>, and <strong>7–10 working days for Net Banking / Wallets</strong> (within Cashfree&apos;s 180-day refund window).
            </p>
            <p className="text-xs text-slate-600 leading-relaxed">
              <strong>Android In-App Purchases (Google Play Billing):</strong> For listing plans purchased inside the Android app via Google Play Billing, prices include applicable platform fees/taxes and refunds must be requested directly through Google Play in accordance with Google Play&apos;s refund policy. Upon any approved full refund or chargeback on either Cashfree or Google Play, the corresponding paid listing tier automatically reverts to the Free tier.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-base font-bold text-slate-900">5. Non-Refundable Scenarios</h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              Refunds will not be issued for listings suspended due to fraud, deceptive advertising, or violation of Kurnool One community terms.
            </p>
          </section>

          <section className="space-y-2 border-t border-slate-100 pt-5 text-xs text-slate-600">
            <p><strong>Merchant / Operator:</strong> Virtual Net Hub (Proprietor: M Paul Pears) • Udyam Reg: UDYAM-AP-07-0117005</p>
            <p><strong>Operating Address:</strong> 44-72-A2, Cross Road 3, Prakash Nagar, Kurnool, Andhra Pradesh – 518004, India</p>
            <p><strong>Support Email:</strong> <a href={`mailto:${SUPPORT_CONTACT.email}`} className="text-blue-600 font-bold hover:underline">{SUPPORT_CONTACT.email}</a> • <strong>Mobile:</strong> {SUPPORT_CONTACT.allMobilesDisplay} • <strong>WhatsApp:</strong> {SUPPORT_CONTACT.whatsappNumbersDisplay}</p>
          </section>
        </div>
      </div>
    </div>
  );
}
