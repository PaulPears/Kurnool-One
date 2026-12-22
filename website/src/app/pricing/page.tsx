import React from 'react';
import Link from 'next/link';
import { SUPPORT_CONTACT } from '@/config/contact';
import { ArrowLeft, CheckCircle2, Crown, Building2, Wrench, ShieldCheck } from 'lucide-react';

export const metadata = {
  title: 'Pricing & Plans | Kurnool One',
  description: 'Transparent INR pricing for Kurnool One local Business and Skilled Professional visibility plans.',
  alternates: { canonical: 'https://kurnoolone.com/pricing' },
};

const BUSINESS_PLANS = [
  {
    id: 'biz_free',
    name: 'Free Basic Business',
    price: '₹0',
    duration: 'Always Free',
    badge: 'Free Forever',
    accent: 'border-slate-200 bg-slate-50/60',
    ctaHref: '/register-business?plan=biz_free',
    ctaText: 'Start Free Business',
    btnClass: 'bg-slate-800 hover:bg-slate-900',
    features: [
      'Public business profile in 1 category',
      'Direct phone call button & full address',
      '7-day operating hours display',
      '1 storefront photo',
    ],
  },
  {
    id: 'biz_standard',
    name: 'Standard Business',
    price: '₹399',
    duration: '6 Months (180 Days)',
    badge: 'Most Popular',
    accent: 'border-blue-300 bg-blue-50/40',
    ctaHref: '/register-business?plan=biz_standard',
    ctaText: 'Choose Standard (₹399)',
    btnClass: 'bg-blue-600 hover:bg-blue-700',
    features: [
      'Blue Verified Business badge & priority listing',
      'Direct Call & WhatsApp buttons shown on listing',
      'Post up to 3 active store offers & 15 Local Market items',
      'Live Call & WhatsApp inquiry log in dashboard',
      'One-time payment — no auto-renewal',
    ],
  },
  {
    id: 'biz_premium',
    name: 'Premium Featured Business',
    price: '₹999',
    duration: '1 Year (365 Days)',
    badge: 'Best Value',
    accent: 'border-amber-300 bg-amber-50/50',
    ctaHref: '/register-business?plan=biz_premium',
    ctaText: 'Choose Featured (₹999)',
    btnClass: 'bg-amber-600 hover:bg-amber-700',
    features: [
      'Gold Featured card & top homepage/category placement',
      'Verified Business badge + priority search ranking',
      'Unlimited local store offers & 50 Local Market items',
      'Multi-photo gallery + full Call & WhatsApp leads log',
      'One-time payment — no auto-renewal',
    ],
  },
];

const PROFESSIONAL_PLANS = [
  {
    id: 'pro_free',
    name: 'Free Basic Pro',
    price: '₹0',
    duration: 'Always Free',
    badge: 'Free Forever',
    accent: 'border-slate-200 bg-slate-50/60',
    ctaHref: '/register-professional?plan=pro_free',
    ctaText: 'Start Free Pro Profile',
    btnClass: 'bg-slate-800 hover:bg-slate-900',
    features: [
      'Personal profile in 1 skill category',
      'Direct phone call button & service areas',
      '7-day working hours & rates display',
      'Standard directory visibility',
    ],
  },
  {
    id: 'pro_standard',
    name: 'Standard Pro',
    price: '₹199',
    duration: '6 Months (180 Days)',
    badge: 'Most Popular',
    accent: 'border-teal-300 bg-teal-50/40',
    ctaHref: '/register-professional?plan=pro_standard',
    ctaText: 'Choose Standard Pro (₹199)',
    btnClass: 'bg-teal-600 hover:bg-teal-700',
    features: [
      'Verified Pro badge in Professionals directory',
      'Direct Call & WhatsApp buttons on your profile',
      'Post up to 3 service offers & 15 Local Market items',
      'Call & WhatsApp inquiry log in your dashboard',
      'One-time payment — no auto-renewal',
    ],
  },
  {
    id: 'pro_premium',
    name: 'Elite Pro',
    price: '₹499',
    duration: '1 Year (365 Days)',
    badge: 'Top Visibility',
    accent: 'border-amber-300 bg-amber-50/50',
    ctaHref: '/register-professional?plan=pro_premium',
    ctaText: 'Choose Elite Pro (₹499)',
    btnClass: 'bg-amber-600 hover:bg-amber-700',
    features: [
      'Gold Elite Pro badge & top placement in Professionals',
      'Priority search visibility across Kurnool city',
      'Unlimited service offers & 50 Local Market items',
      'Work portfolio photos (up to 4) + live inquiry log',
      'One-time payment — no auto-renewal',
    ],
  },
];

export default function PricingPage() {
  return (
    <div className="min-h-screen bg-slate-100 py-10 sm:py-12 px-4 sm:px-6">
      <div className="max-w-6xl mx-auto space-y-8">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-xs font-bold text-slate-600 hover:text-slate-900 transition"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Kurnool One Home</span>
        </Link>

        <div className="bg-white rounded-3xl border border-slate-200 shadow-xl p-5 sm:p-10 space-y-12">
          {/* Header */}
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 text-blue-800 text-xs font-bold">
              <Crown className="w-4 h-4 text-amber-500" />
              <span>Transparent INR Pricing</span>
            </div>
            <h1 className="text-2xl sm:text-4xl font-black text-slate-900 tracking-tight">
              Listing Plans for Kurnool Businesses &amp; Professionals
            </h1>
            <p className="text-xs sm:text-sm text-slate-600">
              Start free anytime, or upgrade with a one-time digital listing plan (₹399 or ₹999 for a business; ₹199 or ₹499 for a professional). No auto-renewal, no hidden fees, and Kurnool One never collects rent, deposits, item prices, or brokerage.
            </p>
          </div>

          {/* ─── SECTION 1: LOCAL BUSINESS PLANS ─── */}
          <section className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-200">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-blue-100 text-blue-700 flex items-center justify-center shrink-0">
                  <Building2 className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-lg sm:text-xl font-black text-slate-900">
                    1. For Local Businesses &amp; Shops
                  </h2>
                  <p className="text-xs text-slate-500">
                    Shops, restaurants, hospitals, showrooms, hotels, gyms, schools &amp; commercial stores
                  </p>
                </div>
              </div>
              <span className="self-start sm:self-auto px-3 py-1 rounded-full bg-blue-50 text-blue-800 border border-blue-200 text-[11px] font-extrabold uppercase">
                Business Listings
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {BUSINESS_PLANS.map((plan) => (
                <div
                  key={plan.id}
                  className={`rounded-2xl border-2 p-6 flex flex-col justify-between space-y-5 ${plan.accent}`}
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-extrabold text-blue-700 uppercase">Business</span>
                      <span className="px-2.5 py-0.5 rounded-full bg-white border border-slate-200 text-[11px] font-bold text-slate-700">
                        {plan.badge}
                      </span>
                    </div>
                    <div>
                      <h3 className="text-lg font-black text-slate-900">{plan.name}</h3>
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
                    className={`block w-full text-center py-2.5 px-4 rounded-xl text-white font-bold text-xs transition shadow-sm ${plan.btnClass}`}
                  >
                    {plan.ctaText}
                  </Link>
                </div>
              ))}
            </div>
          </section>

          {/* ─── SECTION 2: SKILLED PROFESSIONAL PLANS ─── */}
          <section className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-200">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-teal-100 text-teal-700 flex items-center justify-center shrink-0">
                  <Wrench className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-lg sm:text-xl font-black text-slate-900">
                    2. For Skilled Professionals &amp; Individuals
                  </h2>
                  <p className="text-xs text-slate-500">
                    Doctors, electricians, plumbers, advocates, tutors, painters, mechanics, creators &amp; freelancers
                  </p>
                </div>
              </div>
              <span className="self-start sm:self-auto px-3 py-1 rounded-full bg-teal-50 text-teal-800 border border-teal-200 text-[11px] font-extrabold uppercase">
                Professional Profiles
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {PROFESSIONAL_PLANS.map((plan) => (
                <div
                  key={plan.id}
                  className={`rounded-2xl border-2 p-6 flex flex-col justify-between space-y-5 ${plan.accent}`}
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-extrabold text-teal-700 uppercase">Professional</span>
                      <span className="px-2.5 py-0.5 rounded-full bg-white border border-slate-200 text-[11px] font-bold text-slate-700">
                        {plan.badge}
                      </span>
                    </div>
                    <div>
                      <h3 className="text-lg font-black text-slate-900">{plan.name}</h3>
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
                    className={`block w-full text-center py-2.5 px-4 rounded-xl text-white font-bold text-xs transition shadow-sm ${plan.btnClass}`}
                  >
                    {plan.ctaText}
                  </Link>
                </div>
              ))}
            </div>
          </section>

          {/* Policy Footer */}
          <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-600 space-y-2">
            <p className="font-bold text-slate-900 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>Secure Online Payments &amp; Policies</span>
            </p>
            <p>
              All website prices are in Indian Rupees (INR), inclusive of all applicable taxes (currently exempt from GST under statutory threshold limits). Paid plans activate digitally and immediately upon confirmation (no physical shipping) and <strong>sync automatically across both KurnoolOne.com and the Kurnool One Android App</strong>. Review our{' '}
              <Link href="/shipping-policy" className="text-blue-600 font-bold hover:underline">Shipping &amp; Delivery Policy</Link>,{' '}
              <Link href="/refund-policy" className="text-blue-600 font-bold hover:underline">Cancellation &amp; Refund Policy</Link>, and{' '}
              <Link href="/terms" className="text-blue-600 font-bold hover:underline">Terms &amp; Conditions</Link>.
            </p>
            <p className="text-slate-500">
              Operated by <strong>Virtual Net Hub (Proprietor: M Paul Pears)</strong> • Udyam Reg: UDYAM-AP-07-0117005 • 44-72-A2, Cross Road 3, Prakash Nagar, Kurnool, Andhra Pradesh – 518004, India • Support: {SUPPORT_CONTACT.email} • Mobile: {SUPPORT_CONTACT.allMobilesDisplay} • WhatsApp: {SUPPORT_CONTACT.whatsappNumbersDisplay}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
