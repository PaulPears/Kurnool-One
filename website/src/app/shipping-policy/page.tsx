import React from 'react';
import Link from 'next/link';
import { Truck, ArrowLeft, Zap, Mail, Phone, MapPin, ShieldCheck } from 'lucide-react';

export const metadata = {
  title: 'Shipping & Service Delivery Policy | Kurnool One',
  description: 'Digital service delivery and shipping policy for Kurnool One paid business and professional directory listings.',
  alternates: { canonical: 'https://kurnoolone.com/shipping-policy' },
};

export default function ShippingPolicyPage() {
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
              <Truck className="w-4 h-4 text-blue-600" />
              <span>Service Delivery Policy</span>
            </div>
            <h1 className="text-3xl font-black text-slate-900 tracking-tight">Shipping &amp; Digital Delivery Policy</h1>
            <p className="text-xs text-slate-500">
              Last Updated: December 2026 • Operated by <strong className="text-slate-700">M PAUL PEARS</strong> • Kurnool One Android App &amp; KurnoolOne.com
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-2">
            <div className="flex items-center gap-2 text-emerald-900 font-bold text-sm">
              <Zap className="w-4 h-4 text-emerald-700" />
              <span>100% Digital Service — No Physical Shipping</span>
            </div>
            <p className="text-xs text-emerald-950 leading-relaxed">
              Kurnool One offers purely digital visibility subscriptions and directory listing services for local businesses and skilled professionals in Kurnool. <strong>No physical goods are sold or shipped</strong> by Kurnool One, and therefore no shipping charges, courier tracking, or physical delivery timelines apply.
            </p>
          </div>

          <section className="space-y-3">
            <h2 className="text-base font-bold text-slate-900">1. Delivery Timeline (Instant Digital Activation)</h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              Upon successful payment confirmation via Razorpay (UPI, Netbanking, Credit/Debit Card), your selected plan — <strong>Business Standard (₹399 / 6 Months)</strong>, <strong>Business Featured (₹999 / 1 Year)</strong>, <strong>Pro Standard (₹199 / 6 Months)</strong>, or <strong>Elite Pro (₹499 / 1 Year)</strong> — is activated <strong>digitally and instantaneously</strong> on both the Kurnool One Android App and KurnoolOne.com.
            </p>
            <p className="text-xs text-slate-600 leading-relaxed">
              In rare cases of bank or UPI network delay, automated webhook verification completes activation within <strong>15 minutes</strong>.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-base font-bold text-slate-900">2. What Is Delivered Upon Payment</h2>
            <ul className="list-disc pl-5 space-y-1.5 text-xs text-slate-600 leading-relaxed">
              <li>Immediate upgrade of your Business or Professional listing tier and validity period (180 days or 365 days, or extended stacking on early renewal).</li>
              <li>Activation of Verified / Featured / Elite badges and priority directory ranking.</li>
              <li>Unlocking of direct WhatsApp customer leads, Offers &amp; Kurnool Bazaar publishing privileges, and owner dashboard analytics.</li>
              <li>Digital payment confirmation record visible in your account and via Razorpay receipt.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-base font-bold text-slate-900">3. Delivery Support &amp; Non-Activation</h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              If your amount was debited but your listing status did not update within 15 minutes, please contact our support team with your Razorpay Payment ID and registered mobile number. We resolve activation issues within <strong>24 hours</strong>, or issue a full refund under our{' '}
              <Link href="/refund-policy" className="text-blue-600 font-bold hover:underline">
                Cancellation &amp; Refund Policy
              </Link>.
            </p>
          </section>

          <section className="space-y-2 border-t border-slate-100 pt-6 text-xs text-slate-600">
            <p className="font-bold text-slate-900 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>Merchant &amp; Support Details</span>
            </p>
            <p className="flex items-center gap-2">
              <MapPin className="w-3.5 h-3.5 text-blue-600 shrink-0" />
              <span><strong>M PAUL PEARS (Kurnool One)</strong> — 44-72-A2, Prakash Nagar, Kurnool, Andhra Pradesh – 518004, India</span>
            </p>
            <p className="flex items-center gap-2">
              <Mail className="w-3.5 h-3.5 text-blue-600 shrink-0" />
              <a href="mailto:kurnoolone1@gmail.com" className="text-blue-600 font-bold hover:underline">kurnoolone1@gmail.com</a>
            </p>
            <p className="flex items-center gap-2">
              <Phone className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>+91 77805 33086 (9:00 AM – 9:00 PM IST)</span>
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
