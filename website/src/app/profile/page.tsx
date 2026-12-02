'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  User as UserIcon,
  Building2,
  Briefcase,
  HeartPulse,
  LogOut,
  CheckCircle2,
  ChevronRight,
  Phone,
  Mail,
  ArrowRight,
  PlusCircle,
  Sparkles,
  Share2,
  MessageCircle,
  Trash2,
} from 'lucide-react';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '@/config/firebase';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';

export default function CitizenProfilePage() {
  const { user, hasBusiness, hasProfessional, hasBloodDonor, logout, loading } = useAuth();
  const { t } = useLanguage();
  const router = useRouter();
  const [partnerCode, setPartnerCode] = useState<string | null>(null);

  useEffect(() => {
    if (!user?.uid) return;
    getDoc(doc(db, 'partners', user.uid))
      .then((snap) => {
        if (snap.exists()) {
          setPartnerCode(snap.data()?.partnerCode || null);
        }
      })
      .catch(() => {});
  }, [user?.uid]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center py-20">
        <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center px-4 py-20">
        <div className="bg-white rounded-3xl border border-slate-200 p-8 sm:p-10 max-w-md w-full text-center space-y-4 shadow-sm">
          <div className="w-16 h-16 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto">
            <UserIcon className="w-8 h-8" />
          </div>
          <h2 className="text-2xl font-black text-slate-900">
            {t('Sign In to View Profile', 'ప్రొఫైల్ చూడటానికి లాగిన్ అవ్వండి')}
          </h2>
          <p className="text-xs text-slate-500 leading-relaxed">
            {t(
              'Sign in to manage your registered business, skilled professional profile, Partner Program code, and community listings.',
              'మీ వ్యాపారాలు, ప్రొఫెషనల్ వివరాలు మరియు పార్ట్‌నర్ కోడ్ చూడటానికి లాగిన్ అవ్వండి.'
            )}
          </p>
          <Link
            href="/login?returnUrl=/profile"
            className="w-full inline-flex items-center justify-center gap-2 py-3.5 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm shadow-md transition"
          >
            <span>{t('Continue to Sign In', 'లాగిన్ చేయండి')}</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    );
  }

  const handleShare = () => {
    const shareText = `Discover Kurnool businesses, skilled pros, rent houses, blood donors & local offers on Kurnool One!\nhttps://kurnoolone.com\nApp: https://play.google.com/store/apps/details?id=com.kurnoolone`;
    if (typeof navigator !== 'undefined' && navigator.share) {
      navigator.share({ title: 'Kurnool One', text: shareText, url: 'https://kurnoolone.com' }).catch(() => {});
    } else if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(shareText);
      alert('Kurnool One link copied to clipboard!');
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 py-8 sm:py-12">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 space-y-6">
        {/* ─── 1. SINGLE UNIFIED PROFILE CARD (Matching Mobile App) ─── */}
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="h-20 bg-gradient-to-r from-blue-800 via-blue-700 to-indigo-800" />
          <div className="px-6 pb-6 -mt-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="flex flex-col sm:flex-row items-center sm:items-end gap-4 text-center sm:text-left">
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName || 'Profile'}
                  className="w-20 h-20 rounded-2xl object-cover shadow-md border-4 border-white bg-white shrink-0"
                />
              ) : (
                <div className="w-20 h-20 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white flex items-center justify-center font-black text-3xl shadow-md border-4 border-white shrink-0">
                  {user.displayName?.charAt(0) || user.email?.charAt(0)?.toUpperCase() || 'K'}
                </div>
              )}

              <div className="space-y-1 pt-1">
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                  <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                    {user.displayName || 'Kurnool Citizen'}
                  </h1>
                  <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-700 text-[11px] font-bold px-2.5 py-0.5 rounded-full border border-emerald-200">
                    <CheckCircle2 className="w-3 h-3" />
                    Member
                  </span>
                </div>
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3 text-xs text-slate-500">
                  {user.email && (
                    <span className="inline-flex items-center gap-1">
                      <Mail className="w-3.5 h-3.5 text-slate-400" />
                      {user.email}
                    </span>
                  )}
                  {user.phoneNumber && (
                    <span className="inline-flex items-center gap-1">
                      <Phone className="w-3.5 h-3.5 text-slate-400" />
                      {user.phoneNumber}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleShare}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition cursor-pointer"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>Share</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  logout();
                  router.push('/');
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold transition cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>

          {(hasBusiness || hasProfessional || hasBloodDonor || partnerCode) && (
            <div className="px-6 py-3 bg-slate-50 border-t border-slate-100 flex flex-wrap items-center gap-2">
              {hasBusiness && (
                <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200 text-[11px] font-bold inline-flex items-center gap-1">
                  <Building2 className="w-3 h-3" /> Business Owner
                </span>
              )}
              {hasProfessional && (
                <span className="px-2.5 py-0.5 rounded-full bg-teal-50 text-teal-700 border border-teal-200 text-[11px] font-bold inline-flex items-center gap-1">
                  <Briefcase className="w-3 h-3" /> Skilled Pro
                </span>
              )}
              {partnerCode && (
                <span className="px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-[11px] font-bold inline-flex items-center gap-1">
                  <Sparkles className="w-3 h-3" /> Partner ({partnerCode})
                </span>
              )}
              {hasBloodDonor && (
                <span className="px-2.5 py-0.5 rounded-full bg-red-50 text-red-700 border border-red-200 text-[11px] font-bold inline-flex items-center gap-1">
                  <HeartPulse className="w-3 h-3" /> Blood Donor
                </span>
              )}
            </div>
          )}
        </div>

        {/* ─── 2. MANAGE LISTINGS & GROWTH (EXACT APP STRUCTURE) ─── */}
        <div className="space-y-3">
          <h2 className="text-xs font-black uppercase tracking-wider text-blue-800 px-1">
            {t('Manage Listings & Growth', 'వ్యాపార & వృత్తి నిర్వహణ')}
          </h2>

          {/* Business Portal */}
          <Link
            href={hasBusiness ? '/business/dashboard' : '/register-business'}
            className="p-5 rounded-2xl bg-white border border-blue-200 hover:border-blue-500 hover:shadow-md transition flex items-center justify-between group"
          >
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                {hasBusiness ? <Building2 className="w-6 h-6" /> : <PlusCircle className="w-6 h-6" />}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-bold text-sm sm:text-base text-slate-900 group-hover:text-blue-600 transition">
                    {hasBusiness ? 'My Business Listings & Leads' : 'Register Your Shop / Business'}
                  </h3>
                  {hasBusiness && (
                    <span className="px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 text-[10px] font-black">ACTIVE</span>
                  )}
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  {hasBusiness
                    ? 'View customer leads, edit working hours, post offers & bazaar items'
                    : 'List your Kurnool shop, get verified & receive direct customer inquiries'}
                </p>
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-blue-500 group-hover:translate-x-0.5 transition shrink-0" />
          </Link>

          {/* Professional Portal */}
          <Link
            href={hasProfessional ? '/professional/dashboard' : '/register-professional'}
            className="p-5 rounded-2xl bg-white border border-teal-200 hover:border-teal-500 hover:shadow-md transition flex items-center justify-between group"
          >
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-teal-50 text-teal-600 flex items-center justify-center shrink-0">
                {hasProfessional ? <Briefcase className="w-6 h-6" /> : <PlusCircle className="w-6 h-6" />}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-bold text-sm sm:text-base text-teal-900 group-hover:text-teal-700 transition">
                    {hasProfessional ? 'My Professional Services & Clients' : 'Register as Skilled Professional'}
                  </h3>
                  {hasProfessional && (
                    <span className="px-2 py-0.5 rounded-full bg-teal-100 text-teal-800 text-[10px] font-black">ACTIVE</span>
                  )}
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  {hasProfessional
                    ? 'Manage service rates, areas, client leads & offers'
                    : 'List your skill (Electrician, Plumber, Doctor, Advocate, Freelancer, etc.)'}
                </p>
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-teal-600 group-hover:translate-x-0.5 transition shrink-0" />
          </Link>

          {/* Kurnool One Partner Program Portal (Opens Dedicated /partner Page) */}
          <Link
            href="/partner"
            className="p-5 rounded-2xl bg-amber-50/70 border border-amber-300 hover:border-amber-500 hover:shadow-md transition flex items-center justify-between group"
          >
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                <Sparkles className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-bold text-sm sm:text-base text-amber-950 group-hover:text-amber-700 transition">
                    Kurnool One Partner Program
                  </h3>
                  <span className="px-2 py-0.5 rounded-full bg-amber-200 text-amber-900 text-[10px] font-black">
                    {partnerCode ? partnerCode : 'EARN'}
                  </span>
                </div>
                <p className="text-xs text-amber-900/80 mt-0.5">
                  Onboard local shops &amp; pros. Earn ₹50–₹250 per paid listing + renewal rewards via monthly UPI payout!
                </p>
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-amber-700 group-hover:translate-x-0.5 transition shrink-0" />
          </Link>
        </div>

        {/* ─── 3. CONNECT & ACCOUNT SUPPORT ─── */}
        <div className="space-y-3">
          <h2 className="text-xs font-black uppercase tracking-wider text-slate-600 px-1">
            {t('Connect & Support', 'సంప్రదింపు & సహాయం')}
          </h2>

          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
            <div className="flex flex-wrap gap-2">
              <a
                href="https://wa.me/917780533086?text=Hi%20Kurnool%20One%20Support%2C%20I%20need%20help"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold transition"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>WhatsApp Line 1 (+91 77805 33086)</span>
              </a>
              <a
                href="https://wa.me/919063367768?text=Hi%20Kurnool%20One%20Support%2C%20I%20need%20help"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold transition"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>WhatsApp Line 2 (+91 90633 67768)</span>
              </a>
              <a
                href="https://instagram.com/kurnoolone"
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 py-2 rounded-xl bg-pink-50 hover:bg-pink-100 text-pink-700 border border-pink-200 text-xs font-bold transition"
              >
                Instagram
              </a>
              <a
                href="https://facebook.com/kurnoolone"
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-xs font-bold transition"
              >
                Facebook
              </a>
              <a
                href="https://youtube.com/@kurnoolone"
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 py-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-bold transition"
              >
                YouTube
              </a>
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
              <span>Helpline Hours: 9:00 AM – 9:00 PM IST</span>
              <Link
                href="/delete-account"
                className="inline-flex items-center gap-1 text-rose-600 hover:text-rose-700 font-bold hover:underline"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete Account</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
