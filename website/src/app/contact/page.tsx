import React from 'react';
import Link from 'next/link';
import { Mail, Phone, MapPin, ArrowLeft, ShieldCheck, Clock, MessageCircle } from 'lucide-react';
import { SUPPORT_CONTACT, getPrimaryWhatsAppUrl, getSecondaryWhatsAppUrl } from '@/config/contact';

export const metadata = {
  title: 'Contact Us & Grievance Redressal | Kurnool One',
  description: 'Official contact and Grievance Officer details for Kurnool One.',
  alternates: { canonical: 'https://kurnoolone.com/contact' },
};

export default function ContactPage() {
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
              <Mail className="w-4 h-4 text-blue-600" />
              <span>Support & Grievances</span>
            </div>
            <h1 className="text-3xl font-black text-slate-900 tracking-tight">Contact Us</h1>
            <p className="text-xs text-slate-500">
              Kurnool One — Operated by <strong className="text-slate-700">Virtual Net Hub (Proprietor: M Paul Pears)</strong> • Udyam Reg: UDYAM-AP-07-0117005
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Merchant & General Support */}
            <div className="p-6 rounded-2xl bg-blue-50/50 border border-blue-200 space-y-4">
              <h2 className="text-base font-bold text-blue-950 flex items-center gap-2">
                <MessageCircle className="w-5 h-5 text-blue-600" />
                Merchant & Citizen Helpdesk
              </h2>
              <p className="text-xs text-slate-600 leading-relaxed">
                For questions regarding business listings, verified badges, category additions, or general platform inquiries:
              </p>
              <div className="space-y-2.5 text-xs text-slate-700">
                <div className="flex items-center gap-2.5">
                  <Mail className="w-4 h-4 text-blue-600 shrink-0" />
                  <a href="mailto:kurnoolone1@gmail.com" className="font-bold hover:underline">
                    kurnoolone1@gmail.com
                  </a>
                </div>
                <div className="flex items-start gap-2.5">
                  <Phone className="w-4 h-4 text-emerald-600 shrink-0 mt-1" />
                  <div className="flex flex-col gap-1">
                    <a
                      href={`tel:${SUPPORT_CONTACT.primaryMobile.e164}`}
                      className="font-bold text-slate-800 hover:text-blue-600 hover:underline"
                    >
                      Primary Mobile: {SUPPORT_CONTACT.primaryMobile.display}
                    </a>
                    <a
                      href={`tel:${SUPPORT_CONTACT.secondMobile.e164}`}
                      className="font-bold text-slate-800 hover:text-blue-600 hover:underline"
                    >
                      Mobile 2: {SUPPORT_CONTACT.secondMobile.display}
                    </a>
                    <a
                      href={`tel:${SUPPORT_CONTACT.thirdMobile.e164}`}
                      className="font-bold text-slate-800 hover:text-blue-600 hover:underline"
                    >
                      Mobile 3: {SUPPORT_CONTACT.thirdMobile.display}
                    </a>
                    <a
                      href={getPrimaryWhatsAppUrl('Hello Kurnool One Support')}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-bold text-emerald-700 hover:underline flex items-center gap-1.5 mt-1"
                    >
                      <span>Primary WhatsApp: {SUPPORT_CONTACT.primaryMobile.display}</span>
                    </a>
                    <a
                      href={getSecondaryWhatsAppUrl('Hello Kurnool One Support')}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-bold text-emerald-700 hover:underline flex items-center gap-1.5"
                    >
                      <span>Additional WhatsApp: {SUPPORT_CONTACT.thirdMobile.display}</span>
                    </a>
                    <span className="text-[11px] text-slate-500">(9:00 AM – 9:00 PM IST)</span>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-slate-900">Virtual Net Hub (Proprietor: M Paul Pears)</strong><br />
                    Udyam Reg: UDYAM-AP-07-0117005<br />
                    44-72-A2, Cross Road 3, Prakash Nagar, Kurnool,<br />
                    Andhra Pradesh – 518004, India
                  </span>
                </div>
                <div className="pt-2 border-t border-slate-200 flex flex-wrap items-center gap-2">
                  <a
                    href="https://youtube.com/@kurnoolone?si=zeRP0RR5wl8KR6F3"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 rounded-lg bg-red-50 text-red-700 hover:bg-red-100 font-bold text-[11px] transition"
                  >
                    YouTube (@kurnoolone)
                  </a>
                  <a
                    href="https://instagram.com/kurnoolone"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 rounded-lg bg-pink-50 text-pink-700 hover:bg-pink-100 font-bold text-[11px] transition"
                  >
                    Instagram
                  </a>
                  <a
                    href="https://facebook.com/kurnoolone"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 font-bold text-[11px] transition"
                  >
                    Facebook
                  </a>
                </div>
              </div>
            </div>

            {/* Grievance Officer Box */}
            <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-emerald-600" />
                Resident Grievance Officer
              </h2>
              <p className="text-xs text-slate-600 leading-relaxed">
                Appointed pursuant to Rule 3(2) of the Information Technology (Intermediary Guidelines and Digital Media Ethics Code) Rules, 2021:
              </p>
              <div className="space-y-2 text-xs text-slate-700 bg-white p-3.5 rounded-xl border border-slate-200">
                <p><strong>Officer:</strong> M Paul Pears (Proprietor &amp; Resident Grievance Officer, Virtual Net Hub)</p>
                <p><strong>Designation:</strong> Proprietor &amp; Compliance Lead</p>
                <p><strong>Address:</strong> 44-72-A2, Cross Road 3, Prakash Nagar, Kurnool, Andhra Pradesh – 518004, India</p>
                <p><strong>Email:</strong> <a href="mailto:kurnoolone1@gmail.com" className="text-blue-600 font-bold hover:underline">kurnoolone1@gmail.com</a></p>
                <p><strong>Mobile:</strong> {SUPPORT_CONTACT.allMobilesDisplay} • <strong>WhatsApp:</strong> {SUPPORT_CONTACT.whatsappNumbersDisplay}</p>
                <p><strong>Turnaround:</strong> Grievance acknowledged within 24 hours, resolved within 15 days.</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
