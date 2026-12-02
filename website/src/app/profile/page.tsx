'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  User as UserIcon,
  Building2,
  Briefcase,
  HeartPulse,
  ShieldCheck,
  Home,
  Newspaper,
  LogOut,
  Trash2,
  CheckCircle2,
  ChevronRight,
  ExternalLink,
  Phone,
  Mail,
  ArrowRight,
  PlusCircle,
  Sparkles,
} from 'lucide-react';
import { doc, getDoc, setDoc, updateDoc, collection, query, where, getDocs, limit, serverTimestamp } from 'firebase/firestore';
import { db } from '@/config/firebase';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';

export default function CitizenProfilePage() {
  const { user, profile, hasBusiness, hasProfessional, hasBloodDonor, isAdmin, myBusinessId, myProfessionalId, logout, loading } = useAuth();
  const { t } = useLanguage();
  const router = useRouter();
  const [partnerInfo, setPartnerInfo] = useState<any | null>(null);
  const [partnerLedger, setPartnerLedger] = useState<any[]>([]);
  const [upiInput, setUpiInput] = useState('');
  const [partnerPhoneInput, setPartnerPhoneInput] = useState('');
  const [savingPartner, setSavingPartner] = useState(false);
  const [partnerMsg, setPartnerMsg] = useState('');

  useEffect(() => {
    if (!user?.uid) return;
    getDoc(doc(db, 'partners', user.uid))
      .then((snap) => {
        if (snap.exists()) {
          const data = snap.data();
          setPartnerInfo(data);
          setUpiInput(data.upiId || '');
        }
      })
      .catch(() => {});
    getDocs(query(collection(db, 'partner_ledger'), where('partnerUid', '==', user.uid), limit(20)))
      .then((snap) => {
        const rows = snap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .sort((a: any, b: any) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
        setPartnerLedger(rows);
      })
      .catch(() => {});
  }, [user?.uid]);

  const handleActivatePartner = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.uid) return;
    const cleanUpi = upiInput.trim();
    if (!cleanUpi.includes('@')) {
      setPartnerMsg('Please enter a valid UPI ID (e.g. name@okaxis or 9876543210@ybl).');
      return;
    }
    setSavingPartner(true);
    setPartnerMsg('');
    try {
      const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
      let suffix = '';
      for (let i = 0; i < 4; i++) suffix += chars[Math.floor(Math.random() * chars.length)];
      const newCode = `KNL-${suffix}`;
      const payload = {
        uid: user.uid,
        fullName: user.displayName || 'Kurnool Partner',
        email: user.email || '',
        phone: partnerPhoneInput.trim() || user.phoneNumber || '',
        upiId: cleanUpi,
        partnerCode: newCode,
        onboardedCount: 0,
        earnedCommission: 0,
        pendingCommission: 0,
        status: 'active',
        createdAt: serverTimestamp(),
      };
      await setDoc(doc(db, 'partners', user.uid), payload);
      setPartnerInfo(payload);
      setPartnerMsg(`Partner Code ${newCode} activated!`);
    } catch {
      setPartnerMsg('Could not activate Partner account. Please try again.');
    } finally {
      setSavingPartner(false);
    }
  };

  const handleUpdateUpi = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.uid) return;
    const cleanUpi = upiInput.trim();
    if (!cleanUpi.includes('@')) {
      setPartnerMsg('Please enter a valid UPI ID (e.g. name@okaxis).');
      return;
    }
    setSavingPartner(true);
    setPartnerMsg('');
    try {
      await updateDoc(doc(db, 'partners', user.uid), { upiId: cleanUpi });
      setPartnerInfo((prev: any) => (prev ? { ...prev, upiId: cleanUpi } : prev));
      setPartnerMsg('UPI ID updated successfully!');
    } catch {
      setPartnerMsg('Failed to update UPI ID.');
    } finally {
      setSavingPartner(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center py-20">
        <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center px-4 py-20">
        <div className="bg-white rounded-3xl border border-slate-200 p-8 sm:p-10 max-w-md w-full text-center space-y-4 shadow-sm">
          <div className="w-16 h-16 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto">
            <UserIcon className="w-8 h-8" />
          </div>
          <h2 className="text-2xl font-black text-slate-900">
            {t('Sign In to View Profile', 'ప్రొఫైల్ చూడటానికి లాగిన్ అవ్వండి')}
          </h2>
          <p className="text-xs text-slate-500 leading-relaxed">
            {t(
              'Sign in with your Google account or phone number to view your registered businesses, professional profiles, and voluntary donor status.',
              'మీ వ్యాపారాలు, ప్రొఫెషనల్ వివరాలు మరియు రక్తదాత సమాచారం చూడటానికి లాగిన్ అవ్వండి.'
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

  return (
    <div className="min-h-screen bg-slate-100 py-8 sm:py-12">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-6">
        {/* Colored Profile Header Strip */}
        <div className="bg-gradient-to-r from-blue-800 via-blue-700 to-indigo-800 text-white rounded-3xl p-6 shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="text-[11px] font-black uppercase tracking-wider text-blue-200">Kurnool One Account</span>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight mt-0.5">
              {user.displayName || 'Kurnool Citizen'}
            </h1>
            <p className="text-xs text-blue-100 mt-1">{user.email || user.phoneNumber || 'Signed in member'}</p>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                const shareText = `Discover Kurnool businesses, skilled pros, rent houses, blood donors & local offers on Kurnool One!\nhttps://kurnoolone.com\n📲 App: https://play.google.com/store/apps/details?id=com.kurnoolone`;
                if (typeof navigator !== 'undefined' && navigator.share) {
                  navigator.share({ title: 'Kurnool One', text: shareText, url: 'https://kurnoolone.com' }).catch(() => {});
                } else if (typeof navigator !== 'undefined' && navigator.clipboard) {
                  navigator.clipboard.writeText(shareText);
                  alert('Kurnool One link copied to clipboard!');
                }
              }}
              className="px-4 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold border border-white/20 transition cursor-pointer whitespace-nowrap"
            >
              Share Kurnool One
            </button>
            <button
              onClick={() => {
                logout();
                router.push('/');
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 transition shrink-0 cursor-pointer whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>

        {/* ─── 1. USER IDENTITY CARD ─── */}
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 space-y-4">
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5 text-center sm:text-left">
            {user.photoURL ? (
              <img
                src={user.photoURL}
                alt={user.displayName || 'Profile'}
                className="w-16 h-16 rounded-2xl object-cover shadow-md shrink-0 border border-slate-200"
              />
            ) : (
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white flex items-center justify-center font-black text-2xl shadow-md shrink-0">
                {user.displayName?.charAt(0) || user.email?.charAt(0)?.toUpperCase() || 'K'}
              </div>
            )}

            <div className="flex-1 space-y-1.5">
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                <h2 className="text-xl font-black text-slate-900 tracking-tight">
                  {user.displayName || 'Kurnool Citizen'}
                </h2>
                <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-700 text-xs font-bold px-2.5 py-0.5 rounded-full border border-emerald-200">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Kurnool One Member
                </span>
              </div>

              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-4 text-xs text-slate-600 pt-1">
                {user.email && (
                  <div className="flex items-center gap-1.5 font-medium">
                    <Mail className="w-3.5 h-3.5 text-slate-400" />
                    <span>{user.email}</span>
                  </div>
                )}
                {user.phoneNumber && (
                  <div className="flex items-center gap-1.5 font-medium">
                    <Phone className="w-3.5 h-3.5 text-slate-400" />
                    <span>{user.phoneNumber}</span>
                  </div>
                )}
              </div>

              {/* Badges of Registered Roles (Matches App — no Admin badge exposed on citizen profile) */}
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-2">
                {hasBusiness && (
                  <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200 text-[11px] font-bold inline-flex items-center gap-1">
                    <Building2 className="w-3 h-3" /> Business Owner
                  </span>
                )}
                {hasProfessional && (
                  <span className="px-2.5 py-0.5 rounded-full bg-teal-50 text-teal-700 border border-teal-200 text-[11px] font-bold inline-flex items-center gap-1">
                    <Briefcase className="w-3 h-3" /> Service Specialist
                  </span>
                )}
                {hasBloodDonor && (
                  <span className="px-2.5 py-0.5 rounded-full bg-red-50 text-red-700 border border-red-200 text-[11px] font-bold inline-flex items-center gap-1">
                    <HeartPulse className="w-3 h-3" /> Blood Donor
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* ─── 2. MY MANAGEMENT PORTALS ─── */}
        <div className="space-y-4">
          <h2 className="text-lg font-bold text-slate-900">
            {t('My Dashboards & Portals', 'నా డాష్‌బోర్డులు')}
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Business Dashboard Portal */}
            {hasBusiness ? (
              <Link
                href="/business/dashboard"
                className="p-5 rounded-2xl bg-white border border-slate-200 hover:border-blue-500 hover:shadow-md transition flex items-center justify-between group"
              >
                <div className="flex items-center gap-3.5">
                  <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                    <Building2 className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-slate-900 group-hover:text-blue-600 transition">
                      Business Dashboard
                    </h3>
                    <p className="text-xs text-slate-500">Manage shop profile, leads & offers</p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-blue-600 group-hover:translate-x-0.5 transition" />
              </Link>
            ) : (
              <Link
                href="/register-business"
                className="p-5 rounded-2xl bg-white border border-slate-200 border-dashed hover:border-blue-500 hover:bg-blue-50/50 transition flex items-center justify-between group"
              >
                <div className="flex items-center gap-3.5">
                  <div className="w-11 h-11 rounded-xl bg-slate-100 text-slate-500 flex items-center justify-center">
                    <PlusCircle className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-slate-900 group-hover:text-blue-600 transition">
                      Register Your Shop / Business
                    </h3>
                    <p className="text-xs text-slate-500">Get listed on Kurnool One directory</p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-blue-600 transition" />
              </Link>
            )}

            {/* Professional Portal */}
            {hasProfessional ? (
              <Link
                href="/professional/dashboard"
                className="p-5 rounded-2xl bg-white border border-slate-200 hover:border-teal-500 hover:shadow-md transition flex items-center justify-between group"
              >
                <div className="flex items-center gap-3.5">
                  <div className="w-11 h-11 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center">
                    <Briefcase className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-slate-900 group-hover:text-teal-600 transition">
                      Professional Dashboard
                    </h3>
                    <p className="text-xs text-slate-500">Manage service rates & customer leads</p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-teal-600 group-hover:translate-x-0.5 transition" />
              </Link>
            ) : (
              <Link
                href="/register-professional"
                className="p-5 rounded-2xl bg-white border border-slate-200 border-dashed hover:border-teal-500 hover:bg-teal-50/50 transition flex items-center justify-between group"
              >
                <div className="flex items-center gap-3.5">
                  <div className="w-11 h-11 rounded-xl bg-slate-100 text-slate-500 flex items-center justify-center">
                    <PlusCircle className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-slate-900 group-hover:text-teal-600 transition">
                      Register as Service Specialist
                    </h3>
                    <p className="text-xs text-slate-500">Electrician, Plumber, Creator, Doctor, etc.</p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-teal-600 transition" />
              </Link>
            )}

            {/* Support, Social & Legal Card (Exact App Parity) */}
            <div className="p-5 rounded-2xl bg-white border border-slate-200 space-y-3 sm:col-span-2">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <h3 className="font-bold text-sm text-slate-900">Connect, Support &amp; Legal</h3>
                <span className="text-[11px] font-semibold text-slate-500">Helpline Hours: 9:00 AM – 9:00 PM</span>
              </div>
              <div className="flex flex-wrap gap-2">
                <a
                  href="https://wa.me/917780533086?text=Hi%20Kurnool%20One%20Support%2C%20I%20need%20help"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold transition whitespace-nowrap"
                >
                  WhatsApp Helpline 1 (+91 77805 33086)
                </a>
                <a
                  href="https://wa.me/919063367768?text=Hi%20Kurnool%20One%20Support%2C%20I%20need%20help"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold transition whitespace-nowrap"
                >
                  WhatsApp Helpline 2 (+91 90633 67768)
                </a>
                <a
                  href="https://instagram.com/kurnoolone"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 rounded-xl bg-pink-50 hover:bg-pink-100 text-pink-700 border border-pink-200 text-xs font-bold transition whitespace-nowrap"
                >
                  Instagram
                </a>
                <a
                  href="https://facebook.com/kurnoolone"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-xs font-bold transition whitespace-nowrap"
                >
                  Facebook
                </a>
                <a
                  href="https://youtube.com/@kurnoolone"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-bold transition whitespace-nowrap"
                >
                  YouTube
                </a>
              </div>
              <div className="flex flex-wrap gap-3 pt-1 text-[11px] font-bold text-slate-500">
                <Link href="/privacy" className="hover:text-blue-600 underline">Privacy Policy</Link>
                <Link href="/terms" className="hover:text-blue-600 underline">Terms</Link>
                <Link href="/refund-policy" className="hover:text-blue-600 underline">Refund Policy</Link>
                <Link href="/delete-account" className="text-rose-600 hover:text-rose-700 underline">Delete Account</Link>
              </div>
            </div>
          </div>
        </div>

        {/* ─── 2B. KURNOOL ONE PARTNER PROGRAM STATUS ─── */}
        <div className="bg-gradient-to-br from-amber-50 to-orange-50 rounded-3xl border border-amber-200 p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-sm">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-black text-base text-amber-950">Kurnool One Partner Program</h3>
                <p className="text-xs text-amber-800">
                  Earn ₹50–₹250 per new paid listing + ₹25–₹150 on renewals via monthly UPI payout.
                </p>
              </div>
            </div>
            {partnerInfo?.partnerCode && (
              <span className="px-3.5 py-1.5 rounded-xl bg-white border border-amber-300 font-mono font-black text-sm text-amber-900 shadow-xs">
                Code: {partnerInfo.partnerCode}
              </span>
            )}
          </div>

          {partnerInfo ? (
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-3 pt-1">
                <div className="bg-white rounded-2xl p-3.5 border border-amber-100 text-center">
                  <div className="text-xl font-black text-slate-900">{partnerInfo.onboardedCount || 0}</div>
                  <div className="text-[11px] font-bold text-slate-500">Onboarded</div>
                </div>
                <div className="bg-white rounded-2xl p-3.5 border border-amber-100 text-center">
                  <div className="text-xl font-black text-emerald-700">₹{partnerInfo.earnedCommission || 0}</div>
                  <div className="text-[11px] font-bold text-slate-500">Earned</div>
                </div>
                <div className="bg-white rounded-2xl p-3.5 border border-amber-100 text-center">
                  <div className="text-xl font-black text-amber-600">₹{partnerInfo.pendingCommission || 0}</div>
                  <div className="text-[11px] font-bold text-slate-500">Pending</div>
                </div>
              </div>

              {/* Update UPI ID Form */}
              <form onSubmit={handleUpdateUpi} className="bg-white rounded-2xl p-4 border border-amber-200/80 flex flex-col sm:flex-row gap-2.5">
                <input
                  type="text"
                  value={upiInput}
                  onChange={(e) => setUpiInput(e.target.value)}
                  placeholder="Your UPI ID (e.g. 9876543210@ybl)"
                  className="flex-1 px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold outline-none focus:border-amber-500"
                />
                <button
                  type="submit"
                  disabled={savingPartner}
                  className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-black transition cursor-pointer disabled:opacity-50 whitespace-nowrap"
                >
                  {savingPartner ? 'Saving...' : 'Update UPI ID'}
                </button>
              </form>

              {partnerMsg && <p className="text-xs font-bold text-emerald-700">{partnerMsg}</p>}

              {/* Commission Ledger History */}
              {partnerLedger.length > 0 && (
                <div className="bg-white rounded-2xl p-4 border border-amber-100 space-y-2">
                  <h4 className="text-xs font-black text-slate-800 uppercase tracking-wider">Recent Commission History</h4>
                  <div className="divide-y divide-slate-100">
                    {partnerLedger.slice(0, 8).map((entry: any) => (
                      <div key={entry.id} className="py-2 flex items-center justify-between text-xs">
                        <div>
                          <span className="font-bold text-slate-900">{entry.entityName || 'Paid Listing'}</span>
                          <span className="ml-2 text-[10px] text-slate-500 uppercase">{entry.commissionType || 'initial'}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-black text-emerald-700">+₹{entry.commissionAmount || 0}</span>
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${entry.status === 'paid' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
                            {entry.status === 'paid' ? 'Paid' : 'Pending'}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <form onSubmit={handleActivatePartner} className="bg-white rounded-2xl p-4 border border-amber-200 space-y-3">
              <p className="text-xs font-bold text-amber-950">
                Activate your Kurnool One Partner Code right here and start earning commissions!
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type="text"
                  required
                  value={upiInput}
                  onChange={(e) => setUpiInput(e.target.value)}
                  placeholder="Your UPI ID (e.g. name@okaxis) *"
                  className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold outline-none focus:border-amber-500"
                />
                <input
                  type="tel"
                  maxLength={10}
                  value={partnerPhoneInput}
                  onChange={(e) => setPartnerPhoneInput(e.target.value)}
                  placeholder="Mobile Number (10 digits)"
                  className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold outline-none focus:border-amber-500"
                />
              </div>
              {partnerMsg && <p className="text-xs font-bold text-rose-600">{partnerMsg}</p>}
              <button
                type="submit"
                disabled={savingPartner}
                className="px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-black shadow-sm transition cursor-pointer disabled:opacity-50"
              >
                {savingPartner ? 'Activating...' : 'Activate My Partner Code →'}
              </button>
            </form>
          )}
          <div className="pt-1">
            <Link
              href="/partner-terms"
              className="text-xs font-bold text-blue-700 hover:text-blue-900 underline"
            >
              Read Kurnool One Partner Program Terms &amp; Conditions ↗
            </Link>
          </div>
        </div>

        {/* ─── 3. LEGAL & ACCOUNT REMOVAL COMPLIANCE ─── */}
        <div className="pt-6 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div className="flex items-center gap-4">
            <Link href="/privacy" className="hover:underline">Privacy Policy</Link>
            <span>•</span>
            <Link href="/terms" className="hover:underline">Terms of Service</Link>
            <span>•</span>
            <Link href="/delete-account" className="text-red-600 hover:underline inline-flex items-center gap-1 font-semibold">
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete My Account</span>
            </Link>
          </div>
          <p>© 2026 Kurnool One. All rights reserved.</p>
        </div>
      </div>
    </div>
  );
}

