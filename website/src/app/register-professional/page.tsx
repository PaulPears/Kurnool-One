'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  UserCheck,
  UploadCloud,
  CheckCircle2,
  MapPin,
  Phone,
  Sparkles,
  ShieldCheck,
  ArrowRight,
  AlertCircle,
  Loader2,
  Briefcase,
  Star,
  Search,
  Check,
  Crown,
  CreditCard,
} from 'lucide-react';
import {
  PROFESSIONAL_CATEGORIES,
  PROFESSIONAL_PRICING_PLANS,
  registerProfessional,
  updateProfessionalProfile,
  uploadProfessionalAvatar,
  checkPhoneRoleExclusivity,
  registerPhoneRole,
} from '@/services/directoryService';
import { useAuth } from '@/context/AuthContext';
import { launchCashfreeCheckout } from '@/utils/webCashfree';
import WorkingHoursSelector, {
  DEFAULT_OPERATING_HOURS,
  OperatingHoursSchedule,
  generateWorkingHoursSummary,
} from '@/components/WorkingHoursSelector';

const InstagramIcon = ({ className }: { className?: string }) => (
  <svg className={className || "w-4 h-4"} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect width="20" height="20" x="2" y="2" rx="5" ry="5"/>
    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/>
    <line x1="17.5" x2="17.51" y1="6.5" y2="6.5"/>
  </svg>
);

const YoutubeIcon = ({ className }: { className?: string }) => (
  <svg className={className || "w-4 h-4"} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17"/>
    <polygon points="10 15 15 12 10 9 10 15"/>
  </svg>
);

export default function RegisterProfessionalPage() {
  const { user, loading: authLoading, loginWithGoogle } = useAuth();

  // Plan Selection & Partner Referral
  const [selectedPlanId, setSelectedPlanId] = useState<string>('pro_standard');
  const [partnerCode, setPartnerCode] = useState('');
  const [partnerValidation, setPartnerValidation] = useState<{ status: 'idle' | 'checking' | 'valid' | 'invalid'; name?: string }>({ status: 'idle' });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const sp = new URLSearchParams(window.location.search);
    const planParam = sp.get('plan');
    if (planParam && PROFESSIONAL_PRICING_PLANS.some((p) => p.id === planParam)) {
      setSelectedPlanId(planParam);
    }
    const refParam = (sp.get('ref') || sp.get('partner') || '').trim().toUpperCase();
    if (refParam) {
      setPartnerCode(refParam);
    }
  }, []);

  const validatePartnerCodeInput = async (raw: string) => {
    const clean = raw.trim().toUpperCase();
    if (!clean) {
      setPartnerValidation({ status: 'idle' });
      return;
    }
    setPartnerValidation({ status: 'checking' });
    try {
      const res = await fetch(`/api/partners/validate-code?code=${encodeURIComponent(clean)}`);
      const data = await res.json();
      if (data?.valid) {
        setPartnerValidation({ status: 'valid', name: data.partnerName });
      } else {
        setPartnerValidation({ status: 'invalid' });
      }
    } catch {
      setPartnerValidation({ status: 'invalid' });
    }
  };

  // Basic Info
  const [fullName, setFullName] = useState('');

  useEffect(() => {
    if (user?.displayName && !fullName) {
      setFullName(user.displayName);
    }
  }, [user]);
  const [selectedCategory, setSelectedCategory] = useState(PROFESSIONAL_CATEGORIES[0].id);
  const [customCategory, setCustomCategory] = useState('');
  const [categorySearch, setCategorySearch] = useState('');
  const [experienceYears, setExperienceYears] = useState('');
  const [serviceAreas, setServiceAreas] = useState('');
  const [phone, setPhone] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [visitingCharges, setVisitingCharges] = useState('');
  const [hourlyRate, setHourlyRate] = useState('');
  const [instagramUrl, setInstagramUrl] = useState('');
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [facebookUrl, setFacebookUrl] = useState('');
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [description, setDescription] = useState('');

  // Working Hours & Daily Availability (Matches App 1:1)
  const [operatingHours, setOperatingHours] = useState<OperatingHoursSchedule>(DEFAULT_OPERATING_HOURS);
  const [timingSummary, setTimingSummary] = useState<string>(
    generateWorkingHoursSummary(DEFAULT_OPERATING_HOURS)
  );

  // Media
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  // States
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [createdProId, setCreatedProId] = useState('');
  const [paymentDetails, setPaymentDetails] = useState<{
    paymentId?: string;
    planName?: string;
    amount?: number;
  } | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  const activePlan = PROFESSIONAL_PRICING_PLANS.find((p) => p.id === selectedPlanId) || PROFESSIONAL_PRICING_PLANS[1];

  const filteredCategories = PROFESSIONAL_CATEGORIES.filter(
    (c) =>
      c.name_en.toLowerCase().includes(categorySearch.toLowerCase()) ||
      c.name_te.includes(categorySearch)
  );

  const currentCategoryObj = PROFESSIONAL_CATEGORIES.find((c) => c.id === selectedCategory) || PROFESSIONAL_CATEGORIES[0];

  const handleCategoryChange = (catId: string) => {
    setSelectedCategory(catId);
    // Keep visitingCharges empty & optional (shown as placeholder only)
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      if (!file.type.startsWith('image/')) {
        setErrorMsg('Please select a valid image file (JPG, PNG, or WebP).');
        e.target.value = '';
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        setErrorMsg('Profile photo must be smaller than 5 MB.');
        e.target.value = '';
        return;
      }
      setErrorMsg('');
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(file));
    }
    e.target.value = '';
  };

  const resolvedCategoryName =
    selectedCategory === 'other_professionals' && customCategory.trim()
      ? customCategory.trim()
      : currentCategoryObj.name_en;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setErrorMsg('');

    if (!fullName.trim()) {
      setErrorMsg('Please provide your Full Name or Creator Handle.');
      return;
    }

    if (selectedCategory === 'other_professionals' && !customCategory.trim()) {
      setErrorMsg('Please enter your specific profession or skill.');
      return;
    }

    const cleanPhone = phone.replace(/\D/g, '').slice(-10);
    if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
      setErrorMsg('Please enter a valid 10-digit Indian mobile number for client calls.');
      return;
    }

    const cleanWhatsapp = whatsapp.trim() ? whatsapp.replace(/\D/g, '').slice(-10) : '';
    if (whatsapp.trim() && !/^[6-9]\d{9}$/.test(cleanWhatsapp)) {
      setErrorMsg('Please enter a valid 10-digit WhatsApp mobile number (or leave it empty to use your phone number).');
      return;
    }

    setLoading(true);

    try {
      let docId = createdProId;

      if (!docId) {
        const exclusivity = await checkPhoneRoleExclusivity(cleanPhone, 'professional');
        if (!exclusivity.allowed) {
          setErrorMsg(exclusivity.message || 'Phone number role conflict.');
          setLoading(false);
          return;
        }

        let uploadedAvatarUrl = '';
        if (selectedFile) {
          uploadedAvatarUrl = await uploadProfessionalAvatar(selectedFile);
        }

        const areasArray = serviceAreas
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);

        const parsedExp = experienceYears.trim() === '' ? 0 : Math.max(0, parseInt(experienceYears, 10) || 0);
        const finalTiming = timingSummary || generateWorkingHoursSummary(operatingHours);

        docId = await registerProfessional({
          fullName: fullName.trim(),
          category: resolvedCategoryName,
          categoryName_te:
            selectedCategory === 'other_professionals' && customCategory.trim()
              ? customCategory.trim()
              : currentCategoryObj.name_te,
          customCategory: selectedCategory === 'other_professionals' ? customCategory.trim() : undefined,
          experienceYears: parsedExp,
          serviceAreas: areasArray.length > 0 ? areasArray : ['All Kurnool'],
          phone: cleanPhone,
          whatsapp: cleanWhatsapp || cleanPhone,
          visitingCharges: visitingCharges.trim(),
          hourlyRate: hourlyRate.trim() || undefined,
          instagramUrl: instagramUrl.trim() || undefined,
          youtubeUrl: youtubeUrl.trim() || undefined,
          facebookUrl: facebookUrl.trim() || undefined,
          websiteUrl: websiteUrl.trim() || undefined,
          operatingHours: operatingHours as any,
          timing: finalTiming,
          description: description.trim() || `${resolvedCategoryName} serving Kurnool.`,
          avatarUrl: uploadedAvatarUrl || undefined,
          portfolioPhotos: [],
          verifiedProfessional: false,
          status: 'active',
          paymentStatus: 'free',
          planId: 'pro_free',
          tier: 'free',
          userId: user?.uid,
          email: user?.email || undefined,
          ownerEmail: user?.email || undefined,
          ...(partnerCode.trim() ? { partnerCode: partnerCode.trim().toUpperCase() } : {}),
        });
        setCreatedProId(docId);

        if (user?.uid) {
          await registerPhoneRole(cleanPhone, 'professional', user.uid, {
            name: fullName.trim(),
          });
        }
      }

      // Free plan completes immediately without payment gateway (profile is already active as Free)
      if (selectedPlanId === 'pro_free') {
        setPaymentDetails({
          planName: activePlan.name,
          amount: 0,
        });
        setSuccess(true);
        setLoading(false);
        return;
      }

      // Initiate Cashfree Checkout for paid plans
      if (!user) {
        setErrorMsg('Please sign in to complete payment.');
        setLoading(false);
        return;
      }

      await launchCashfreeCheckout({
        user,
        planId: selectedPlanId as 'pro_standard' | 'pro_premium' | 'pro_elite',
        entityType: 'professional',
        entityId: docId,
        entityName: fullName.trim(),
        phone: cleanPhone,
        email: user.email || '',
        onSuccess: (info) => {
          setPaymentDetails({
            paymentId: info?.orderId || '',
            planName: activePlan.name,
            amount: activePlan.price,
          });
          setSuccess(true);
          setLoading(false);
        },
        onError: (msg) => {
          if (msg) setErrorMsg(msg);
          setLoading(false);
        },
        onDismiss: () => {
          setErrorMsg('Payment was cancelled. Your profile draft is saved — click Pay & Activate again to retry without creating a duplicate profile.');
          setLoading(false);
        },
      });
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || 'Failed to list profile. Please try again.');
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <div className="bg-white rounded-3xl p-8 sm:p-12 border border-slate-200 shadow-xl space-y-6">
          <div className="w-20 h-20 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto shadow-inner">
            <CheckCircle2 className="w-10 h-10" />
          </div>

          <div className="space-y-2">
            <h1 className="text-3xl font-black text-slate-900">Welcome to Kurnool One!</h1>
            <p className="text-slate-600 text-sm">
              Your profile for <span className="font-bold text-slate-900">{fullName}</span> has been activated as a{' '}
              <span className="font-bold text-blue-600">{resolvedCategoryName}</span>.
            </p>
          </div>

          <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-5 text-left text-xs text-emerald-950 space-y-2">
            <div className="flex items-center justify-between font-extrabold text-sm text-emerald-900">
              <span>{paymentDetails?.planName || activePlan.name} Active</span>
              <span className="text-base font-black">₹{paymentDetails?.amount || activePlan.price}</span>
            </div>
            {paymentDetails?.paymentId && (
              <p className="text-[11px] text-emerald-800">
                Payment Reference ID: <span className="font-mono font-bold">{paymentDetails.paymentId}</span>
              </p>
            )}
            <p className="text-emerald-800 text-[11px] pt-1">
              Residents across Kurnool can now discover your services, call you directly, and chat on WhatsApp!
            </p>
          </div>

          <div className="pt-4 flex flex-col sm:flex-row gap-3 justify-center">
            <Link
              href="/directory?tab=professionals"
              className="bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-sm px-6 py-3.5 rounded-2xl shadow-md transition flex items-center justify-center gap-2"
            >
              <span>View Public Listing</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/"
              className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-sm px-6 py-3.5 rounded-2xl transition flex items-center justify-center"
            >
              Back to Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // ─── AUTHENTICATION REQUIRED GATE ─────────────────────────────────────────
  if (authLoading) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-blue-500 animate-spin" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-xl mx-auto my-14 px-4">
        <div className="rounded-3xl bg-white border border-slate-200 p-8 sm:p-10 shadow-sm text-center space-y-6">
          <div className="w-16 h-16 rounded-2xl bg-teal-50 text-teal-700 border border-teal-200 flex items-center justify-center mx-auto shadow-xs">
            <UserCheck className="w-8 h-8" />
          </div>

          <div className="space-y-2">
            <span className="inline-block text-xs font-black uppercase tracking-wider text-teal-800 bg-teal-50 px-3 py-1 rounded-full border border-teal-200">
              Professional Login Required
            </span>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900">
              Log In to List Your Profile
            </h1>
            <p className="text-slate-600 text-xs sm:text-sm leading-relaxed max-w-md mx-auto">
              Please sign in to your account before listing as a professional, freelancer, or creator. This links your verified profile to your account for bookings and direct inquiries.
            </p>
          </div>



          <div className="pt-2 space-y-3">
            <button
              type="button"
              onClick={() => loginWithGoogle()}
              className="w-full py-3.5 px-4 bg-white hover:bg-slate-50 text-slate-800 font-bold text-xs sm:text-sm rounded-xl border border-slate-300 shadow-xs transition flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Continue with Google</span>
            </button>

            <Link
              href="/login?returnUrl=/register-professional"
              className="block w-full py-3.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs sm:text-sm rounded-xl border border-slate-200 transition"
            >
              Sign In / Register with Email
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-3 sm:px-8 py-6 sm:py-10 space-y-6 sm:space-y-8 overflow-x-hidden">
      {/* Header - Professional Light Design */}
      <div className="relative overflow-hidden bg-white text-slate-900 rounded-3xl p-5 sm:p-12 shadow-sm border border-slate-200">
        <div className="relative z-10 max-w-2xl space-y-3">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-teal-50 border border-teal-200 text-teal-800 text-xs font-bold uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5 text-teal-600" />
            <span>Kurnool One Personal & Creator Network</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-slate-900">
            List Your Personal Profile or Creator Channel
          </h1>
          <p className="text-slate-600 text-sm sm:text-base leading-relaxed font-normal">
            Whether you are an electrician, plumber, painter, doctor, IT specialist, advocate, tutor, or content creator — get discovered in Kurnool with direct client calls, WhatsApp chats, and 7-day working hours.
          </p>
        </div>
      </div>

      {errorMsg && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-sm flex items-center gap-3">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Main Registration Form */}
      <form onSubmit={handleSubmit} className="bg-white rounded-3xl border border-slate-200/80 p-4 sm:p-10 shadow-sm space-y-8 sm:space-y-10">

        {/* ─── 1. SUBSCRIPTION PLAN SELECTION ─── */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-black text-slate-950">1. Choose Personal Profile Plan</h2>
              <p className="text-xs text-slate-500">Pick the listing duration that fits your career or freelancing goals.</p>
            </div>
            <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-100">
              Direct Client Contacts
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {PROFESSIONAL_PRICING_PLANS.map((plan) => {
              const isSelected = selectedPlanId === plan.id;
              return (
                <div
                  key={plan.id}
                  onClick={() => setSelectedPlanId(plan.id as any)}
                  className={`relative rounded-2xl p-5 cursor-pointer transition-all border-2 flex flex-col justify-between ${
                    isSelected
                      ? 'border-blue-600 bg-blue-50/40 shadow-lg shadow-blue-500/10 ring-2 ring-blue-500/20'
                      : 'border-slate-200 bg-white hover:border-slate-300 hover:shadow-sm'
                  }`}
                >
                  {plan.badge && (
                    <div
                      className={`absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full text-white text-[10px] font-black uppercase tracking-wider shadow-sm flex items-center gap-1 whitespace-nowrap ${
                        plan.recommended
                          ? 'bg-gradient-to-r from-blue-600 to-indigo-600'
                          : 'bg-slate-800'
                      }`}
                    >
                      {plan.recommended && <Crown className="w-3 h-3" />}
                      <span>{plan.badge}</span>
                    </div>
                  )}

                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-black text-slate-900">{plan.name}</span>
                      {isSelected ? (
                        <div className="w-5 h-5 rounded-full bg-blue-600 text-white flex items-center justify-center shrink-0">
                          <Check className="w-3.5 h-3.5" />
                        </div>
                      ) : (
                        <div className="w-5 h-5 rounded-full border-2 border-slate-300 shrink-0" />
                      )}
                    </div>
                    <div className="flex items-baseline gap-1">
                      <span className="text-3xl font-black text-slate-900">₹{plan.price}</span>
                      <span className="text-xs font-semibold text-slate-500">/ {plan.period}</span>
                    </div>
                  </div>

                  <ul className="mt-4 pt-3 border-t border-slate-100 space-y-1.5 text-xs text-slate-600">
                    {plan.features.map((f, idx) => (
                      <li key={idx} className="flex items-start gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-blue-600 shrink-0 mt-0.5" />
                        <span className="leading-tight">{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </div>

        {/* ─── 2. CATEGORY SELECTION (30 PERSONAL SECTORS) ─── */}
        <div className="space-y-3 pt-6 border-t border-slate-100">
          <div className="flex items-center justify-between">
            <label className="block text-sm font-black text-slate-900">
              2. Select Your Profession or Creator Skill <span className="text-rose-500">*</span>
            </label>
            <span className="text-xs text-slate-400 font-semibold">{PROFESSIONAL_CATEGORIES.length} Categories</span>
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search category (e.g. Influencer, Painter, Doctor, IT, Advocate...)"
              value={categorySearch}
              onChange={(e) => setCategorySearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-xs font-medium focus:border-blue-600 outline-none"
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 max-h-60 overflow-y-auto p-1 border border-slate-200 rounded-2xl">
            {filteredCategories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => handleCategoryChange(cat.id)}
                className={`p-3 rounded-xl text-left border transition text-xs flex flex-col justify-between cursor-pointer ${
                  selectedCategory === cat.id
                    ? 'border-blue-600 bg-blue-50/80 text-blue-900 font-black shadow-xs ring-2 ring-blue-500/20'
                    : 'border-slate-100 bg-slate-50/50 hover:bg-slate-100 text-slate-700 font-medium'
                }`}
              >
                <span className="font-bold text-slate-900">{cat.name_en}</span>
                <span className="text-[11px] text-slate-500 mt-1">{cat.name_te}</span>
              </button>
            ))}
          </div>

          {selectedCategory === 'other_professionals' && (
            <div className="mt-3 p-4 rounded-2xl bg-indigo-500/10 border border-indigo-500/30 space-y-1.5 animate-fadeIn">
              <label className="block text-xs font-black text-indigo-950 uppercase tracking-wider">
                Type Your Specific Profession / Skill / Specialty *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Wildlife Photographer, Yoga Therapist, Sound Engineer, RO Water Technician..."
                value={customCategory}
                onChange={(e) => setCustomCategory(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-indigo-300 bg-white text-xs font-bold text-slate-900 focus:ring-2 focus:ring-indigo-500 outline-none"
              />
              <p className="text-[11px] text-indigo-700 font-medium">
                Not found in list? Type it here! We will list you under your specialized title and create a matching profile tag.
              </p>
            </div>
          )}
        </div>

        {/* ─── 3. BASIC PERSONAL INFO ─── */}
        <div className="space-y-5 pt-6 border-t border-slate-100">
          <h2 className="text-sm font-black text-slate-900">3. Profile & Contact Information</h2>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Full Name / Channel / Brand Name <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              maxLength={100}
              placeholder="e.g. Ramesh Kumar or Kurnool Food Explorer"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-blue-600 focus:ring-2 focus:ring-blue-100 outline-none text-sm font-medium text-slate-900"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Experience (Years)
              </label>
              <input
                type="number"
                min="0"
                max="50"
                value={experienceYears}
                onChange={(e) => setExperienceYears(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-blue-600 focus:ring-2 focus:ring-blue-100 outline-none text-sm font-medium text-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Visiting / Consultation Charges
              </label>
              <input
                type="text"
                placeholder="e.g. ₹150, ₹300, or Free Consultation"
                value={visitingCharges}
                onChange={(e) => setVisitingCharges(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-blue-600 focus:ring-2 focus:ring-blue-100 outline-none text-sm font-medium text-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Hourly / Project Rate (Optional)
              </label>
              <input
                type="text"
                placeholder="e.g. ₹500/hr or ₹5,000/deal"
                value={hourlyRate}
                onChange={(e) => setHourlyRate(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-blue-600 focus:ring-2 focus:ring-blue-100 outline-none text-sm font-medium text-slate-900"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Phone Number (For Client Calls) <span className="text-rose-500">*</span>
              </label>
              <input
                type="tel"
                required
                placeholder="e.g. 9848012345"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-blue-600 focus:ring-2 focus:ring-blue-100 outline-none text-sm font-medium text-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                WhatsApp Number (For Direct Chats)
              </label>
              <input
                type="tel"
                placeholder="e.g. 9848012345 (Leave empty if same as phone)"
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-blue-600 focus:ring-2 focus:ring-blue-100 outline-none text-sm font-medium text-slate-900"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Colonies / Localities Covered in Kurnool
            </label>
            <input
              type="text"
              placeholder="e.g. Camp, B-Camp, C-Camp, Budhawarapet, Nandyal Road, All Kurnool"
              value={serviceAreas}
              onChange={(e) => setServiceAreas(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-blue-600 focus:ring-2 focus:ring-blue-100 outline-none text-sm font-medium text-slate-900"
            />
          </div>
        </div>

        {/* ─── 4. WORKING HOURS & DAILY AVAILABILITY (Matches App 1:1) ─── */}
        <div className="pt-6 border-t border-slate-100">
          <WorkingHoursSelector
            value={operatingHours}
            onChange={(sched, sum) => {
              setOperatingHours(sched);
              setTimingSummary(sum);
            }}
            title="4. Working Hours & Daily Availability"
            subtitle="Let Kurnool residents know when you are available for calls, visits, or bookings"
            accent="teal"
          />
        </div>

        {/* ─── 5. SOCIAL MEDIA & PORTFOLIO LINKS (ALL OPTIONAL) ─── */}
        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-slate-900 font-bold text-sm">
              <InstagramIcon className="w-4 h-4 text-pink-600" />
              <span>Social Media & Web Links</span>
            </div>
            <span className="text-[11px] font-semibold text-slate-500 bg-white px-2.5 py-0.5 rounded-full border border-slate-200">
              All Optional
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Instagram Profile Link <span className="text-slate-400 font-normal">(Optional)</span>
              </label>
              <input
                type="url"
                placeholder="https://instagram.com/your_handle"
                value={instagramUrl}
                onChange={(e) => setInstagramUrl(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-white border border-slate-200 focus:border-blue-600 outline-none text-sm text-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                YouTube Channel Link <span className="text-slate-400 font-normal">(Optional)</span>
              </label>
              <input
                type="url"
                placeholder="https://youtube.com/@yourchannel"
                value={youtubeUrl}
                onChange={(e) => setYoutubeUrl(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-white border border-slate-200 focus:border-blue-600 outline-none text-sm text-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Facebook Profile / Page <span className="text-slate-400 font-normal">(Optional)</span>
              </label>
              <input
                type="url"
                placeholder="https://facebook.com/your_page"
                value={facebookUrl}
                onChange={(e) => setFacebookUrl(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-white border border-slate-200 focus:border-blue-600 outline-none text-sm text-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Personal Website / Portfolio <span className="text-slate-400 font-normal">(Optional)</span>
              </label>
              <input
                type="url"
                placeholder="https://yourwebsite.com"
                value={websiteUrl}
                onChange={(e) => setWebsiteUrl(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-white border border-slate-200 focus:border-blue-600 outline-none text-sm text-slate-900"
              />
            </div>
          </div>
        </div>

        {/* ─── 5. BIO / DESCRIPTION ─── */}
        <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              About Your Skills &amp; Work
            </label>
          <textarea
            rows={3}
            placeholder="Tell clients in Kurnool about your skills, past projects, certifications, and why they should choose you..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-blue-600 focus:ring-2 focus:ring-blue-100 outline-none text-sm font-medium text-slate-900"
          />
        </div>

        {/* ─── 6. PROFILE PHOTO / HEADSHOT ─── */}
        <div className="space-y-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Profile Photo / Headshot <span className="text-blue-600 font-semibold">(Optional)</span>
            </label>
            <p className="text-[11px] text-slate-500 mb-3">
              Upload a clear photo of yourself or your work to help clients recognize you.
            </p>
          </div>

          <label className="border-2 border-dashed border-slate-300 hover:border-teal-500 rounded-2xl p-6 text-center cursor-pointer transition bg-slate-50/50 flex flex-col items-center justify-center max-w-md">
            <UploadCloud className="w-7 h-7 text-slate-400 mb-1" />
            <span className="text-xs font-bold text-teal-700">
              {previewUrl ? 'Change Profile Photo' : 'Upload Photo File'}
            </span>
            <span className="text-[10px] text-slate-400 mt-0.5">JPG, PNG, or WebP up to 5MB</span>
            <input
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
            />
          </label>

          {/* Avatar Preview */}
          {previewUrl && (
            <div className="flex items-center gap-3 pt-2">
              <div className="w-16 h-16 rounded-2xl overflow-hidden border border-slate-200 shadow-sm shrink-0">
                <img
                  src={previewUrl}
                  alt="Profile Preview"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="text-xs space-y-1">
                <span className="font-bold text-emerald-700 flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Photo Selected
                </span>
                <button
                  type="button"
                  onClick={() => {
                    URL.revokeObjectURL(previewUrl);
                    setSelectedFile(null);
                    setPreviewUrl(null);
                  }}
                  className="text-[11px] font-bold text-rose-600 hover:underline cursor-pointer"
                >
                  Remove Photo
                </button>
              </div>
            </div>
          )}
          {/* Optional Partner Referral Code */}
          <div className="pt-4 border-t border-slate-100 space-y-2">
            <label className="text-xs font-extrabold text-slate-700 block">
              Partner Referral Code <span className="text-slate-400 font-semibold">(Optional — e.g. KNL-1234)</span>
            </label>
            <div className="flex flex-col sm:flex-row gap-2 max-w-md">
              <input
                type="text"
                value={partnerCode}
                onChange={(e) => {
                  setPartnerCode(e.target.value.toUpperCase());
                  setPartnerValidation({ status: 'idle' });
                }}
                onBlur={() => validatePartnerCodeInput(partnerCode)}
                placeholder="KNL-XXXX"
                className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm font-mono uppercase focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none"
              />
              <button
                type="button"
                onClick={() => validatePartnerCodeInput(partnerCode)}
                disabled={!partnerCode.trim() || partnerValidation.status === 'checking'}
                className="px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
              >
                {partnerValidation.status === 'checking' ? 'Checking...' : 'Apply'}
              </button>
            </div>
            {partnerValidation.status === 'valid' && (
              <p className="text-xs font-bold text-emerald-600">
                ✓ Valid Partner Code{partnerValidation.name ? ` (${partnerValidation.name})` : ''}
              </p>
            )}
            {partnerValidation.status === 'invalid' && (
              <p className="text-xs font-bold text-rose-600">
                Code not recognized. You can still submit without a partner code.
              </p>
            )}
          </div>
        </div>

        {errorMsg && (
          <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold flex items-center gap-3">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* ─── 7. SUBMIT & CHECKOUT ─── */}
        <div className="pt-6 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="text-left">
            <div className="flex items-center gap-2">
              <span className="text-xs font-extrabold text-slate-900">Selected: {activePlan.name}</span>
              <span className="text-xs font-black text-blue-600">₹{activePlan.price}</span>
            </div>
            <p className="text-[11px] text-slate-500">
              {selectedPlanId === 'pro_free'
                ? 'Free profile — instant listing with no payment required.'
                : 'Instant digital activation via secure online payment • Final price, inclusive of taxes.'}
            </p>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full sm:w-auto bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 active:scale-95 text-white font-black text-sm px-5 sm:px-8 py-3.5 rounded-2xl shadow-lg shadow-blue-500/20 transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Processing Order...</span>
              </>
            ) : (
              <>
                {selectedPlanId !== 'pro_free' && <CreditCard className="w-4 h-4" />}
                <span>
                  {selectedPlanId === 'pro_free'
                    ? 'Activate Free Profile'
                    : `Pay ₹${activePlan.price} & Activate Profile`}
                </span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
