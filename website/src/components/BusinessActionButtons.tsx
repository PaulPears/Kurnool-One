'use client';

import React, { useEffect, useState } from 'react';
import { Phone, MessageCircle, Navigation, Globe, Share2, Check } from 'lucide-react';
import { trackBusinessInteraction, recordCustomerLead } from '@/services/directoryService';
import { useAuth } from '@/context/AuthContext';

interface BusinessActionButtonsProps {
  businessId: string;
  phone: string;
  whatsapp?: string;
  mapsUrl: string;
  website?: string;
  name: string;
  ownerUid?: string;
  isPaid?: boolean;
}

export default function BusinessActionButtons({
  businessId,
  phone,
  whatsapp,
  mapsUrl,
  website,
  name,
  ownerUid,
  isPaid = false,
}: BusinessActionButtonsProps) {
  const [copied, setCopied] = useState(false);
  const { user } = useAuth();

  // Track profile view on page load (guarded by sessionStorage per business)
  useEffect(() => {
    if (!businessId) return;
    const sessionKey = `viewed_biz_${businessId}`;
    if (!sessionStorage.getItem(sessionKey)) {
      trackBusinessInteraction(businessId, 'view');
      if (!ownerUid || user?.uid !== ownerUid) {
        recordCustomerLead({
          targetId: businessId,
          targetType: 'business',
          targetOwnerUid: ownerUid,
          targetName: name,
          actionType: 'view',
          citizenUid: user?.uid,
          citizenName: user?.displayName || 'Kurnool Resident',
          citizenPhone: user?.phoneNumber || '',
        });
      }
      sessionStorage.setItem(sessionKey, 'true');
    }
  }, [businessId, name, ownerUid, user]);

  const handleCallClick = () => {
    trackBusinessInteraction(businessId, 'call');
    if (!ownerUid || user?.uid !== ownerUid) {
      recordCustomerLead({
        targetId: businessId,
        targetType: 'business',
        targetOwnerUid: ownerUid,
        targetName: name,
        actionType: 'call',
        citizenUid: user?.uid,
        citizenName: user?.displayName || 'Kurnool Resident',
        citizenPhone: user?.phoneNumber || '',
      });
    }
  };

  const handleWhatsAppClick = () => {
    trackBusinessInteraction(businessId, 'whatsapp');
    if (!ownerUid || user?.uid !== ownerUid) {
      recordCustomerLead({
        targetId: businessId,
        targetType: 'business',
        targetOwnerUid: ownerUid,
        targetName: name,
        actionType: 'whatsapp',
        citizenUid: user?.uid,
        citizenName: user?.displayName || 'Kurnool Resident',
        citizenPhone: user?.phoneNumber || '',
      });
    }
  };

  const handleShareClick = async () => {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${name} | Kurnool One`,
          text: `Check out ${name} on Kurnool One!`,
          url,
        });
      } catch {
        // User cancelled or share failed
      }
    } else {
      try {
        await navigator.clipboard.writeText(url);
        setCopied(true);
        setTimeout(() => setCopied(false), 2500);
      } catch {
        // Fallback silently when clipboard API is blocked
      }
    }
  };

  const cleanWa = (whatsapp || phone || '').replace(/[^0-9]/g, '');
  const waNumber = cleanWa.startsWith('91') && cleanWa.length > 10 ? cleanWa : `91${cleanWa.slice(-10)}`;
  const waHref = `https://wa.me/${waNumber}?text=${encodeURIComponent(
    `Hello ${name}, I found your listing on Kurnool One.\n\nDownload Kurnool One App: https://play.google.com/store/apps/details?id=com.kurnoolone`
  )}`;

  return (
    <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto max-w-full">
      {/* Call CTA — Available for all plans */}
      {phone && (
        <a
          href={`tel:${phone}`}
          onClick={handleCallClick}
          className="flex-1 sm:flex-initial flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 active:scale-95 text-white font-black text-xs sm:text-sm px-4 sm:px-6 py-3 rounded-2xl shadow-md transition whitespace-nowrap"
        >
          <Phone className="w-4 h-4 shrink-0" />
          <span>Call Now</span>
        </a>
      )}

      {/* WhatsApp CTA — Paid plans only (matches App) */}
      {isPaid && (whatsapp || phone) && (
        <a
          href={waHref}
          target="_blank"
          rel="noopener noreferrer"
          onClick={handleWhatsAppClick}
          className="flex-1 sm:flex-initial flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white font-black text-xs sm:text-sm px-4 sm:px-6 py-3 rounded-2xl shadow-md transition whitespace-nowrap"
        >
          <MessageCircle className="w-4 h-4 shrink-0" />
          <span>WhatsApp</span>
        </a>
      )}

      {/* Directions CTA — Paid plans only when Google Maps link/coords exist */}
      {isPaid && mapsUrl && (
        <a
          href={mapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex-1 sm:flex-initial flex items-center justify-center gap-2 bg-sky-600 hover:bg-sky-700 active:scale-95 text-white font-black text-xs sm:text-sm px-4 sm:px-6 py-3 rounded-2xl shadow-md transition whitespace-nowrap"
        >
          <Navigation className="w-4 h-4 shrink-0" />
          <span>Map</span>
        </a>
      )}

      {/* Website CTA — Paid plans only (matches App) */}
      {isPaid && website && (
        <a
          href={website.startsWith('http') ? website : `https://${website}`}
          target="_blank"
          rel="noopener noreferrer"
          className="flex-1 sm:flex-initial flex items-center justify-center gap-2 bg-purple-600 hover:bg-purple-700 active:scale-95 text-white font-black text-xs sm:text-sm px-4 sm:px-6 py-3 rounded-2xl shadow-md transition whitespace-nowrap"
        >
          <Globe className="w-4 h-4 shrink-0" />
          <span>Website</span>
        </a>
      )}

      {/* Share CTA */}
      <button
        type="button"
        onClick={handleShareClick}
        aria-label="Share Listing"
        className="p-3 bg-slate-100 hover:bg-slate-200 active:scale-95 text-slate-700 rounded-2xl transition cursor-pointer border border-slate-200"
        title="Share Business Listing"
      >
        {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Share2 className="w-4 h-4" />}
      </button>
    </div>
  );
}
