import React from 'react';
import Image from 'next/image';
import { Smartphone, CheckCircle2, ShieldCheck, Zap } from 'lucide-react';

export const PLAY_STORE_URL = 'https://play.google.com/store/apps/details?id=com.kurnoolone';

export default function AppDownloadBanner() {
  return (
    <section className="my-12 max-w-7xl mx-auto px-4 sm:px-8">
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-blue-700 via-blue-600 to-indigo-700 text-white p-8 sm:p-12 shadow-xl border border-blue-400/30">
        <div className="absolute top-0 right-0 -mt-12 -mr-12 w-96 h-96 bg-white/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 -mb-12 -ml-12 w-96 h-96 bg-indigo-400/20 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-8">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 border border-white/20 text-white text-xs font-bold uppercase tracking-wider mb-4 whitespace-nowrap">
              <Smartphone className="w-3.5 h-3.5 shrink-0" />
              <span>Kurnool One Android App</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-black tracking-tight text-white mb-4">
              Get the <span className="text-amber-300">Kurnool One Mobile App</span>
            </h2>
            <p className="text-blue-50 text-base max-w-2xl mb-6 leading-relaxed font-medium">
              Fast local search, instant WhatsApp chats with Kurnool merchants, one-tap directions, and instant city offer notifications directly on your Android phone.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-8 text-sm">
              <div className="flex items-center gap-2 text-white whitespace-nowrap">
                <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
                <span>One-Tap WhatsApp</span>
              </div>
              <div className="flex items-center gap-2 text-white whitespace-nowrap">
                <Zap className="w-4 h-4 text-amber-300 shrink-0" />
                <span>Instant Offer Alerts</span>
              </div>
              <div className="flex items-center gap-2 text-white whitespace-nowrap">
                <ShieldCheck className="w-4 h-4 text-emerald-300 shrink-0" />
                <span>Local Shops &amp; Services</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <a
                href={PLAY_STORE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-3.5 bg-slate-950 hover:bg-black text-white px-5 py-3 rounded-2xl border border-white/25 shadow-xl transition hover:scale-105 whitespace-nowrap"
              >
                <svg viewBox="0 0 24 24" className="w-7 h-7 shrink-0" fill="none">
                  <path d="M3.61 1.814L13.793 12 3.61 22.186a1.52 1.52 0 0 1-.61-1.22V3.034c0-.5.24-.94.61-1.22z" fill="#4285F4" />
                  <path d="M17.247 8.546L13.793 12l3.454 3.454 3.9-2.226c.7-.4.7-1.456 0-1.856l-3.9-2.226z" fill="#FBBC04" />
                  <path d="M3.61 22.186L13.793 12l3.454 3.454-11.98 6.837c-.62.354-1.277.265-1.657-.105z" fill="#EA4335" />
                  <path d="M3.61 1.814c.38-.37 1.037-.459 1.657-.105l11.98 6.837L13.793 12 3.61 1.814z" fill="#34A853" />
                </svg>
                <div className="text-left leading-tight">
                  <div className="text-[10px] uppercase tracking-wider font-semibold text-slate-300">GET IT ON</div>
                  <div className="text-base font-black tracking-tight text-white">Google Play</div>
                </div>
              </a>
              <span className="text-xs text-blue-100 font-semibold">100% Free for Kurnool Residents</span>
            </div>
          </div>

          <div className="lg:col-span-4 flex justify-center">
            <div className="relative w-64 h-68 bg-gradient-to-tr from-blue-600/30 to-indigo-600/30 rounded-3xl p-6 border border-white/15 backdrop-blur-md flex flex-col items-center justify-center text-center shadow-xl">
              <div className="w-24 h-24 rounded-2xl bg-white p-1.5 shadow-lg mb-4 flex items-center justify-center overflow-hidden border border-white/30">
                <Image src="/logo.png" alt="Kurnool One App Icon" width={96} height={96} className="w-full h-full object-contain" />
              </div>
              <div className="font-extrabold text-white text-lg">Kurnool One</div>
              <div className="text-xs text-blue-200 mt-1">Android App on Google Play</div>
              <div className="mt-4 px-3 py-1 bg-emerald-500/20 text-emerald-200 rounded-full text-xs font-bold border border-emerald-400/30 whitespace-nowrap">
                ⚡ Free City Utility App
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
