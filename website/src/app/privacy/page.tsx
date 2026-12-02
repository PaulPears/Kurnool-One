import React from 'react';
import Link from 'next/link';
import { ShieldCheck, Lock, ArrowLeft, Eye, FileText, Phone, Trash2 } from 'lucide-react';

export const metadata = {
  title: 'Privacy Policy | Kurnool One',
  description: 'Privacy Policy and Data Protection practices for Kurnool One mobile app and website under India DPDP Act 2023.',
};

export default function PrivacyPolicyPage() {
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
          {/* Header */}
          <div className="space-y-2 border-b border-slate-100 pb-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 text-blue-800 text-xs font-bold">
              <ShieldCheck className="w-4 h-4 text-blue-600" />
              <span>Legal & Privacy Compliance</span>
            </div>
            <h1 className="text-3xl font-black text-slate-900 tracking-tight">Privacy Policy</h1>
            <p className="text-xs text-slate-500">
              Last Updated: December 2026 • Operated by <strong className="text-slate-700">M PAUL PEARS</strong> • Effective for Kurnool One Android App and KurnoolOne.com
            </p>
          </div>

          {/* Non-Affiliation Disclaimer */}
          <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900 leading-relaxed">
            <p className="font-bold mb-1">Government Non-Affiliation Disclaimer:</p>
            <p>
              Kurnool One is an independent private digital city directory and community discovery platform operated by <strong>M PAUL PEARS</strong>. It is <strong>NOT affiliated with, authorized by, endorsed by, or in any way officially connected</strong> with the Government of Andhra Pradesh, Kurnool Municipal Corporation (KMC), or the District Collectorate of Kurnool.
            </p>
          </div>

          {/* Section 1: Overview */}
          <section className="space-y-3">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Eye className="w-5 h-5 text-blue-600" />
              1. Information We Collect (Mobile App &amp; Website)
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              We collect only the information necessary to provide local city directory services, verify shop owners and skilled professionals, and facilitate direct contact on both the <strong>Kurnool One Android App</strong> and <strong>KurnoolOne.com</strong>:
            </p>
            <ul className="list-disc pl-5 space-y-2 text-xs text-slate-600 leading-relaxed">
              <li>
                <strong>Account &amp; Identity Data (App &amp; Website):</strong> Mobile phone number (OTP verification), Google Sign-In / email address, display name, and optional <strong>Partner Program UPI ID</strong> (voluntarily provided by referral partners solely for commission payouts).
              </li>
              <li>
                <strong>Business, Professional &amp; Community Listing Data (App &amp; Website):</strong> Storefront names, trade categories, operational hours, addresses, photos, service areas, consultation fees, offers, Kurnool Bazaar classifieds, rental listings, and voluntary Blood Donor contact details submitted for public display.
              </li>
              <li>
                <strong>Mobile App Permissions &amp; Device Data (Android App Only):</strong> Optional <strong>Camera &amp; Photo Gallery</strong> access (when uploading listing/offer/bazaar photos), optional <strong>Approximate/Precise Location</strong> (for nearby listings), <strong>Push Notifications</strong> via Firebase Cloud Messaging (lead alerts &amp; city updates), Android Advertising ID (via Google AdMob), and anonymous crash diagnostics.
              </li>
              <li>
                <strong>Website Session Data (KurnoolOne.com Only):</strong> Browser <code>localStorage</code> and essential session cookies strictly for Firebase Authentication state and UI preferences. The website does not use third-party behavioral ad-tracking cookies.
              </li>
            </ul>
          </section>

          {/* Section 2: Zero SMS Permission Policy */}
          <section className="space-y-3 p-5 rounded-2xl bg-blue-50/50 border border-blue-200">
            <h2 className="text-lg font-bold text-blue-950 flex items-center gap-2">
              <Lock className="w-5 h-5 text-blue-600" />
              2. Zero SMS Permission Policy (Play Store Compliant)
            </h2>
            <p className="text-xs text-blue-900 leading-relaxed">
              In strict accordance with Google Play Developer Policy on Sensitive Permissions, Kurnool One <strong>DOES NOT request or declare dangerous SMS permissions</strong> (such as <code>READ_SMS</code> or <code>RECEIVE_SMS</code>).
            </p>
            <p className="text-xs text-blue-900 leading-relaxed">
              For phone OTP verification, Kurnool One relies solely on Google Play Services native <strong>SMS Retriever API</strong>. The app cannot read your inbox, private messages, or any SMS unrelated to the Kurnool One one-time login code.
            </p>
          </section>

          {/* Section 3: Account Roles & Listing Verification */}
          <section className="space-y-3">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <FileText className="w-5 h-5 text-blue-600" />
              3. Account Roles &amp; Listing Verification
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              To maintain high directory trust across both the Android App and Website, Kurnool One distinguishes between Citizen accounts, commercial Business listings, and individual Professional profiles:
            </p>
            <ul className="list-disc pl-5 space-y-1 text-xs text-slate-600">
              <li>Eligible users may maintain a Citizen profile, a commercial Business listing, an individual Professional profile, or both under the same verified account if they legitimately operate both.</li>
              <li>All commercial establishments must list under Business, and solo specialists (Doctors, Advocates, Technicians, Freelancers) must list under Professional.</li>
              <li>Listings are subject to moderation and verification to prevent impersonation or spam.</li>
            </ul>
          </section>

          {/* Section 4: Data Retention & Deletion */}
          <section className="space-y-3">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Trash2 className="w-5 h-5 text-blue-600" />
              4. Data Retention & Account Erasure
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              In compliance with India’s <strong>Digital Personal Data Protection (DPDP) Act 2023</strong> and Google Play Account Deletion requirements, users may delete their account and associated data at any time:
            </p>
            <ul className="list-disc pl-5 space-y-1 text-xs text-slate-600">
              <li>Directly inside the mobile app: <code>Profile &gt; Settings &gt; Delete Account</code>.</li>
              <li>Public Web Portal: Via our public deletion tool at <Link href="/delete-account" className="text-blue-600 font-bold hover:underline">kurnoolone.com/delete-account</Link>.</li>
            </ul>
          </section>

          {/* Section 5: Advertising & Payment Processors */}
          <section className="space-y-3">
            <h2 className="text-lg font-bold text-slate-900">5. Third-Party Services (Google AdMob &amp; Razorpay)</h2>
            <ul className="list-disc pl-5 space-y-1.5 text-xs text-slate-600 leading-relaxed">
              <li>
                <strong>Advertising (Google AdMob):</strong> The Kurnool One Android app displays ads served by Google AdMob, which may collect device advertising identifiers (Advertising ID) and approximate location to serve relevant ads in accordance with Google’s Privacy Policy.
              </li>
              <li>
                <strong>Payment Processing (Razorpay):</strong> Paid listing subscriptions are processed securely by Razorpay Software Pvt. Ltd. Kurnool One does <strong>not</strong> store your credit/debit card numbers, CVV, or UPI PINs on our servers.
              </li>
            </ul>
          </section>

          {/* Section 6: Grievance Officer */}
          <section className="space-y-3 border-t border-slate-100 pt-6">
            <h2 className="text-base font-bold text-slate-900">6. Grievance Officer (IT Rules 2021)</h2>
            <div className="text-xs text-slate-600 space-y-1 bg-slate-50 p-4 rounded-xl border border-slate-200">
              <p><strong>Officer:</strong> M PAUL PEARS (Resident Grievance Officer)</p>
              <p><strong>Entity:</strong> Kurnool One Platform (Operated by M PAUL PEARS)</p>
              <p><strong>Address:</strong> 44-72-A2, Prakash Nagar, Kurnool, Andhra Pradesh – 518004, India</p>
              <p><strong>Email:</strong> <a href="mailto:kurnoolone1@gmail.com" className="text-blue-600 hover:underline">kurnoolone1@gmail.com</a></p>
              <p><strong>Response Turnaround:</strong> Acknowledged within 24 hours, resolved within 15 days.</p>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
