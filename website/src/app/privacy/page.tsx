import React from 'react';
import Link from 'next/link';
import { SUPPORT_CONTACT } from '@/config/contact';
import { ShieldCheck, Lock, ArrowLeft, Eye, FileText, Trash2 } from 'lucide-react';

export const metadata = {
  title: 'Privacy Policy | Kurnool One',
  description: 'Privacy Policy and Data Protection practices for Kurnool One mobile app and website under India DPDP Act 2023.',
  alternates: { canonical: 'https://kurnoolone.com/privacy' },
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
              <span>Legal &amp; DPDP Act 2023 Compliance</span>
            </div>
            <h1 className="text-3xl font-black text-slate-900 tracking-tight">Privacy Policy</h1>
            <p className="text-xs text-slate-500">
              Last Updated: December 2026 • Data Fiduciary: <strong className="text-slate-700">Virtual Net Hub (Proprietor: M Paul Pears)</strong> • Udyam Reg: UDYAM-AP-07-0117005
            </p>
          </div>

          {/* Non-Affiliation Disclaimer */}
          <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900 leading-relaxed">
            <p className="font-bold mb-1">Government Non-Affiliation Disclaimer:</p>
            <p>
              Kurnool One is an independent private digital city directory operated by <strong>Virtual Net Hub (Proprietor: M Paul Pears)</strong>. It is <strong>NOT affiliated with, authorized by, endorsed by, or in any way officially connected</strong> with the Government of Andhra Pradesh, Kurnool Municipal Corporation (KMC), or the District Collectorate of Kurnool.
            </p>
          </div>

          {/* Section 1: Data Fiduciary Notice & Information Collected */}
          <section className="space-y-3">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Eye className="w-5 h-5 text-blue-600" />
              1. Information We Collect &amp; Purpose (DPDP Act 2023 Notice)
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              We process personal data strictly on the basis of your explicit consent and only to deliver local city directory services, verify businesses and skilled professionals, and enable direct resident-to-merchant communication across the <strong>Kurnool One Android App</strong> and <strong>KurnoolOne.com</strong>:
            </p>
            <ul className="list-disc pl-5 space-y-2 text-xs text-slate-600 leading-relaxed">
              <li>
                <strong>Account &amp; Identity Data:</strong> Google Sign-In profile (name, email address, profile photo) or Email/Password credentials, and voluntarily entered contact mobile numbers (for listings and inquiries).
              </li>
              <li>
                <strong>Public Directory &amp; Community Submissions:</strong> Storefront names, trade categories, operating hours, addresses, photos, service areas, consultation rates, local offers, free Local Market listings, To-Let posts, and city update submissions you choose to publish.
              </li>
              <li>
                <strong>Mobile App Device &amp; Permission Data (Android App):</strong> Optional <strong>Camera &amp; Photo Library</strong> access (only when you choose to upload photos), <strong>Push Notification Token</strong> (`expoPushToken` via Firebase Cloud Messaging &amp; Expo Push Service for alerts and announcements), Android Advertising ID (via Google AdMob), and anonymous crash diagnostics. Kurnool One does <strong>not</strong> track background GPS location.
              </li>
              <li>
                <strong>Website Session Data (KurnoolOne.com):</strong> Essential browser storage and session tokens solely for Firebase Authentication and language preference. We do not use third-party behavioral ad-tracking cookies on the website.
              </li>
            </ul>
          </section>

          {/* Section 2: Zero SMS & Zero Background Location Policy */}
          <section className="space-y-3 p-5 rounded-2xl bg-blue-50/50 border border-blue-200">
            <h2 className="text-lg font-bold text-blue-950 flex items-center gap-2">
              <Lock className="w-5 h-5 text-blue-600" />
              2. Strict Permission Minimization (Google Play Compliant)
            </h2>
            <p className="text-xs text-blue-900 leading-relaxed">
              Kurnool One <strong>DOES NOT request dangerous SMS permissions</strong> (<code>READ_SMS</code>, <code>RECEIVE_SMS</code>), call logs, contacts, or background GPS location permissions. Authentication uses Google Sign-In and Email/Password via Firebase Authentication.
            </p>
          </section>

          {/* Section 3: Your Rights Under India's DPDP Act 2023 */}
          <section className="space-y-3">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <FileText className="w-5 h-5 text-blue-600" />
              3. Your Rights Under India’s DPDP Act 2023 &amp; Children’s Privacy
            </h2>
            <ul className="list-disc pl-5 space-y-1.5 text-xs text-slate-600 leading-relaxed">
              <li><strong>Right to Access &amp; Correction (Sec. 11–12):</strong> You may view, edit, or update your profile and directory listings directly in your account dashboard or by emailing <a href="mailto:kurnoolone1@gmail.com" className="text-blue-600 hover:underline">kurnoolone1@gmail.com</a>.</li>
              <li><strong>Right to Withdraw Consent (Sec. 6(4)):</strong> You may revoke push notification permissions in Android device settings or withdraw account consent at any time by deleting your account.</li>
              <li><strong>Right to Erasure (Sec. 12(3)):</strong> You may request permanent deletion of your account and personal data at any time.</li>
              <li><strong>Right to Grievance Redressal &amp; Nomination (Sec. 13–14):</strong> You may lodge a grievance with our Resident Grievance Officer below or nominate another individual to exercise your data rights in the event of incapacity or death by emailing our Grievance Officer.</li>
              <li><strong>Children’s Privacy (Sec. 9):</strong> Kurnool One is intended for users aged <strong>18 years and above</strong>. We do not knowingly collect personal data from children under 18 without verifiable parental consent; if identified, such data is promptly erased.</li>
            </ul>
          </section>

          {/* Section 4: Data Retention & Account Deletion */}
          <section className="space-y-3">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Trash2 className="w-5 h-5 text-blue-600" />
              4. Data Retention &amp; Account Erasure
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              We retain active account and directory data while your account remains active. You may delete your account and associated personal data at any time:
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-xs text-slate-600 leading-relaxed">
              <li><strong>In-App Instant Erasure:</strong> <code>Profile &gt; Settings &gt; Delete Account &amp; Erase All Data</code> (permanently deletes your Firebase Auth login, profile, and listings immediately).</li>
              <li><strong>Public Web Portal:</strong> Via <Link href="/delete-account" className="text-blue-600 font-bold hover:underline">kurnoolone.com/delete-account</Link> (signed-in users can erase immediately; unauthenticated requests are verified and permanently purged within 7–30 days).</li>
              <li><strong>Statutory Exception:</strong> Digital listing payment invoices (<code>payments</code>, <code>subscriptions</code>) are retained solely as required by Indian tax, accounting, and audit regulations.</li>
            </ul>
          </section>

          {/* Section 5: Third-Party Service Providers */}
          <section className="space-y-3">
            <h2 className="text-lg font-bold text-slate-900">5. Third-Party Service Providers &amp; Data Processors</h2>
            <ul className="list-disc pl-5 space-y-1.5 text-xs text-slate-600 leading-relaxed">
              <li>
                <strong>Google Firebase (Authentication, Cloud Firestore, Cloud Storage &amp; Hosting):</strong> Securely hosts user accounts, directory listings, and uploaded media over encrypted HTTPS connections.
              </li>
              <li>
                <strong>Expo Push Service &amp; Firebase Cloud Messaging (FCM):</strong> Delivers optional push notifications to Android devices using device push tokens (`expoPushToken`).
              </li>
              <li>
                <strong>Google AdMob (Android App Only):</strong> Serves in-app advertisements and may process Android Advertising ID and device diagnostics under Google’s Privacy Policy.
              </li>
              <li>
                <strong>YouTube Embedded Player (City Updates):</strong> When a City Update embeds a YouTube video, playback uses YouTube&apos;s privacy-enhanced domain (<code>youtube-nocookie.com</code>) subject to Google/YouTube&apos;s Privacy Policy.
              </li>
              <li>
                <strong>RBI-Regulated Payment Gateway Partners &amp; App Store Billing:</strong> Website listing plans are processed securely via Cashfree Payments on KurnoolOne.com; optional Android in-app upgrades (when enabled) are processed via Google Play Billing. Kurnool One never collects or stores your card numbers, CVV, or UPI PINs (only order IDs, purchase status, and active tier metadata are stored).
              </li>
            </ul>
          </section>

          {/* Section 6: Grievance Officer */}
          <section className="space-y-3 border-t border-slate-100 pt-6">
            <h2 className="text-base font-bold text-slate-900">6. Grievance Officer (IT Rules 2021 &amp; DPDP Act 2023)</h2>
            <div className="text-xs text-slate-600 space-y-1 bg-slate-50 p-4 rounded-xl border border-slate-200">
              <p><strong>Officer:</strong> M Paul Pears (Proprietor &amp; Resident Grievance Officer)</p>
              <p><strong>Entity:</strong> Virtual Net Hub (Kurnool One) • Udyam Reg: UDYAM-AP-07-0117005</p>
              <p><strong>Address:</strong> 44-72-A2, Cross Road 3, Prakash Nagar, Kurnool, Andhra Pradesh – 518004, India</p>
              <p><strong>Email:</strong> <a href="mailto:kurnoolone1@gmail.com" className="text-blue-600 hover:underline">kurnoolone1@gmail.com</a></p>
              <p><strong>Support Mobile:</strong> {SUPPORT_CONTACT.allMobilesDisplay}</p>
              <p><strong>WhatsApp Support:</strong> {SUPPORT_CONTACT.whatsappNumbersDisplay}</p>
              <p><strong>Response SLA:</strong> Acknowledged within 24 hours, resolved within 15 days.</p>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
