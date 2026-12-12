'use client';

import React, { useState } from 'react';
import { Navigation } from 'lucide-react';
import AppInstallModal from './AppInstallModal';

export default function ExploreNavigateButton({ placeName }: { placeName: string }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs shadow-xs transition active:scale-95 cursor-pointer"
      >
        <Navigation className="w-3.5 h-3.5 text-emerald-400" />
        <span>Navigate in Google Maps</span>
      </button>
      <AppInstallModal
        isOpen={open}
        onClose={() => setOpen(false)}
        actionName={`get GPS directions & full photo gallery for ${placeName}`}
        strict
      />
    </>
  );
}
