import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { MapPin, Phone, Mail, Heart, MessageCircle } from 'lucide-react';
import { SUPPORT_CONTACT, getPrimaryWhatsAppUrl, getSecondaryWhatsAppUrl } from '@/config/contact';

export default function Footer() {
  return (
    <footer className="bg-white text-slate-600 border-t border-slate-200 mt-16 pb-24 xl:pb-0">
      <div className="max-w-7xl mx-auto px-4 sm:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          {/* Brand Col */}
          <div>
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl overflow-hidden shadow-md bg-white border border-slate-200 p-0.5 flex items-center justify-center">
                <Image src="/logo.png" alt="Kurnool One Logo" width={40} height={40} className="w-full h-full object-contain" />
              </div>
              <span className="font-extrabold text-2xl text-slate-900 tracking-tight">Kurnool One</span>
            </div>
            <p className="text-sm text-slate-600 leading-relaxed mb-5">
              Kurnool One sells digital listing and promotional visibility plans on its Kurnool city directory, operated by Virtual Net Hub (Proprietor: M Paul Pears).
            </p>
            <a
              href="https://play.google.com/store/apps/details?id=com.kurnoolone"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2.5 bg-slate-950 hover:bg-black text-white px-4 py-2 rounded-xl border border-slate-800 shadow-md transition whitespace-nowrap"
            >
              <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0" fill="none">
                <path d="M3.61 1.814L13.793 12 3.61 22.186a1.52 1.52 0 0 1-.61-1.22V3.034c0-.5.24-.94.61-1.22z" fill="#4285F4" />
                <path d="M17.247 8.546L13.793 12l3.454 3.454 3.9-2.226c.7-.4.7-1.456 0-1.856l-3.9-2.226z" fill="#FBBC04" />
                <path d="M3.61 22.186L13.793 12l3.454 3.454-11.98 6.837c-.62.354-1.277.265-1.657-.105z" fill="#EA4335" />
                <path d="M3.61 1.814c.38-.37 1.037-.459 1.657-.105l11.98 6.837L13.793 12 3.61 1.814z" fill="#34A853" />
              </svg>
              <div className="text-left leading-tight">
                <div className="text-[9px] uppercase tracking-wider text-slate-300 font-semibold">GET IT ON</div>
                <div className="text-xs font-black text-white">Google Play</div>
              </div>
            </a>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="text-slate-900 font-bold text-sm tracking-wider uppercase mb-5">Quick Explore</h4>
            <ul className="space-y-3 text-sm">
              <li>
                <Link href="/directory" className="hover:text-blue-600 font-semibold transition">
                  Businesses
                </Link>
              </li>
              <li>
                <Link href="/directory?tab=professionals" className="hover:text-blue-600 font-semibold transition">
                  Professionals
                </Link>
              </li>
              <li>
                <Link href="/offers" className="hover:text-amber-700 font-semibold transition">
                  Local Offers
                </Link>
              </li>
              <li>
                <Link href="/news" className="text-indigo-700 hover:text-indigo-900 font-semibold transition">
                  City Updates
                </Link>
              </li>
              <li>
                <Link href="/explore" className="hover:text-blue-600 font-semibold transition">
                  Explore Kurnool
                </Link>
              </li>
              <li className="pt-2 border-t border-slate-100 text-xs text-slate-500">
                Free community boards:{' '}
                <Link href="/rent" className="text-teal-700 hover:underline font-semibold">
                  To-Let Board
                </Link>{' '}
                •{' '}
                <Link href="/offers?tab=market" className="text-emerald-700 hover:underline font-semibold">
                  Local Market
                </Link>
              </li>
            </ul>
          </div>

          {/* For Merchants */}
          <div>
            <h4 className="text-slate-900 font-bold text-sm tracking-wider uppercase mb-5">For Businesses &amp; Pros</h4>
            <ul className="space-y-3 text-sm">
              <li>
                <Link href="/register-business" className="text-blue-600 hover:text-blue-800 font-semibold transition">
                  + Add Business
                </Link>
              </li>
              <li>
                <Link href="/register-professional" className="text-teal-700 hover:text-teal-900 font-semibold transition">
                  + Join as Professional
                </Link>
              </li>
              <li>
                <Link href="/business/dashboard" className="text-slate-700 hover:text-blue-600 font-semibold transition">
                  Manage Business
                </Link>
              </li>
              <li>
                <Link href="/professional/dashboard" className="text-slate-700 hover:text-blue-600 font-semibold transition">
                  Manage Professional
                </Link>
              </li>
              <li>
                <Link href="/pricing" className="text-amber-700 hover:text-amber-900 font-semibold transition">
                  Listing Plans &amp; Pricing
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact & City Info */}
          <div>
            <h4 className="text-slate-900 font-bold text-sm tracking-wider uppercase mb-5">Contact & Support</h4>
            <div className="space-y-3 text-sm">
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-blue-600 shrink-0 mt-1" />
                <span>Virtual Net Hub • 44-72-A2, Cross Road 3, Prakash Nagar, Kurnool, Andhra Pradesh – 518004, India</span>
              </div>
              <div className="flex items-start gap-2.5">
                <Phone className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <div className="flex flex-col gap-1">
                  <a href={`tel:${SUPPORT_CONTACT.primaryMobile.e164}`} className="hover:text-blue-600 transition whitespace-nowrap">{SUPPORT_CONTACT.primaryMobile.display}</a>
                  <a href={`tel:${SUPPORT_CONTACT.secondMobile.e164}`} className="hover:text-blue-600 transition whitespace-nowrap">{SUPPORT_CONTACT.secondMobile.display}</a>
                  <a href={`tel:${SUPPORT_CONTACT.thirdMobile.e164}`} className="hover:text-blue-600 transition whitespace-nowrap">{SUPPORT_CONTACT.thirdMobile.display}</a>
                </div>
              </div>
              <div className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-blue-600 shrink-0" />
                <a href={`mailto:${SUPPORT_CONTACT.email}`} className="hover:text-blue-600 transition whitespace-nowrap">{SUPPORT_CONTACT.email}</a>
              </div>
              {/* Official Kurnool One WhatsApp & Social Channels */}
              <div className="pt-3 border-t border-slate-100">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">Connect With Kurnool One</p>
                <div className="flex flex-wrap gap-2">
                  <a
                    href={getPrimaryWhatsAppUrl('Hi Kurnool One Support, I need help')}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold transition"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>WhatsApp 1</span>
                  </a>
                  <a
                    href={getSecondaryWhatsAppUrl('Hi Kurnool One Support, I need help')}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold transition"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>WhatsApp 2</span>
                  </a>
                  <a
                    href="https://instagram.com/kurnoolone"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 rounded-lg bg-pink-50 hover:bg-pink-100 text-pink-700 border border-pink-200 text-xs font-bold transition"
                  >
                    Instagram
                  </a>
                  <a
                    href="https://facebook.com/kurnoolone"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-xs font-bold transition"
                  >
                    Facebook
                  </a>
                  <a
                    href="https://youtube.com/@kurnoolone?si=zeRP0RR5wl8KR6F3"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-bold transition"
                  >
                    YouTube
                  </a>
                </div>
              </div>
            </div>
            <div className="mt-6 p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-500">
              <p className="font-semibold text-slate-700 mb-1">Notice:</p>
              Kurnool One is an independent digital community platform and is not affiliated with or endorsed by the Kurnool Municipal Corporation.
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="mt-14 pt-8 border-t border-slate-200 flex flex-col md:flex-row items-center justify-between text-xs text-slate-500 gap-4">
          <p className="text-center md:text-left">© {new Date().getFullYear()} Kurnool One • Operated by Virtual Net Hub (Proprietor: M Paul Pears) • Udyam Reg: UDYAM-AP-07-0117005.</p>
          <div className="flex flex-wrap items-center justify-center gap-3 text-xs font-semibold text-slate-600">
            <Link href="/pricing" className="hover:text-blue-600 transition whitespace-nowrap">Pricing</Link>
            <span>•</span>
            <Link href="/privacy" className="hover:text-blue-600 transition whitespace-nowrap">Privacy Policy</Link>
            <span>•</span>
            <Link href="/terms" className="hover:text-blue-600 transition whitespace-nowrap">Terms &amp; Conditions</Link>
            <span>•</span>
            <Link href="/shipping-policy" className="hover:text-blue-600 transition whitespace-nowrap">Shipping Policy</Link>
            <span>•</span>
            <Link href="/refund-policy" className="hover:text-blue-600 transition whitespace-nowrap">Cancellation &amp; Refunds</Link>
            <span>•</span>
            <Link href="/disclaimer" className="hover:text-blue-600 transition whitespace-nowrap">Disclaimer</Link>
            <span>•</span>
            <Link href="/delete-account" className="hover:text-rose-600 transition whitespace-nowrap">Delete Account</Link>
            <span>•</span>
            <Link href="/contact" className="hover:text-blue-600 transition whitespace-nowrap">Contact Us</Link>
          </div>
          <div className="flex items-center gap-1 whitespace-nowrap">
            <span>Built with</span>
            <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500 inline" />
            <span>for Kurnool</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
