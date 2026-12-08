import React from 'react';
import Link from 'next/link';
import { ArrowLeft, CheckCircle2, Crown, Briefcase, Wrench, ShieldCheck } from 'lucide-react';

export const metadata = {
  title: 'Pricing & Plans | Kurnool One',
  description: 'Transparent INR pricing for Kurnool One local Business and Skilled Professional visibility plans.',
  alternates: { canonical: 'https://kurnoolone.com/pricing' },
};

const PLANS = [
  {
    name: 'Standard Business',
    category: 'Local Business',
    price: '₹399',
    duration: '6 Months (180 Days)',
    badge: 'Popular for Shops',
    accent: 'border-blue-200 bg-blue-50/40',
    ctaHref: '/register-business',
    ctaText: 'Register Business',
    features: [
      'Verified Business badge & priority directory listing',
      'Call and WhatsApp buttons shown on your listing',
      'Post local store offers on Kurnool One',
      'Call & WhatsApp inquiry log in your dashboard',
      'One-time payment — no auto-renewal',
    ],
  },
  {
    name: 'Premium Featured Business',
    category: 'Local Business',
    price: '₹999',
    duration: '1 Year (365 Days)',
    badge: 'Best Value',
    accent: 'border-amber-300 bg-amber-50/50',
    ctaHref: '/register-business',
    ctaText: 'Get Featured',
    features: [
      'Gold Featured card & top homepage/category placement',
      'Verified Business badge + priority search ranking',
      'Unlimited local store offers (subject to anti-spam guidelines)',
      'Full Call & WhatsApp inquiry log & profile analytics',
      'One-time payment (inclusive of all applicable taxes) — no auto-renewal',
    ],
  },
  {
    name: 'Standard Pro',
    category: 'Skilled Professional',
    price: '₹199',
    duration: '6 Months (180 Days)',
    badge: 'Solo Specialists',
    accent: 'border-blue-200 bg-blue-50/40',
    ctaHref: '/register-professional',
    ctaText: 'Register as Pro',
    features: [
      'Verified Pro badge in Professionals directory',
      'Call and WhatsApp buttons shown on your profile',
      'Publish service offers on Kurnool One',
      'Call & WhatsApp inquiry log in your dashboard',
      'One-time payment — no auto-renewal',
    ],
  },
  {
    name: 'Elite Pro',
    category: 'Skilled Professional',
    price: '₹499',
    duration: '1 Year (365 Days)',
    badge: 'Top Visibility',
    accent: 'border-amber-300 bg-amber-50/50',
    ctaHref: '/register-professional',
    ctaText: 'Go Elite Pro',
    features: [
      'Gold Elite Pro badge & top placement in Professionals',
      'Priority search visibility across Kurnool city',
      'Publish service offers & promotional packages',
      'Full Call & WhatsApp inquiry log & review management',
      'One-time payment — no auto-renewal',
    ],
  },
];

export default function PricingPage() {
  return (
    <div className="min-h-screen bg-slate-100 py-12 px-4 sm:px-6">
      <div className="max-w-5xl mx-auto space-y-8">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-xs font-bold text-slate-600 hover:text-slate-900 transition"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Kurnool One Home</span>
        </Link>

        <div className="bg-white rounded-3xl border border-slate-200 shadow-xl p-6 sm:p-10 space-y-8">
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 text-blue-800 text-xs font-bold">
              <Crown className="w-4 h-4 text-amber-500" />
              <span>Transparent INR Pricing</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
              Simple Plans for Kurnool Businesses &amp; Professionals
            </h1>
            <p className="text-sm text-slate-600">
              Kurnool One charges only for a digital listing plan (₹399 or ₹999 for a business; ₹199 or ₹499 for a professional). Your listing goes live on the website and app after payment. Kurnool One does not collect rent, deposits, item prices, or brokerage.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {PLANS.map((plan) => (
              <div
                key={plan.name}
                className={`rounded-2xl border-2 p-6 flex flex-col justify-between space-y-5 ${plan.accent}`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700">
                      {plan.category === 'Local Business' ? (
                        <Briefcase className="w-4 h-4 text-blue-600" />
                      ) : (
                        <Wrench className="w-4 h-4 text-indigo-600" />
                      )}
                      {plan.category}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-white border border-slate-200 text-[11px] font-bold text-slate-700">
                      {plan.badge}
                    </span>
                  </div>

                  <div>
                    <h2 className="text-xl font-black text-slate-900">{plan.name}</h2>
                    <div className="mt-2 flex items-baseline gap-2">
                      <span className="text-3xl font-black text-slate-900">{plan.price}</span>
                      <span className="text-xs font-semibold text-slate-500">/ {plan.duration}</span>
                    </div>
                  </div>

                  <ul className="space-y-2 pt-2">
                    {plan.features.map((feat) => (
                      <li key={feat} className="flex items-start gap-2 text-xs text-slate-700">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Link
                  href={plan.ctaHref}
                  className="block w-full text-center py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-blue-700 text-white font-bold text-xs transition"
                >
                  {plan.ctaText}
                </Link>
              </div>
            ))}
          </div>

          <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-600 space-y-2">
            <p className="font-bold text-slate-900 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>Secure Online Payments &amp; Policies</span>
            </p>
            <p>
              All prices are in Indian Rupees (INR). Plans are activated digitally and immediately upon payment confirmation (no physical shipping). Review our{' '}
              <Link href="/shipping-policy" className="text-blue-600 font-bold hover:underline">Shipping &amp; Delivery Policy</Link>,{' '}
              <Link href="/refund-policy" className="text-blue-600 font-bold hover:underline">Cancellation &amp; Refund Policy</Link>, and{' '}
              <Link href="/terms" className="text-blue-600 font-bold hover:underline">Terms &amp; Conditions</Link>.
            </p>
            <p className="text-slate-500">
              Operated by <strong>Virtual Net Hub (Proprietor: M Paul Pears)</strong> • Udyam Reg: UDYAM-AP-07-0117005 • 44-72-A2, Cross Road 3, Prakash Nagar, Kurnool, Andhra Pradesh – 518004, India • Support: kurnoolone1@gmail.com
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
