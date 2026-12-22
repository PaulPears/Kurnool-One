import React from 'react';
import Link from 'next/link';
import { SUPPORT_CONTACT } from '@/config/contact';
import { FileText, ArrowLeft } from 'lucide-react';

export const metadata = {
  title: 'Terms of Service | Kurnool One',
  description: 'Terms and conditions governing the use of Kurnool One city platform, mobile app, and directory.',
  alternates: { canonical: 'https://kurnoolone.com/terms' },
};

export default function TermsPage() {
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

        <div className="bg-white rounded-3xl border border-slate-200 shadow-xl p-6 sm:p-10 space-y-7">
          <div className="space-y-2 border-b border-slate-100 pb-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 text-blue-800 text-xs font-bold">
              <FileText className="w-4 h-4 text-blue-600" />
              <span>User Agreement</span>
            </div>
            <h1 className="text-3xl font-black text-slate-900 tracking-tight">Terms of Service</h1>
            <p className="text-xs text-slate-500">
              Last Updated: December 2026 • Operated by <strong className="text-slate-700">Virtual Net Hub (Proprietor: M Paul Pears)</strong> • Udyam Reg: UDYAM-AP-07-0117005
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900 leading-relaxed">
            <p className="font-bold mb-1">Notice to All Users &amp; Merchants:</p>
            <p>
              By accessing or registering on Kurnool One (via Android application or website), you agree to be legally bound by these Terms of Service and our{' '}
              <Link href="/privacy" className="underline font-bold">Privacy Policy</Link>. If you disagree with any part of these terms, please discontinue use immediately.
            </p>
          </div>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-slate-900">1. Eligibility &amp; Account Roles</h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              You must be at least <strong>18 years of age</strong> and legally competent to contract under the Indian Contract Act, 1872 to register an account, publish listings, or purchase paid visibility plans. Eligible users may maintain a Citizen profile, a commercial Business listing, an individual Professional profile, or both under the same account if they legitimately operate both.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-slate-900">2. Accuracy of Listing Information &amp; Moderation</h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              Merchants, Professionals, and community posters represent that all posted details—including business addresses, phone numbers, trade licenses, visiting fees, photos, and offers—are truthful, lawful, and accurate. Kurnool One reserves the right to review, reject, remove, or permanently suspend any listing or account that violates these Terms, publishes spam, or provides misleading information, without prior notice.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-slate-900">3. Paid Listing Scope &amp; Independent Directory Status</h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              Kurnool One charges only for optional digital listing plans (₹399 or ₹999 for a business; ₹199 or ₹499 for a professional on KurnoolOne.com, or the applicable Google Play Billing price for optional Android in-app upgrades when enabled). Once activated, paid plans sync automatically across both the Website and Mobile App. Kurnool One does not collect rent, deposits, item prices, or brokerage. Kurnool One operates strictly as an independent online local directory and is not the shop, landlord, service provider, or seller. All engagements and transactions between citizens and third parties occur directly between those parties.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-slate-900">4. Prohibited Content &amp; Acceptable Use</h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              Users may not publish unlawful, obscene, defamatory, hateful, counterfeit, infringing, or fraudulent content; scrape or abuse platform APIs; manipulate ratings/views; or impersonate government officials, civic bodies, or other businesses. Violations result in immediate content removal and account termination.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-slate-900">5. Intellectual Property &amp; User Content License</h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              The Kurnool One name, logo, software, design, and taxonomy belong exclusively to <strong>Virtual Net Hub (Proprietor: M Paul Pears)</strong>. By uploading photos, descriptions, or listings, you confirm that you own or hold valid rights to that content and grant Kurnool One a non-exclusive, royalty-free, revocable license to host, display, and promote your listing across Kurnool One App and KurnoolOne.com while active. To report copyright infringement under the Indian Copyright Act, 1957, email <a href="mailto:kurnoolone1@gmail.com" className="text-blue-600 font-semibold hover:underline">kurnoolone1@gmail.com</a>.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-slate-900">6. Paid Listing Plans, Taxes &amp; Refunds</h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              Paid Business listing plans (₹399 / 6 months; ₹999 / 1 year on KurnoolOne.com) and Professional listing plans (₹199 / 6 months; ₹499 / 1 year on KurnoolOne.com) are one-time, non-recurring digital visibility plans processed securely via Cashfree Payments (prices inclusive of all applicable taxes; currently exempt from GST under statutory threshold limits). Optional in-app listing upgrades on Android (when enabled) are processed via Google Play Billing at the prices displayed in Google Play and are governed by Google Play&apos;s billing and refund policies. Once activated, paid tiers sync automatically across both the Website and Mobile App. See our{' '}
              <Link href="/refund-policy" className="text-blue-600 font-bold hover:underline">
                Refund &amp; Cancellation Policy
              </Link>{' '}
              and{' '}
              <Link href="/shipping-policy" className="text-blue-600 font-bold hover:underline">
                Digital Service Delivery Policy
              </Link>.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-slate-900">7. Limitation of Liability &amp; Force Majeure</h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              The platform is provided on an &ldquo;as-is&rdquo; and &ldquo;as-available&rdquo; basis. To the fullest extent permitted by Indian law, <strong>Virtual Net Hub (Proprietor: M Paul Pears)</strong> shall not be liable for any indirect, incidental, special, consequential, or punitive damages, loss of profits, or disputes arising between users and listed third parties. In any event, our aggregate liability for any claim relating to a paid subscription shall not exceed the actual subscription fee paid by you to Kurnool One during the preceding 6 months. We are not liable for delays or service outages caused by events beyond our reasonable control (Force Majeure), including network, telecom, cloud, or payment gateway disruptions.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-slate-900">8. Indemnification</h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              You agree to indemnify, defend, and hold harmless <strong>Virtual Net Hub (Proprietor: M Paul Pears)</strong> from any third-party claims, losses, liabilities, damages, or legal costs arising out of your listings, uploaded content, breach of these Terms, violation of applicable laws, or disputes with customers, buyers, or tenants.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-slate-900">9. Modifications, Termination &amp; Grievance Redressal</h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              We may update these Terms periodically by revising the &ldquo;Last Updated&rdquo; date above; continued use constitutes acceptance. You may terminate your account at any time via <Link href="/delete-account" className="text-blue-600 font-semibold hover:underline">kurnoolone.com/delete-account</Link>. For complaints under IT Rules 2021, contact our Resident Grievance Officer (<strong>M Paul Pears</strong>) at <a href="mailto:kurnoolone1@gmail.com" className="text-blue-600 font-semibold hover:underline">kurnoolone1@gmail.com</a> (acknowledged within 24 hours, resolved within 15 days).
            </p>
          </section>

          <section className="space-y-2 border-t border-slate-100 pt-6">
            <h2 className="text-base font-bold text-slate-900">10. Governing Law &amp; Jurisdiction</h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              These Terms are governed by the laws of India. Any dispute arising out of or relating to Kurnool One (Android App or Website) shall be subject to the exclusive jurisdiction of the competent courts in <strong>Kurnool, Andhra Pradesh, India</strong>.
            </p>
            <p className="text-xs text-slate-500">
              <strong>Operated by:</strong> Virtual Net Hub (Proprietor: M Paul Pears) • Udyam Reg: UDYAM-AP-07-0117005 • 44-72-A2, Cross Road 3, Prakash Nagar, Kurnool, Andhra Pradesh – 518004, India • Email: <a href={`mailto:${SUPPORT_CONTACT.email}`} className="text-blue-600 font-semibold hover:underline">{SUPPORT_CONTACT.email}</a> • Mobile: {SUPPORT_CONTACT.allMobilesDisplay} • WhatsApp: {SUPPORT_CONTACT.whatsappNumbersDisplay}
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
