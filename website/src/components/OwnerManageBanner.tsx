'use client';

import React from 'react';
import Link from 'next/link';
import { Settings, ChevronRight } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

interface OwnerManageBannerProps {
  type: 'business' | 'professional';
  ownerUid?: string;
  ownerEmail?: string;
  ownerPhone?: string;
}

export default function OwnerManageBanner({
  type,
  ownerUid,
  ownerEmail,
  ownerPhone,
}: OwnerManageBannerProps) {
  const { user } = useAuth();
  if (!user) return null;

  const userPhoneClean = (user.phoneNumber || '').replace(/[^0-9]/g, '').slice(-10);
  const targetPhoneClean = (ownerPhone || '').replace(/[^0-9]/g, '').slice(-10);

  const isOwner = Boolean(
    (ownerUid && user.uid === ownerUid) ||
      (ownerEmail && user.email && user.email.toLowerCase() === ownerEmail.toLowerCase()) ||
      (userPhoneClean && targetPhoneClean && userPhoneClean === targetPhoneClean)
  );

  if (!isOwner) return null;

  const href = type === 'business' ? '/business/dashboard' : '/professional/dashboard';

  return (
    <Link
      href={href}
      className="flex items-center justify-between gap-3 bg-blue-50 hover:bg-blue-100/80 border border-blue-200 rounded-2xl p-4 transition group"
    >
      <div className="flex items-center gap-3 min-w-0">
        <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center shrink-0">
          <Settings className="w-5 h-5" />
        </div>
        <div className="min-w-0">
          <p className="text-sm font-black text-blue-950">
            {type === 'business' ? 'You own this business' : 'You own this profile'}
          </p>
          <p className="text-xs text-blue-700 truncate">
            {type === 'business'
              ? 'Edit details, photos, timings & view customer leads'
              : 'Edit details, visiting charges, hours & view leads'}
          </p>
        </div>
      </div>
      <span className="inline-flex items-center gap-1 bg-blue-600 group-hover:bg-blue-700 text-white text-xs font-black px-3.5 py-2 rounded-xl shrink-0 transition">
        <span>Manage</span>
        <ChevronRight className="w-3.5 h-3.5" />
      </span>
    </Link>
  );
}
