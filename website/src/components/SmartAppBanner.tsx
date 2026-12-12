'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import { X, Download } from 'lucide-react';
import { PLAY_STORE_URL } from './AppInstallModal';
import { useLanguage } from '@/context/LanguageContext';

export default function SmartAppBanner() {
  const { language } = useLanguage();
  const [dismissed, setDismissed] = useState(true);

  useEffect(() => {
    try {
      const hidden = sessionStorage.getItem('k1_smart_app_banner_dismissed');
      if (!hidden) setDismissed(false);
    } catch {
      setDismissed(false);
    }
  }, []);

  if (dismissed) return null;

  const handleDismiss = () => {
    setDismissed(true);
    try {
      sessionStorage.setItem('k1_smart_app_banner_dismissed', '1');
    } catch {}
  };

  return (
    <div className="xl:hidden bg-gradient-to-r from-blue-700 to-indigo-700 text-white px-3 py-2 border-b border-blue-800/40">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Dismiss app banner"
            className="p-1 rounded-full hover:bg-white/15 text-blue-100 shrink-0 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
          <div className="w-7 h-7 rounded-lg bg-white p-0.5 shrink-0 flex items-center justify-center">
            <Image src="/logo.png" alt="Kurnool One" width={24} height={24} className="w-full h-full object-contain" />
          </div>
          <div className="min-w-0 leading-tight">
            <p className="text-[11px] font-black truncate">
              {language === 'te' ? 'కర్నూలు వన్ యాప్' : 'Kurnool One App'}
            </p>
            <p className="text-[10px] text-blue-100 truncate">
              {language === 'te' ? 'ఉచిత పోస్టింగ్, టూ-లెట్ & తక్షణ అలర్ట్‌లు' : 'Free posting, To-Let, Local Market & instant alerts'}
            </p>
          </div>
        </div>
        <a
          href={PLAY_STORE_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white text-blue-800 font-black text-[11px] shadow-xs shrink-0 whitespace-nowrap"
        >
          <Download className="w-3 h-3" />
          <span>{language === 'te' ? 'ఇన్‌స్టాల్' : 'Install'}</span>
        </a>
      </div>
    </div>
  );
}
