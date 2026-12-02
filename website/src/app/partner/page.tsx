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

export default function PartnerProgramPage() {
  const { user, loading } = useAuth();
  const [partnerInfo, setPartnerInfo] = useState<any | null>(null);
  const [partnerLedger, setPartnerLedger] = useState<any[]>([]);
  const [upiInput, setUpiInput] = useState('');
  const [partnerPhoneInput, setPartnerPhoneInput] = useState('');
  const [savingPartner, setSavingPartner] = useState(false);
  const [partnerMsg, setPartnerMsg] = useState('');
  const [copied, setCopied] = useState(false);
  const [fetching, setFetching] = useState(true);

  useEffect(() => {
    if (!user?.uid) {
      setFetching(false);
      return;
    }
    setFetching(true);
    Promise.all([
      getDoc(doc(db, 'partners', user.uid)),
      getDocs(query(collection(db, 'partner_ledger'), where('partnerUid', '==', user.uid), limit(25))),
    ])
      .then(([partnerSnap, ledgerSnap]) => {
        if (partnerSnap.exists()) {
          const data = partnerSnap.data();
          setPartnerInfo(data);
          setUpiInput(data.upiId || '');
        }
        const rows = ledgerSnap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .sort((a: any, b: any) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
        setPartnerLedger(rows);
      })
      .catch(() => {})
      .finally(() => setFetching(false));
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
      setPartnerMsg(`Partner Code ${newCode} activated successfully!`);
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

  const handleCopyCode = () => {
    if (!partnerInfo?.partnerCode) return;
    navigator.clipboard?.writeText(partnerInfo.partnerCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleShareCode = () => {
    if (!partnerInfo?.partnerCode) return;
    const msg = `List your Kurnool shop or professional service on Kurnool One and get verified! Use my Partner Code: ${partnerInfo.partnerCode}\nhttps://kurnoolone.com/register-business`;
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
          <span>Back to My Profile</span>
        </Link>

        {/* Hero Banner */}
        <div className="bg-gradient-to-br from-amber-500 via-orange-500 to-amber-600 text-white rounded-3xl p-6 sm:p-8 shadow-lg space-y-3">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 text-xs font-black uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Kurnool One Partner Program</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
            Earn ₹50 – ₹250 Per Paid Listing + Renewal Rewards
          </h1>
          <p className="text-xs sm:text-sm text-amber-50 max-w-2xl leading-relaxed">
            Help local Kurnool shops and skilled professionals get verified on Kurnool One. Share your unique referral code (<code>KNL-XXXX</code>) and earn direct monthly UPI payouts — zero joining fee.
          </p>
        </div>

        {/* Commission Tier Overview */}
        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4">
          <h2 className="text-base font-black text-slate-900">Commission Rates (Per Verified Paid Plan)</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="p-4 rounded-2xl bg-blue-50/60 border border-blue-200 flex items-center justify-between">
              <div>
                <p className="font-black text-slate-900">Business Standard (₹399 / 6mo)</p>
                <p className="text-slate-600 mt-0.5">Renewal: ₹50</p>
              </div>
              <span className="text-lg font-black text-blue-700">₹100</span>
            </div>
            <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-300 flex items-center justify-between">
              <div>
                <p className="font-black text-slate-900">Business Featured (₹999 / 1yr)</p>
                <p className="text-slate-600 mt-0.5">Renewal: ₹150</p>
              </div>
              <span className="text-lg font-black text-amber-700">₹250</span>
            </div>
            <div className="p-4 rounded-2xl bg-teal-50/60 border border-teal-200 flex items-center justify-between">
              <div>
                <p className="font-black text-slate-900">Pro Standard (₹199 / 6mo)</p>
                <p className="text-slate-600 mt-0.5">Renewal: ₹25</p>
              </div>
              <span className="text-lg font-black text-teal-700">₹50</span>
            </div>
            <div className="p-4 rounded-2xl bg-indigo-50/60 border border-indigo-200 flex items-center justify-between">
              <div>
                <p className="font-black text-slate-900">Elite Pro (₹499 / 1yr)</p>
                <p className="text-slate-600 mt-0.5">Renewal: ₹75</p>
              </div>
              <span className="text-lg font-black text-indigo-700">₹150</span>
            </div>
          </div>
        </div>

        {/* Auth Gate or Live Partner Dashboard */}
        {!user ? (
          <div className="bg-white rounded-3xl border border-slate-200 p-8 text-center space-y-4 shadow-sm">
            <h2 className="text-xl font-black text-slate-900">Sign In to Activate Your Partner Code</h2>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Sign in with your Kurnool One account to generate your personal <code>KNL-XXXX</code> referral code, add your UPI ID, and track commissions.
            </p>
            <Link
              href="/login?returnUrl=/partner"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-sm shadow-sm transition"
            >
              <span>Sign In to Join</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        ) : partnerInfo ? (
          <div className="space-y-6">
            {/* Active Code & Stats */}
            <div className="bg-white rounded-3xl border border-amber-200 p-6 shadow-sm space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-amber-600">Your Active Partner Code</span>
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
                    <span>Share Invite</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-center">
                  <Users className="w-5 h-5 text-blue-600 mx-auto mb-1" />
                  <div className="text-2xl font-black text-slate-900">{partnerInfo.onboardedCount || 0}</div>
                  <div className="text-[11px] font-bold text-slate-500">Onboarded</div>
                </div>
                <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200 text-center">
                  <IndianRupee className="w-5 h-5 text-emerald-600 mx-auto mb-1" />
                  <div className="text-2xl font-black text-emerald-700">₹{partnerInfo.earnedCommission || 0}</div>
                  <div className="text-[11px] font-bold text-slate-600">Total Paid</div>
                </div>
                <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200 text-center">
                  <Clock className="w-5 h-5 text-amber-600 mx-auto mb-1" />
                  <div className="text-2xl font-black text-amber-700">₹{partnerInfo.pendingCommission || 0}</div>
                  <div className="text-[11px] font-bold text-slate-600">Pending Payout</div>
                </div>
              </div>

              {/* UPI Payout Settings */}
              <form onSubmit={handleUpdateUpi} className="pt-2 space-y-2">
                <label className="block text-xs font-bold text-slate-700 flex items-center gap-1.5">
                  <Wallet className="w-4 h-4 text-amber-600" />
                  <span>Registered UPI ID for Commission Payouts</span>
                </label>
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <input
                    type="text"
                    value={upiInput}
                    onChange={(e) => setUpiInput(e.target.value)}
                    placeholder="Your UPI ID (e.g. 9876543210@ybl)"
                    className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold outline-none focus:border-amber-500"
                  />
                  <button
                    type="submit"
                    disabled={savingPartner}
                    className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-amber-600 text-white text-xs font-black transition cursor-pointer disabled:opacity-50 whitespace-nowrap"
                  >
                    {savingPartner ? 'Saving...' : 'Update UPI ID'}
                  </button>
                </div>
                {partnerMsg && <p className="text-xs font-bold text-emerald-700">{partnerMsg}</p>}
              </form>
            </div>

            {/* Commission Ledger */}
            <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4">
              <h3 className="text-base font-black text-slate-900">Recent Commission History</h3>
              {partnerLedger.length === 0 ? (
                <p className="text-xs text-slate-500 py-4 text-center">
                  No commissions recorded yet. Share your code <strong>{partnerInfo.partnerCode}</strong> with local shops and professionals!
                </p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {partnerLedger.map((entry: any) => (
                    <div key={entry.id} className="py-3 flex items-center justify-between text-xs">
                      <div>
                        <span className="font-bold text-slate-900">{entry.entityName || 'Paid Listing'}</span>
                        <span className="ml-2 px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-bold uppercase">
                          {entry.commissionType || 'initial'}
                        </span>
                      </div>
                      <div className="flex items-center gap-2.5">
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
            <h2 className="text-lg font-black text-slate-900">Activate Your Partner Code</h2>
            <p className="text-xs text-slate-600">
              Enter your UPI ID and mobile number to generate your instant <code>KNL-XXXX</code> referral code.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                required
                value={upiInput}
                onChange={(e) => setUpiInput(e.target.value)}
                placeholder="Your UPI ID (e.g. name@okaxis) *"
                className="px-4 py-3 rounded-xl border border-slate-200 text-sm font-semibold outline-none focus:border-amber-500"
              />
              <input
                type="tel"
                maxLength={10}
                value={partnerPhoneInput}
                onChange={(e) => setPartnerPhoneInput(e.target.value)}
                placeholder="Mobile Number (10 digits)"
                className="px-4 py-3 rounded-xl border border-slate-200 text-sm font-semibold outline-none focus:border-amber-500"
              />
            </div>
            {partnerMsg && <p className="text-xs font-bold text-rose-600">{partnerMsg}</p>}
            <button
              type="submit"
              disabled={savingPartner}
              className="px-6 py-3 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-sm font-black shadow-sm transition cursor-pointer disabled:opacity-50"
            >
              {savingPartner ? 'Activating...' : 'Activate My Partner Code →'}
            </button>
          </form>
        )}

        <div className="flex items-center justify-between text-xs text-slate-500 px-1">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>Single-level direct referral payouts • Minimum threshold ₹200</span>
          </span>
          <Link href="/partner-terms" className="text-blue-600 font-bold hover:underline">
            Partner Program Terms ↗
          </Link>
        </div>
      </div>
    </div>
  );
}
