'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Sparkles,
  Copy,
  Check,
  Wallet,
  Users,
  IndianRupee,
  Clock,
  Share2,
  ShieldCheck,
  ArrowRight,
  Phone,
  Store,
  Wrench,
  AlertTriangle,
  Trash2,
} from 'lucide-react';
import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  collection,
  query,
  where,
  getDocs,
  limit,
  serverTimestamp,
} from 'firebase/firestore';
import { db } from '@/config/firebase';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';

export default function PartnerProgramPage() {
  const { user, loading } = useAuth();
  const { t } = useLanguage();
  const [partnerInfo, setPartnerInfo] = useState<any | null>(null);
  const [partnerLedger, setPartnerLedger] = useState<any[]>([]);

  // Form fields (synced with Mobile App)
  const [fullNameInput, setFullNameInput] = useState('');
  const [phoneInput, setPhoneInput] = useState('');
  const [areaInput, setAreaInput] = useState('');
  const [upiInput, setUpiInput] = useState('');
  const [agreedTerms, setAgreedTerms] = useState(false);

  const [savingPartner, setSavingPartner] = useState(false);
  const [partnerMsg, setPartnerMsg] = useState('');
  const [partnerErr, setPartnerErr] = useState('');
  const [copied, setCopied] = useState(false);
  const [fetching, setFetching] = useState(true);

  useEffect(() => {
    if (!user?.uid) {
      setFetching(false);
      return;
    }
    setFetching(true);
    setFullNameInput(user.displayName || '');
    setPhoneInput(String(user.phoneNumber || '').replace(/\D/g, '').slice(-10));

    Promise.all([
      getDoc(doc(db, 'partners', user.uid)),
      getDocs(query(collection(db, 'partner_ledger'), where('partnerUid', '==', user.uid), limit(25))),
    ])
      .then(([partnerSnap, ledgerSnap]) => {
        if (partnerSnap.exists()) {
          const data = partnerSnap.data();
          setPartnerInfo(data);
          setFullNameInput(data.fullName || user.displayName || '');
          setPhoneInput(String(data.phone || user.phoneNumber || '').replace(/\D/g, '').slice(-10));
          setAreaInput(data.area || '');
          setUpiInput(data.upiId || '');
        }
        const rows = ledgerSnap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .sort((a: any, b: any) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
        setPartnerLedger(rows);
      })
      .catch(() => {})
      .finally(() => setFetching(false));
  }, [user?.uid, user?.displayName, user?.phoneNumber]);

  const generateUniqueCode = async (): Promise<string> => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    for (let attempt = 0; attempt < 5; attempt++) {
      let suffix = '';
      for (let i = 0; i < 4; i++) suffix += chars[Math.floor(Math.random() * chars.length)];
      const candidate = `KNL-${suffix}`;
      try {
        const res = await fetch(`/api/partners/validate-code?code=${encodeURIComponent(candidate)}`);
        const data = await res.json();
        if (!data?.exists) return candidate;
      } catch {
        return candidate;
      }
    }
    return `KNL-${Math.floor(1000 + Math.random() * 9000)}`;
  };

  const UPI_REGEX = /^[a-zA-Z0-9._-]{2,256}@[a-zA-Z]{2,64}$/;

  const handleActivatePartner = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.uid || savingPartner) return;
    setPartnerErr('');
    setPartnerMsg('');

    const cleanName = fullNameInput.trim();
    const cleanPhone = phoneInput.replace(/\D/g, '').slice(-10);
    const cleanArea = areaInput.trim() || 'Kurnool City';
    const cleanUpi = upiInput.trim();

    if (!cleanName || cleanPhone.length !== 10 || !cleanUpi) {
      setPartnerErr('Please enter your Full Name, a valid 10-digit Mobile Number, and your UPI ID.');
      return;
    }
    if (!UPI_REGEX.test(cleanUpi)) {
      setPartnerErr('Please enter a valid UPI ID (e.g. name@okaxis or 9876543210@ybl).');
      return;
    }
    if (!agreedTerms) {
      setPartnerErr('Please confirm that you agree to the Kurnool One Partner Program Terms before activating.');
      return;
    }

    setSavingPartner(true);
    try {
      const newCode = await generateUniqueCode();
      const payload = {
        uid: user.uid,
        fullName: cleanName,
        email: user.email || '',
        phone: cleanPhone,
        whatsapp: cleanPhone,
        area: cleanArea,
        upiId: cleanUpi,
        partnerCode: newCode,
        onboardedCount: 0,
        earnedCommission: 0,
        pendingCommission: 0,
        status: 'active',
        agreedToTerms: true,
        agreedAt: new Date().toISOString(),
        createdAt: serverTimestamp(),
        updatedAt: new Date().toISOString(),
      };
      await setDoc(doc(db, 'partners', user.uid), payload);
      setPartnerInfo(payload);
      setPartnerMsg(`Partner Code ${newCode} activated successfully!`);
    } catch {
      setPartnerErr('Could not activate Partner account. Please try again.');
    } finally {
      setSavingPartner(false);
    }
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.uid || savingPartner) return;
    setPartnerErr('');
    setPartnerMsg('');

    const cleanName = fullNameInput.trim();
    const cleanPhone = phoneInput.replace(/\D/g, '').slice(-10);
    const cleanArea = areaInput.trim() || 'Kurnool City';
    const cleanUpi = upiInput.trim();

    if (!cleanName || cleanPhone.length !== 10) {
      setPartnerErr('Full Name and a valid 10-digit Mobile Number are required.');
      return;
    }
    if (cleanUpi && !UPI_REGEX.test(cleanUpi)) {
      setPartnerErr('Please enter a valid UPI ID (e.g. name@okaxis).');
      return;
    }

    setSavingPartner(true);
    try {
      await updateDoc(doc(db, 'partners', user.uid), {
        fullName: cleanName,
        phone: cleanPhone,
        whatsapp: cleanPhone,
        area: cleanArea,
        upiId: cleanUpi,
        updatedAt: new Date().toISOString(),
      });
      setPartnerInfo((prev: any) =>
        prev ? { ...prev, fullName: cleanName, phone: cleanPhone, area: cleanArea, upiId: cleanUpi } : prev
      );
      setPartnerMsg('Partner profile & UPI details updated successfully!');
    } catch {
      setPartnerErr('Failed to update Partner details.');
    } finally {
      setSavingPartner(false);
    }
  };

  const handleDeleteUpi = async () => {
    if (!user?.uid || !partnerInfo?.upiId) return;
    if (!confirm('Remove your payout UPI ID? Payouts cannot be processed until a valid UPI ID is saved.')) return;
    setSavingPartner(true);
    setPartnerErr('');
    setPartnerMsg('');
    try {
      await updateDoc(doc(db, 'partners', user.uid), { upiId: '', updatedAt: new Date().toISOString() });
      setUpiInput('');
      setPartnerInfo((prev: any) => (prev ? { ...prev, upiId: '' } : prev));
      setPartnerMsg('UPI ID removed.');
    } catch {
      setPartnerErr('Could not remove UPI ID.');
    } finally {
      setSavingPartner(false);
    }
  };

  const handleCopyCode = () => {
    if (!partnerInfo?.partnerCode) return;
    navigator.clipboard?.writeText(partnerInfo.partnerCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleShareCode = () => {
    if (!partnerInfo?.partnerCode) return;
    const msg = `Grow your business in Kurnool with Kurnool One!\nRegister with my Partner Code: ${partnerInfo.partnerCode} for instant verification.\nWebsite: https://kurnoolone.com/register-business\nApp: https://play.google.com/store/apps/details?id=com.kurnoolone`;
    if (typeof navigator !== 'undefined' && navigator.share) {
      navigator.share({ title: 'Kurnool One Partner Referral', text: msg }).catch(() => {});
    } else {
      navigator.clipboard?.writeText(msg);
      setPartnerMsg('Referral invite copied to clipboard!');
    }
  };

  if (loading || fetching) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center py-20">
        <div className="w-8 h-8 border-4 border-amber-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 py-8 sm:py-12">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-6">
        <Link
          href="/profile"
          className="inline-flex items-center gap-2 text-xs font-bold text-slate-600 hover:text-slate-900 transition"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t('Back to My Profile', 'నా ప్రొఫైల్‌కు తిరిగి వెళ్ళండి')}</span>
        </Link>

        {/* Hero Banner */}
        <div className="bg-gradient-to-br from-amber-500 via-orange-500 to-amber-600 text-white rounded-3xl p-6 sm:p-8 shadow-lg space-y-3">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 text-xs font-black uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5" />
            <span>{t('Official Partner Program', 'అధికారిక పార్ట్‌నర్ ప్రోగ్రామ్')}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
            {t('Earn ₹50 – ₹250 Per New Paid Listing', 'ప్రతి కొత్త పెయిడ్ లిస్టింగ్‌పై ₹50 – ₹250 కమీషన్ పొందండి')}
          </h1>
          <p className="text-xs sm:text-sm text-amber-50 max-w-2xl leading-relaxed">
            {t(
              'Help local Kurnool shops and skilled professionals get verified on Kurnool One. Share your unique referral code (KNL-XXXX) and earn direct monthly UPI payouts — zero joining fee.',
              'కర్నూలులోని షాపులు మరియు నిపుణులను కర్నూలు వన్‌లో చేర్పించి మీ KNL-XXXX కోడ్ ద్వారా నెలవారీ UPI కమీషన్ పొందండి.'
            )}
          </p>
        </div>

        {/* Auth Gate or Live Partner Dashboard */}
        {!user ? (
          <div className="bg-white rounded-3xl border border-slate-200 p-8 text-center space-y-4 shadow-sm">
            <h2 className="text-xl font-black text-slate-900">
              {t('Sign In to Activate Your Partner Code', 'పార్ట్‌నర్ కోడ్ పొందడానికి లాగిన్ అవ్వండి')}
            </h2>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Sign in with your Kurnool One account to generate your personal <code>KNL-XXXX</code> referral code, add your UPI ID, and track commissions.
            </p>
            <Link
              href="/login?returnUrl=/partner"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-sm shadow-sm transition"
            >
              <span>{t('Sign In to Join', 'లాగిన్ చేయండి')}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        ) : partnerInfo ? (
          <div className="space-y-6">
            {/* Active Code & Stats */}
            <div className="bg-white rounded-3xl border border-amber-200 p-6 shadow-sm space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-amber-600">
                    {t('Your Active Partner Code', 'మీ పార్ట్‌నర్ కోడ్')}
                  </span>
                  <div className="text-3xl font-mono font-black text-slate-900 mt-0.5">{partnerInfo.partnerCode}</div>
                </div>
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleCopyCode}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition cursor-pointer"
                  >
                    {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                    <span>{copied ? 'Copied' : 'Copy Code'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleShareCode}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold transition cursor-pointer"
                  >
                    <Share2 className="w-4 h-4" />
                    <span>{t('Share Invite', 'షేర్ చేయండి')}</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-3 sm:p-4 rounded-2xl bg-slate-50 border border-slate-200 text-center">
                  <Users className="w-5 h-5 text-blue-600 mx-auto mb-1" />
                  <div className="text-xl sm:text-2xl font-black text-slate-900">{partnerInfo.onboardedCount || 0}</div>
                  <div className="text-[11px] font-bold text-slate-500">{t('Onboarded', 'నమోదైనవి')}</div>
                </div>
                <div className="p-3 sm:p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200 text-center">
                  <IndianRupee className="w-5 h-5 text-emerald-600 mx-auto mb-1" />
                  <div className="text-xl sm:text-2xl font-black text-emerald-700">₹{partnerInfo.earnedCommission || 0}</div>
                  <div className="text-[11px] font-bold text-slate-600">{t('Total Paid', 'చెల్లించినవి')}</div>
                </div>
                <div className="p-3 sm:p-4 rounded-2xl bg-amber-50/70 border border-amber-200 text-center">
                  <Clock className="w-5 h-5 text-amber-600 mx-auto mb-1" />
                  <div className="text-xl sm:text-2xl font-black text-amber-700">₹{partnerInfo.pendingCommission || 0}</div>
                  <div className="text-[11px] font-bold text-slate-600">{t('Pending Payout', 'రావలసినవి')}</div>
                </div>
              </div>

              {/* Edit Profile & UPI Settings */}
              <form onSubmit={handleUpdateProfile} className="pt-3 border-t border-slate-100 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                    <Wallet className="w-4 h-4 text-amber-600" />
                    <span>{t('Partner Profile & Payout UPI Settings', 'పార్ట్‌నర్ ప్రొఫైల్ & UPI వివరాలు')}</span>
                  </span>
                  {partnerInfo.upiId && (
                    <button
                      type="button"
                      onClick={handleDeleteUpi}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-600 hover:underline cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Remove UPI</span>
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    required
                    value={fullNameInput}
                    onChange={(e) => setFullNameInput(e.target.value)}
                    placeholder="Full Name *"
                    className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold outline-none focus:border-amber-500"
                  />
                  <input
                    type="tel"
                    required
                    maxLength={10}
                    value={phoneInput}
                    onChange={(e) => setPhoneInput(e.target.value)}
                    placeholder="10-Digit Mobile Number *"
                    className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold outline-none focus:border-amber-500"
                  />
                  <input
                    type="text"
                    value={areaInput}
                    onChange={(e) => setAreaInput(e.target.value)}
                    placeholder="Area / Locality in Kurnool"
                    className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold outline-none focus:border-amber-500"
                  />
                  <input
                    type="text"
                    value={upiInput}
                    onChange={(e) => setUpiInput(e.target.value)}
                    placeholder="UPI ID (e.g. 9876543210@ybl)"
                    className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold outline-none focus:border-amber-500"
                  />
                </div>
                {partnerErr && <p className="text-xs font-bold text-rose-600">{partnerErr}</p>}
                {partnerMsg && <p className="text-xs font-bold text-emerald-700">{partnerMsg}</p>}
                <button
                  type="submit"
                  disabled={savingPartner}
                  className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-amber-600 text-white text-xs font-black transition cursor-pointer disabled:opacity-50"
                >
                  {savingPartner ? 'Saving...' : 'Save Partner Profile & UPI'}
                </button>
              </form>
            </div>

            {/* Commission Ledger */}
            <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4">
              <h3 className="text-base font-black text-slate-900">
                {t('Recent Commission History', 'ఇటీవలి కమీషన్ చరిత్ర')}
              </h3>
              {partnerLedger.length === 0 ? (
                <p className="text-xs text-slate-500 py-4 text-center">
                  No commissions recorded yet. Share your code <strong>{partnerInfo.partnerCode}</strong> with local shops and professionals!
                </p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {partnerLedger.map((entry: any) => (
                    <div key={entry.id} className="py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="min-w-0">
                        <span className="font-bold text-slate-900">{entry.entityName || 'Paid Listing'}</span>
                        <span className="ml-2 px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-bold uppercase">
                          {entry.commissionType || 'initial'}
                        </span>
                      </div>
                      <div className="flex items-center gap-2.5 shrink-0">
                        <span className="font-black text-emerald-700">+₹{entry.commissionAmount || 0}</span>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            entry.status === 'paid' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                          }`}
                        >
                          {entry.status === 'paid' ? 'Paid' : 'Pending'}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : (
          <form onSubmit={handleActivatePartner} className="bg-white rounded-3xl border border-amber-200 p-6 sm:p-8 shadow-sm space-y-4">
            <h2 className="text-lg font-black text-slate-900">
              {t('Register as Kurnool One Partner', 'పార్ట్‌నర్‌గా నమోదు చేసుకోండి')}
            </h2>
            <p className="text-xs text-slate-600">
              Fill in your details below to generate your unique <code>KNL-XXXX</code> referral code.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                required
                value={fullNameInput}
                onChange={(e) => setFullNameInput(e.target.value)}
                placeholder="Full Name *"
                className="px-4 py-3 rounded-xl border border-slate-200 text-sm font-semibold outline-none focus:border-amber-500"
              />
              <input
                type="tel"
                required
                maxLength={10}
                value={phoneInput}
                onChange={(e) => setPhoneInput(e.target.value)}
                placeholder="10-Digit Mobile / WhatsApp Number *"
                className="px-4 py-3 rounded-xl border border-slate-200 text-sm font-semibold outline-none focus:border-amber-500"
              />
              <input
                type="text"
                required
                value={areaInput}
                onChange={(e) => setAreaInput(e.target.value)}
                placeholder="Your Area / Locality in Kurnool (e.g. B Camp) *"
                className="px-4 py-3 rounded-xl border border-slate-200 text-sm font-semibold outline-none focus:border-amber-500"
              />
              <input
                type="text"
                required
                value={upiInput}
                onChange={(e) => setUpiInput(e.target.value)}
                placeholder="UPI ID for Direct Payouts (e.g. name@okaxis) *"
                className="px-4 py-3 rounded-xl border border-slate-200 text-sm font-semibold outline-none focus:border-amber-500"
              />
            </div>

            <label className="flex items-start gap-3 p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-950 cursor-pointer">
              <input
                type="checkbox"
                checked={agreedTerms}
                onChange={(e) => setAgreedTerms(e.target.checked)}
                className="mt-0.5 w-4 h-4 accent-amber-600 shrink-0"
              />
              <span className="leading-relaxed">
                I agree to the{' '}
                <Link href="/partner-terms" className="text-blue-700 font-bold underline">
                  Kurnool One Partner Program Terms
                </Link>
                , Tiered Commission Model (₹50–₹250 one-time onboarding incentive per new paid listing), Zero-Cash Policy, and Monthly UPI Settlement Policy.
              </span>
            </label>

            {partnerErr && <p className="text-xs font-bold text-rose-600">{partnerErr}</p>}
            <button
              type="submit"
              disabled={savingPartner}
              className="px-6 py-3 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-sm font-black shadow-sm transition cursor-pointer disabled:opacity-50"
            >
              {savingPartner ? 'Activating...' : 'Activate My Partner Code →'}
            </button>
          </form>
        )}

        {/* Commission Tier Overview (Synced with App — includes Free ₹0 row) */}
        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4">
          <h2 className="text-base font-black text-slate-900">
            {t('Commission Payout Rates', 'కమీషన్ ధరల పట్టిక')}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between sm:col-span-2">
              <div>
                <p className="font-black text-slate-800">Basic Merchant / Pro Listing (Free Plan)</p>
                <p className="text-slate-500 mt-0.5">No commission on free tier until upgraded</p>
              </div>
              <span className="text-base font-black text-slate-500">₹0</span>
            </div>
            <div className="p-4 rounded-2xl bg-blue-50/60 border border-blue-200 flex items-center justify-between">
              <div>
                <p className="font-black text-slate-900">Business Standard (₹399 / 6mo)</p>
                <p className="text-slate-600 mt-0.5">One-time onboarding incentive</p>
              </div>
              <span className="text-lg font-black text-blue-700">₹100</span>
            </div>
            <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-300 flex items-center justify-between">
              <div>
                <p className="font-black text-slate-900">Business Featured (₹999 / 1yr)</p>
                <p className="text-slate-600 mt-0.5">One-time onboarding incentive</p>
              </div>
              <span className="text-lg font-black text-amber-700">₹250</span>
            </div>
            <div className="p-4 rounded-2xl bg-teal-50/60 border border-teal-200 flex items-center justify-between">
              <div>
                <p className="font-black text-slate-900">Pro Standard (₹199 / 6mo)</p>
                <p className="text-slate-600 mt-0.5">One-time onboarding incentive</p>
              </div>
              <span className="text-lg font-black text-teal-700">₹50</span>
            </div>
            <div className="p-4 rounded-2xl bg-indigo-50/60 border border-indigo-200 flex items-center justify-between">
              <div>
                <p className="font-black text-slate-900">Elite Pro (₹499 / 1yr)</p>
                <p className="text-slate-600 mt-0.5">One-time onboarding incentive</p>
              </div>
              <span className="text-lg font-black text-indigo-700">₹150</span>
            </div>
          </div>
        </div>

        {/* 4 Ways to Onboard & Earn + Zero-Cash Policy (Synced with App) */}
        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4">
          <h2 className="text-base font-black text-slate-900">
            {t('4 Ways to Onboard & Earn', 'వ్యాపారాలను చేర్పించే 4 మార్గాలు')}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="p-4 rounded-2xl bg-blue-50/60 border border-blue-100 flex items-start gap-3">
              <Phone className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-black text-blue-900">1. Phone Outreach</p>
                <p className="text-slate-600 mt-0.5">Call local shops &amp; restaurants and explain Kurnool One&apos;s city-wide reach with 0% lead commission.</p>
              </div>
            </div>
            <div className="p-4 rounded-2xl bg-emerald-50/60 border border-emerald-100 flex items-start gap-3">
              <Store className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-black text-emerald-900">2. Direct Store Visits</p>
                <p className="text-slate-600 mt-0.5">Visit shops, function halls &amp; showrooms in your locality and help owners register &amp; upload photos.</p>
              </div>
            </div>
            <div className="p-4 rounded-2xl bg-purple-50/60 border border-purple-100 flex items-start gap-3">
              <Wrench className="w-5 h-5 text-purple-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-black text-purple-900">3. Skilled Pro Outreach</p>
                <p className="text-slate-600 mt-0.5">Onboard AC technicians, electricians, plumbers, photographers &amp; tutors to get direct client calls.</p>
              </div>
            </div>
            <div className="p-4 rounded-2xl bg-amber-50/60 border border-amber-100 flex items-start gap-3">
              <Share2 className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-black text-amber-900">4. 1-Tap Referral Links</p>
                <p className="text-slate-600 mt-0.5">Share your code on WhatsApp status &amp; merchant groups — commissions credit automatically on activation.</p>
              </div>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 flex items-start gap-2.5 text-xs text-rose-900">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <p className="font-semibold">
              <strong>Zero-Cash Policy:</strong> Never collect cash from merchants or professionals. All subscriptions must be paid directly inside Kurnool One via Cashfree online checkout.
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500 px-1">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>Single-level direct referral payouts • Minimum threshold ₹200</span>
          </span>
          <Link href="/partner-terms" className="text-blue-600 font-bold hover:underline">
            Partner Program Terms &amp; Conditions ↗
          </Link>
        </div>
      </div>
    </div>
  );
}
