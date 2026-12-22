import React from 'react';
import Link from 'next/link';
import { Metadata } from 'next';
import { SUPPORT_CONTACT } from '@/config/contact';
import { ArrowLeft, Handshake, ShieldCheck } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Partner Account Terms & Conditions | Kurnool One',
  description: 'Terms & Conditions for existing Kurnool One partner accounts.',
  robots: {
    index: false,
    follow: false,
  },
  alternates: { canonical: 'https://kurnoolone.com/partner-terms' },
};

export default function PartnerTermsPage() {
  return (
    <div className="min-h-screen bg-slate-100 py-10 px-4 sm:px-8">
      <div className="max-w-3xl mx-auto space-y-6">
        <Link
          href="/partner"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-blue-600 transition"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Partner Dashboard</span>
        </Link>

        <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-10 shadow-sm space-y-6">
          <div className="space-y-2 border-b border-slate-100 pb-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 border border-indigo-100 text-indigo-700 text-xs font-bold">
              <Handshake className="w-4 h-4" />
              <span>Kurnool One Partner Program</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              Partner Program Terms &amp; Conditions
            </h1>
            <p className="text-xs text-slate-500">
              Last Updated: December 2026 • Applicable to All Registered Kurnool One Referral Partners
            </p>
          </div>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-slate-900">1. Independent Partner Status</h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              Participation in the Kurnool One Partner Program makes you an <strong>independent referral partner</strong>, not an employee, franchisee, or legal representative of Kurnool One. Partners may not make unauthorized guarantees, collect cash on behalf of Kurnool One, or represent themselves as Kurnool One staff.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-slate-900">2. Commission Structure &amp; Tiered Rates</h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              Commissions are credited only when a referred Business or Skilled Professional registers using your valid referral code (<code>KNL-XXXX</code>) and completes a verified, non-refunded listing plan payment on Kurnool One (Website Cashfree or Android Google Play Billing). Partner payouts are paid later by Virtual Net Hub (Kurnool One) from its own revenue and are never collected or split inside the payment gateway checkout:
            </p>
            <ul className="list-disc pl-5 text-xs text-slate-600 space-y-1">
              <li><strong>Business Standard (₹399 / 6 Months):</strong> ₹100 one-time onboarding incentive</li>
              <li><strong>Business Featured (₹999 / 1 Year):</strong> ₹250 one-time onboarding incentive</li>
              <li><strong>Professional Standard (₹199 / 6 Months):</strong> ₹50 one-time onboarding incentive</li>
              <li><strong>Professional Elite (₹499 / 1 Year):</strong> ₹150 one-time onboarding incentive</li>
            </ul>
            <p className="text-xs text-slate-500 italic">
              Commissions are strictly one-time initial onboarding incentives per newly referred listing (no renewal commissions). Free listings do not earn any commission until upgraded to an active paid plan.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-slate-900">3. Payout Schedule &amp; Verification</h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              Verified pending commissions are disbursed directly to your registered UPI ID on a periodic payout cycle (subject to a minimum payable threshold of ₹200 and completion of the 7-day payment refund window). Partners are solely responsible for providing an accurate UPI ID and complying with any applicable personal income tax obligations.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-slate-900">4. Anti-Fraud &amp; Disqualification</h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              Kurnool One maintains a zero-tolerance policy for fraud. Self-referrals, fake or duplicate business/professional profiles, misleading sales promises, or refunded/chargeback transactions will result in immediate reversal of pending commissions and permanent suspension of the Partner account without payout.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-slate-900">5. Program Modifications &amp; Termination</h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              Kurnool One reserves the right to revise commission tiers, eligibility rules, or discontinue the Partner Program at any time with prior notice published on <a href="https://kurnoolone.com" className="text-blue-600 font-bold hover:underline">kurnoolone.com</a>. Commissions already verified prior to a rate change will be honored under the previous rate.
            </p>
          </section>

          <div className="pt-4 border-t border-slate-100 space-y-1.5 text-xs text-slate-500">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>
                Questions? Contact Partner Support at{' '}
                <a href={`mailto:${SUPPORT_CONTACT.email}`} className="text-blue-600 font-bold hover:underline">
                  {SUPPORT_CONTACT.email}
                </a>{' '}
                • Mobile: {SUPPORT_CONTACT.allMobilesDisplay} • WhatsApp: {SUPPORT_CONTACT.whatsappNumbersDisplay}
              </span>
            </div>
            <p>
              Operated by <strong className="text-slate-700">Virtual Net Hub (Proprietor: M Paul Pears)</strong> • Udyam Reg: UDYAM-AP-07-0117005 • 44-72-A2, Cross Road 3, Prakash Nagar, Kurnool, Andhra Pradesh – 518004, India
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
