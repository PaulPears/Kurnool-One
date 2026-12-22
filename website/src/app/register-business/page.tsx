'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Building2,
  UploadCloud,
  CheckCircle2,
  MapPin,
  Globe,
  Phone,
  Clock,
  Sparkles,
  ShieldCheck,
  ArrowRight,
  AlertCircle,
  Loader2,
  CreditCard,
  Crown,
  Check,
  Star,
  Calendar,
  Share2,
  Video,
  Image as ImageIcon,
  Tag,
  Search,
  Plus,
  Trash2,
  ChevronDown,
  Info,
  MessageCircle,
} from 'lucide-react';
import {
  MASTER_CATEGORIES,
  BUSINESS_PRICING_PLANS,
  registerBusiness,
  updateBusinessProfile,
  uploadBusinessImage,
  checkPhoneRoleExclusivity,
  registerPhoneRole,
  BusinessItem,
} from '@/services/directoryService';
import { useAuth } from '@/context/AuthContext';
import { launchCashfreeCheckout } from '@/utils/webCashfree';
import WorkingHoursSelector, {
  DEFAULT_OPERATING_HOURS,
  OperatingHoursSchedule,
  generateWorkingHoursSummary,
} from '@/components/WorkingHoursSelector';

const COMMON_AMENITIES = [
  { id: 'ac', label: 'AC', icon: '❄️' },
  { id: 'wifi', label: 'Wi-Fi', icon: '📶' },
  { id: 'upi', label: 'UPI', icon: '📱' },
  { id: 'cards', label: 'Cards', icon: '💳' },
  { id: 'parking', label: 'Parking', icon: '🅿️' },
  { id: 'delivery', label: 'Home Delivery', icon: '🛵' },
  { id: 'wheelchair', label: 'Wheelchair Accessible', icon: '♿' },
];

export default function RegisterBusinessPage() {
  const { user, loading: authLoading, loginWithGoogle } = useAuth();

  // ─── PLAN SELECTION & PARTNER REFERRAL ─────────────────────────────────────
  const [selectedPlanId, setSelectedPlanId] = useState<string>('biz_standard');
  const [partnerCode, setPartnerCode] = useState('');
  const [partnerValidation, setPartnerValidation] = useState<{ status: 'idle' | 'checking' | 'valid' | 'invalid'; name?: string }>({ status: 'idle' });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const sp = new URLSearchParams(window.location.search);
    const planParam = sp.get('plan');
    if (planParam && BUSINESS_PRICING_PLANS.some((p) => p.id === planParam)) {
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

  // ─── BASIC INFO ────────────────────────────────────────────────────────────
  const [nameEn, setNameEn] = useState('');
  const [nameTe, setNameTe] = useState('');
  const [categoryId, setCategoryId] = useState(MASTER_CATEGORIES[0].id);
  const [customCategory, setCustomCategory] = useState('');
  const [catFilter, setCatFilter] = useState('');
  const [tagline, setTagline] = useState('');
  const [description, setDescription] = useState('');

  // ─── LOCATION & CONTACT ───────────────────────────────────────────────────
  const [phone, setPhone] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [website, setWebsite] = useState('');
  const [address, setAddress] = useState('');
  const [googleMapsLocation, setGoogleMapsLocation] = useState('');

  // ─── BUSINESS HOURS (MONDAY TO SUNDAY) ────────────────────────────────────
  const [operatingHours, setOperatingHours] = useState<OperatingHoursSchedule>(DEFAULT_OPERATING_HOURS);
  const [timingSummaryState, setTimingSummaryState] = useState<string>(
    generateWorkingHoursSummary(DEFAULT_OPERATING_HOURS)
  );

  // ─── SOCIAL MEDIA & LINKS ─────────────────────────────────────────────────
  const [facebook, setFacebook] = useState('');
  const [instagram, setInstagram] = useState('');
  const [youtube, setYoutube] = useState('');
  const [linkedin, setLinkedin] = useState('');

  // ─── MEDIA MANAGEMENT ─────────────────────────────────────────────────────
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);

  const [thumbFile, setThumbFile] = useState<File | null>(null);
  const [thumbPreview, setThumbPreview] = useState<string | null>(null);

  const [bannerFile, setBannerFile] = useState<File | null>(null);
  const [bannerPreview, setBannerPreview] = useState<string | null>(null);

  const [galleryFiles, setGalleryFiles] = useState<File[]>([]);
  const [galleryPreviews, setGalleryPreviews] = useState<string[]>([]);
  const [youtubeVideoUrl, setYoutubeVideoUrl] = useState('');

  const validateImageFile = (file: File): boolean => {
    if (!file.type.startsWith('image/')) {
      setErrorMsg('Please select a valid image file (JPG, PNG, or WebP).');
      return false;
    }
    if (file.size > 10 * 1024 * 1024) {
      setErrorMsg(`"${file.name}" exceeds the 10 MB image size limit.`);
      return false;
    }
    return true;
  };

  const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      if (!validateImageFile(file)) {
        e.target.value = '';
        return;
      }
      if (logoPreview) URL.revokeObjectURL(logoPreview);
      setLogoFile(file);
      setLogoPreview(URL.createObjectURL(file));
    }
    e.target.value = '';
  };

  const handleThumbChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      if (!validateImageFile(file)) {
        e.target.value = '';
        return;
      }
      if (thumbPreview) URL.revokeObjectURL(thumbPreview);
      setThumbFile(file);
      setThumbPreview(URL.createObjectURL(file));
    }
    e.target.value = '';
  };

  const handleBannerChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      if (!validateImageFile(file)) {
        e.target.value = '';
        return;
      }
      if (bannerPreview) URL.revokeObjectURL(bannerPreview);
      setBannerFile(file);
      setBannerPreview(URL.createObjectURL(file));
    }
    e.target.value = '';
  };

  const handleGalleryChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const incoming = Array.from(e.target.files).filter(validateImageFile);
      const remaining = Math.max(0, 10 - galleryFiles.length);
      const files = incoming.slice(0, remaining);
      if (files.length === 0) {
        e.target.value = '';
        return;
      }
      setGalleryFiles((prev) => [...prev, ...files]);
      const newPreviews = files.map((f) => URL.createObjectURL(f));
      setGalleryPreviews((prev) => [...prev, ...newPreviews]);
    }
    e.target.value = '';
  };

  const removeGalleryPhoto = (index: number) => {
    if (galleryPreviews[index]) URL.revokeObjectURL(galleryPreviews[index]);
    setGalleryFiles((prev) => prev.filter((_, i) => i !== index));
    setGalleryPreviews((prev) => prev.filter((_, i) => i !== index));
  };

  // ─── SEO & DETAILS ────────────────────────────────────────────────────────
  const [metaTitle, setMetaTitle] = useState('');
  const [metaDescription, setMetaDescription] = useState('');

  // ─── FEATURES & AMENITIES ─────────────────────────────────────────────────
  const [selectedAmenities, setSelectedAmenities] = useState<string[]>(['Parking', 'UPI']);

  const toggleAmenity = (label: string) => {
    setSelectedAmenities((prev) =>
      prev.includes(label) ? prev.filter((a) => a !== label) : [...prev, label]
    );
  };

  // ─── SUBMISSION & PAYMENT ─────────────────────────────────────────────────
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [createdBizId, setCreatedBizId] = useState('');
  const [paymentDetails, setPaymentDetails] = useState<{
    paymentId?: string;
    planName?: string;
    amount?: number;
  } | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  const activePlan = BUSINESS_PRICING_PLANS.find((p) => p.id === selectedPlanId) || BUSINESS_PRICING_PLANS[1];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setErrorMsg('');

    if (!nameEn.trim()) {
      setErrorMsg('Please enter the Business Name.');
      return;
    }
    if (categoryId === 'other_businesses' && !customCategory.trim()) {
      setErrorMsg('Please enter your custom business category name.');
      return;
    }
    const cleanPhone = phone.replace(/\D/g, '').slice(-10);
    if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
      setErrorMsg('Please enter a valid 10-digit Indian mobile number for customer calls.');
      return;
    }
    const cleanWhatsapp = whatsapp.trim() ? whatsapp.replace(/\D/g, '').slice(-10) : '';
    if (whatsapp.trim() && !/^[6-9]\d{9}$/.test(cleanWhatsapp)) {
      setErrorMsg('Please enter a valid 10-digit WhatsApp mobile number (or leave it blank to use your main phone).');
      return;
    }
    if (!address.trim()) {
      setErrorMsg('Please enter your full street/commercial address.');
      return;
    }

    setLoading(true);

    try {
      let docId = createdBizId;

      if (!docId) {
        const exclusivity = await checkPhoneRoleExclusivity(cleanPhone, 'business');
        if (!exclusivity.allowed) {
          setErrorMsg(exclusivity.message || 'Phone number role conflict.');
          setLoading(false);
          return;
        }
        // 1. Upload storefront photo ONCE + optional gallery photos
        let thumbUrl = '';
        if (thumbFile) {
          thumbUrl = await uploadBusinessImage(thumbFile);
        }

        const galleryUploadedUrls: string[] = [];
        for (const gf of galleryFiles) {
          const gu = await uploadBusinessImage(gf);
          galleryUploadedUrls.push(gu);
        }

        const timingSummary = timingSummaryState || generateWorkingHoursSummary(operatingHours);
        const autoSlug = nameEn
          .toLowerCase()
          .replace(/[^a-z0-9\s-]/g, '')
          .trim()
          .replace(/\s+/g, '-') || 'kurnool-business';
        const uploadedImages = [thumbUrl, ...galleryUploadedUrls].filter(Boolean);

        // 2. Register Business in Firestore
        const newBizData: Partial<BusinessItem> = {
          name_en: nameEn.trim(),
          name_te: nameTe.trim(),
          slug: autoSlug,
          categoryId,
          customCategory: categoryId === 'other_businesses' ? customCategory.trim() : undefined,
          tagline: tagline.trim(),
          description_en: description.trim() || `${nameEn.trim()} in Kurnool, offering quality service.`,
          description_te: nameTe.trim() ? `${nameTe.trim()} కర్నూలులో వ్యాపార సంస్థ.` : '',
          address: address.trim(),
          phone: cleanPhone,
          whatsapp: cleanWhatsapp || cleanPhone,
          email: user?.email || '',
          ownerEmail: user?.email || '',
          website: website.trim(),
          googleMapsUrl: googleMapsLocation.trim(),
          googleMapsLocation: googleMapsLocation.trim(),
          googleMapsEmbed: googleMapsLocation.trim(),
          operatingHours: operatingHours as any,
          timing: timingSummary,
          socialLinks: {
            facebook: facebook.trim(),
            instagram: instagram.trim(),
            youtube: youtube.trim(),
          },
          logoUrl: thumbUrl,
          thumbnailUrl: thumbUrl,
          bannerUrl: thumbUrl,
          galleryUrls: galleryUploadedUrls,
          seoTitle: metaTitle.trim() || `${nameEn.trim()} in Kurnool | Kurnool One`,
          seoDescription: metaDescription.trim() || `Visit ${nameEn.trim()} in Kurnool. Phone: ${cleanPhone}. Listed on Kurnool One.`,
          images: uploadedImages,
          coverImage: thumbUrl || uploadedImages[0] || '',
          amenities: selectedAmenities,
          planId: 'free',
          paymentStatus: 'free',
          status: 'published',
          tier: 'free',
          verificationBadge: 'none',
          ownerUid: user?.uid,
          claimStatus: 'verified',
          ...(partnerCode.trim() ? { partnerCode: partnerCode.trim().toUpperCase() } : {}),
        };

        docId = await registerBusiness(newBizData);
        setCreatedBizId(docId);

        if (user?.uid) {
          await registerPhoneRole(cleanPhone, 'business', user.uid, {
            name: nameEn.trim(),
            businessName: nameEn.trim(),
          });
        }
      }

      // Free plan completes immediately without payment gateway (listing is already published as Free)
      if (selectedPlanId === 'biz_free') {
        setPaymentDetails({
          planName: activePlan.name,
          amount: 0,
        });
        setSuccess(true);
        setLoading(false);
        return;
      }

      // 3. Initiate Cashfree Checkout for paid plans
      if (!user) {
        setErrorMsg('Please sign in to complete payment.');
        setLoading(false);
        return;
      }

      await launchCashfreeCheckout({
        user,
        planId: selectedPlanId as 'biz_standard' | 'biz_premium',
        entityType: 'business',
        entityId: docId,
        entityName: nameEn.trim(),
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
          setErrorMsg('Payment was cancelled. Your business draft is saved — click Publish & Pay again to retry without creating a duplicate listing.');
          setLoading(false);
        },
      });
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || 'Something went wrong while submitting. Please try again.');
      setLoading(false);
    }
  };

  // ─── SUCCESS STATE ────────────────────────────────────────────────────────
  if (success) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center">
        <div className="bg-white rounded-3xl p-8 sm:p-12 border border-slate-200 shadow-2xl space-y-6">
          <div className="w-20 h-20 bg-emerald-100 text-emerald-600 rounded-3xl flex items-center justify-center mx-auto shadow-inner">
            <CheckCircle2 className="w-10 h-10" />
          </div>

          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-black uppercase">
            <Sparkles className="w-3.5 h-3.5 text-blue-600" />
            <span>Active Listing • Merchant</span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            {nameEn} is Now Listed!
          </h1>

          <p className="text-slate-600 text-sm leading-relaxed max-w-md mx-auto">
            Your storefront, 7-day operating hours, and contact details are now live on Kurnool One.
          </p>

          <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200/80 text-left text-xs space-y-2">
            <div className="flex justify-between">
              <span className="text-slate-500">Selected Plan:</span>
              <span className="font-extrabold text-slate-900">{paymentDetails?.planName || activePlan.name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Subscription Fee:</span>
              <span className="font-extrabold text-blue-600">₹{paymentDetails?.amount ?? activePlan.price}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Listing Status:</span>
              <span className="font-extrabold text-emerald-600">● Published &amp; Searchable</span>
            </div>
          </div>

          <div className="pt-2 flex flex-col sm:flex-row gap-3 justify-center">
            {createdBizId && (
              <Link
                href={`/business/${createdBizId}`}
                className="px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-extrabold text-xs shadow-md transition flex items-center justify-center gap-2"
              >
                <span>View Live Business Page</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            )}
            <Link
              href="/directory"
              className="px-6 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition flex items-center justify-center"
            >
              Back to Businesses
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
          <div className="w-16 h-16 rounded-2xl bg-blue-50 text-blue-700 border border-blue-200 flex items-center justify-center mx-auto shadow-xs">
            <Building2 className="w-8 h-8" />
          </div>

          <div className="space-y-2">
            <span className="inline-block text-xs font-black uppercase tracking-wider text-blue-800 bg-blue-50 px-3 py-1 rounded-full border border-blue-200">
              Merchant Login Required
            </span>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900">
              Log In to Register Your Business
            </h1>
            <p className="text-slate-600 text-xs sm:text-sm leading-relaxed max-w-md mx-auto">
              Please sign in to your profile before registering a business listing. This links your store to Manage Business to edit timings and view customer calls.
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
              href="/login?returnUrl=/register-business"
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
    <div className="max-w-5xl mx-auto px-3 sm:px-8 py-6 sm:py-10 space-y-6 sm:space-y-10 overflow-x-hidden">
      {/* ─── PROFESSIONAL HEADER BANNER ────────────────────────────────────────── */}
      <div className="relative overflow-hidden bg-white text-slate-900 rounded-3xl p-5 sm:p-12 shadow-sm border border-slate-200">
        <div className="relative z-10 max-w-3xl">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-50 text-blue-800 text-xs font-bold uppercase tracking-wider mb-4 border border-blue-200">
            <Crown className="w-3.5 h-3.5 text-blue-700" />
            <span>Kurnool One • Merchant Growth Platform</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-black tracking-tight mb-3 text-slate-900">
            Add Your Business in Kurnool
          </h1>
          <p className="text-slate-600 text-sm sm:text-base leading-relaxed font-normal">
            List your shop or service on Kurnool One&apos;s local digital directory. Receive direct customer phone calls, WhatsApp inquiries, and showcase your storefront with 7-day operating hours.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-10">
        {/* ─── SECTION 1: SUBSCRIPTION PRICING PLANS ─────────────────────── */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-blue-600 font-black text-xs uppercase tracking-wider">Step 1 of 6</span>
              <h2 className="text-xl font-black text-slate-900">Choose Business Listing Plan</h2>
            </div>
            <span className="text-xs font-bold text-slate-500">Transparent & No Hidden Fees</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
            {BUSINESS_PRICING_PLANS.map((plan) => {
              const isSelected = selectedPlanId === plan.id;
              return (
                <div
                  key={plan.id}
                  onClick={() => setSelectedPlanId(plan.id as any)}
                  className={`p-6 rounded-2xl border-2 transition cursor-pointer flex flex-col justify-between relative ${isSelected
                      ? 'border-blue-600 bg-blue-50/40 shadow-lg ring-2 ring-blue-500/20'
                      : 'border-slate-200 hover:border-slate-300 bg-slate-50/50'
                    }`}
                >
                  {plan.badge && (
                    <div className="absolute -top-3 right-4 bg-gradient-to-r from-amber-500 to-rose-500 text-white text-[10px] font-black px-3 py-0.5 rounded-full uppercase tracking-wider shadow-sm">
                      {plan.badge}
                    </div>
                  )}

                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="font-extrabold text-slate-900 text-base">{plan.name}</h3>
                      <div
                        className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${isSelected ? 'border-blue-600 bg-blue-600' : 'border-slate-300'
                          }`}
                      >
                        {isSelected && <Check className="w-3 h-3 text-white" />}
                      </div>
                    </div>

                    <div className="mb-4">
                      <span className="text-3xl font-black text-slate-900">₹{plan.price}</span>
                      <span className="text-xs text-slate-500 ml-1.5">/{plan.period}</span>
                    </div>

                    <ul className="space-y-2 text-xs text-slate-600 mb-6">
                      {plan.features.map((feat, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <CheckCircle2 className="w-3.5 h-3.5 text-blue-600 shrink-0 mt-0.5" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    type="button"
                    className={`w-full py-2.5 rounded-xl font-extrabold text-xs transition ${isSelected
                        ? 'bg-blue-600 text-white shadow-md'
                        : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                      }`}
                  >
                    {isSelected ? 'Selected Plan' : 'Choose Plan'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* ─── SECTION 2: BASIC INFO ─────────────────────────────────────── */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
          <div className="border-b border-slate-100 pb-3">
            <span className="text-blue-600 font-black text-xs uppercase tracking-wider">Step 2 of 6</span>
            <h2 className="text-xl font-black text-slate-900">Basic Info</h2>
            <p className="text-xs text-slate-500">Provide the official name, category, and locality of your store</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <label className="block text-xs font-extrabold text-slate-800 uppercase tracking-wider mb-2">
                Business / Service Name (English) *
              </label>
              <input
                type="text"
                required
                maxLength={100}
                placeholder="e.g. Mourya Inn Restaurant & Hotel"
                value={nameEn}
                onChange={(e) => setNameEn(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm font-medium focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-extrabold text-slate-800 uppercase tracking-wider mb-2">
                Business Name (Telugu - Optional)
              </label>
              <input
                type="text"
                maxLength={100}
                placeholder="ఉదా: మౌర్య ఇన్ రెస్టారెంట్"
                value={nameTe}
                onChange={(e) => setNameTe(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm font-medium focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>
          </div>

          {/* Categories Selector */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="block text-xs font-extrabold text-slate-800 uppercase tracking-wider">
                Category * ({MASTER_CATEGORIES.length} Business Categories)
              </label>
              <span className="text-xs text-blue-600 font-bold bg-blue-50 px-2.5 py-0.5 rounded-full border border-blue-100">
                Selected: {MASTER_CATEGORIES.find((c) => c.id === categoryId)?.name_en}
              </span>
            </div>

            <input
              type="text"
              placeholder="Search category (e.g. Restaurants, Hotels, Supermarkets, Hospitals, Jewellery)..."
              value={catFilter}
              onChange={(e) => setCatFilter(e.target.value)}
              className="w-full px-4 py-2.5 mb-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:ring-2 focus:ring-blue-500 focus:bg-white outline-none"
            />

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 max-h-56 overflow-y-auto pr-1 border border-slate-100 p-2.5 rounded-2xl bg-slate-50/50">
              {MASTER_CATEGORIES.filter(
                (cat) =>
                  !catFilter ||
                  cat.name_en.toLowerCase().includes(catFilter.toLowerCase()) ||
                  cat.name_te.includes(catFilter)
              ).map((cat) => (
                <button
                  type="button"
                  key={cat.id}
                  onClick={() => setCategoryId(cat.id)}
                  className={`py-2 px-3 rounded-xl border text-left text-xs font-bold transition flex flex-col justify-center ${categoryId === cat.id
                      ? 'border-blue-600 bg-blue-50 text-blue-700 shadow-xs ring-1 ring-blue-500'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                >
                  <div className="flex items-center gap-1.5">
                    <div className={`w-2 h-2 rounded-full shrink-0 ${categoryId === cat.id ? 'bg-blue-600' : 'bg-slate-300'}`} />
                    <span className="truncate">{cat.name_en}</span>
                  </div>
                  <span className="text-[10px] text-slate-600 pl-3.5 font-normal truncate">{cat.name_te}</span>
                </button>
              ))}
            </div>

            {categoryId === 'other_businesses' && (
              <div className="mt-3 p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 space-y-1.5 animate-fadeIn">
                <label className="block text-xs font-black text-amber-900 uppercase tracking-wider">
                  Type Your Custom Category / Trade Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Solar Rooftop Solutions, Terracotta Pottery, Handloom Weaving..."
                  value={customCategory}
                  onChange={(e) => setCustomCategory(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-amber-300 bg-white text-xs font-bold text-slate-900 focus:ring-2 focus:ring-amber-500 outline-none"
                />
                <p className="text-[11px] text-amber-700 font-medium">
                  Didn't find your category? Type it manually! Kurnool One admins will review and can feature it as a dedicated category across Kurnool.
                </p>
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-extrabold text-slate-800 uppercase tracking-wider mb-2">
              Description *
            </label>
            <textarea
              rows={4}
              required
              placeholder="Describe your specialties, services offered, customer experience, and history..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm font-medium focus:ring-2 focus:ring-blue-500 outline-none"
            />
          </div>
        </div>

        {/* ─── SECTION 3: LOCATION & CONTACT ─────────────────────────────── */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
          <div className="border-b border-slate-100 pb-3">
            <span className="text-blue-600 font-black text-xs uppercase tracking-wider">Step 3 of 6</span>
            <h2 className="text-xl font-black text-slate-900">Location & Contact</h2>
            <p className="text-xs text-slate-500">Enable direct phone calls, WhatsApp inquiries, and Google Maps directions</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <label className="block text-xs font-extrabold text-slate-800 uppercase tracking-wider mb-2">
                Phone Number (For Customer Calls) *
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                <input
                  type="tel"
                  required
                  maxLength={15}
                  placeholder="e.g. 9876543210"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 text-sm font-medium focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-extrabold text-slate-800 uppercase tracking-wider mb-2">
                WhatsApp Number (Optional)
              </label>
              <div className="relative">
                <MessageCircle className="w-4 h-4 text-emerald-500 absolute left-3.5 top-3.5" />
                <input
                  type="tel"
                  maxLength={15}
                  placeholder="e.g. 9876543210 (leave blank if same as phone)"
                  value={whatsapp}
                  onChange={(e) => setWhatsapp(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 text-sm font-medium focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-extrabold text-slate-800 uppercase tracking-wider mb-2">
              Full Address (Street / Area / Kurnool) *
            </label>
            <input
              type="text"
              required
              maxLength={200}
              placeholder="e.g. Near Old Bus Stand, Park Road, Kurnool"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm font-medium focus:ring-2 focus:ring-blue-500 outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <label className="block text-xs font-extrabold text-slate-800 uppercase tracking-wider mb-2">
                Website URL (Optional)
              </label>
              <div className="relative">
                <Globe className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                <input
                  type="url"
                  placeholder="https://yourbusiness.com"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 text-sm font-medium focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-extrabold text-slate-800 uppercase tracking-wider mb-2">
                Google Maps Location Link (Optional)
              </label>
              <input
                type="text"
                placeholder="https://maps.app.goo.gl/..."
                value={googleMapsLocation}
                onChange={(e) => setGoogleMapsLocation(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm font-medium focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>
          </div>
        </div>

        {/* ─── SECTION 4: BUSINESS HOURS (MONDAY TO SUNDAY) ─────────────── */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-4">
          <div className="border-b border-slate-100 pb-2">
            <span className="text-blue-600 font-black text-xs uppercase tracking-wider">Step 4 of 6</span>
          </div>
          <WorkingHoursSelector
            value={operatingHours}
            onChange={(sched, sum) => {
              setOperatingHours(sched);
              setTimingSummaryState(sum);
            }}
            title="Operating Hours (Monday to Sunday)"
            subtitle="Choose 12-hour AM/PM opening & closing timings or enable Open 24/7"
            accent="blue"
          />
        </div>

        {/* ─── SECTION 5: SOCIAL MEDIA & MEDIA MANAGEMENT ────────────────── */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
          <div className="border-b border-slate-100 pb-3">
            <span className="text-blue-600 font-black text-xs uppercase tracking-wider">Step 5 of 6</span>
            <h2 className="text-xl font-black text-slate-900">Social Media & Media Management</h2>
            <p className="text-xs text-slate-500">Upload your logo, storefront photos, and connect social handles</p>
          </div>

          {/* Social Media Inputs (All Optional) */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-extrabold text-slate-900 text-sm">Social Media & Web Accounts</h3>
              <span className="text-[11px] font-semibold text-slate-500 bg-slate-100 px-2.5 py-0.5 rounded-full">
                All Optional
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Facebook Page <span className="text-slate-400 font-normal">(Optional)</span>
                </label>
                <input
                  type="url"
                  placeholder="https://facebook.com/yourbusiness"
                  value={facebook}
                  onChange={(e) => setFacebook(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-medium focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Instagram Handle / URL <span className="text-slate-400 font-normal">(Optional)</span>
                </label>
                <input
                  type="text"
                  placeholder="https://instagram.com/yourbusiness"
                  value={instagram}
                  onChange={(e) => setInstagram(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-medium focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  YouTube Channel <span className="text-slate-400 font-normal">(Optional)</span>
                </label>
                <input
                  type="url"
                  placeholder="https://youtube.com/@yourbusiness"
                  value={youtube}
                  onChange={(e) => setYoutube(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-medium focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>
            </div>
          </div>

          {/* Media Uploads (Unified Storefront Photo + Optional Gallery — Matches App) */}
          <div className="space-y-6 pt-4 border-t border-slate-100">
            <h3 className="font-extrabold text-slate-900 text-sm">Storefront &amp; Gallery Photos (Optional)</h3>

            {/* Primary Storefront / Shop Board Photo */}
            <div className="border border-slate-200 rounded-2xl p-4 sm:p-5 bg-slate-50/50 space-y-2 max-w-md">
              <label className="block text-xs font-extrabold text-slate-800 uppercase">
                Storefront / Shop Board Photo (Optional)
              </label>
              <p className="text-[11px] text-slate-500">
                Upload 1 clear photo of your shop board, counter, or storefront.
              </p>
              <div className="relative border-2 border-dashed border-slate-300 hover:border-blue-500 rounded-xl p-4 flex flex-col items-center justify-center cursor-pointer min-h-[140px] bg-white">
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleThumbChange}
                  className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                />
                {thumbPreview ? (
                  <img src={thumbPreview} alt="Storefront preview" className="max-h-32 rounded-lg object-cover" />
                ) : (
                  <>
                    <UploadCloud className="w-7 h-7 text-blue-500 mb-1" />
                    <span className="text-xs font-bold text-blue-600">Upload Storefront Photo</span>
                    <span className="text-[10px] text-slate-400 mt-0.5">JPG, PNG, or WebP up to 10MB</span>
                  </>
                )}
              </div>
              {thumbPreview && (
                <button
                  type="button"
                  onClick={() => {
                    URL.revokeObjectURL(thumbPreview);
                    setThumbFile(null);
                    setThumbPreview(null);
                  }}
                  className="text-[11px] font-bold text-rose-600 hover:underline cursor-pointer"
                >
                  Remove Photo
                </button>
              )}
            </div>

            {/* Photo Gallery Multi-Upload */}
            <div>
              <label className="block text-xs font-extrabold text-slate-800 uppercase mb-2">
                Additional Gallery Photos (Optional, up to 10)
              </label>
              <div className="flex flex-wrap gap-3 items-center">
                {galleryPreviews.map((src, index) => (
                  <div key={index} className="relative w-24 h-24 rounded-xl overflow-hidden border border-slate-200 group">
                    <img src={src} alt={`Gallery ${index}`} className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => removeGalleryPhoto(index)}
                      className="absolute top-1 right-1 w-6 h-6 rounded-full bg-rose-600 text-white flex items-center justify-center text-xs opacity-90 hover:opacity-100 transition cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}

                <label className="w-24 h-24 rounded-xl border-2 border-dashed border-slate-300 hover:border-blue-500 flex flex-col items-center justify-center cursor-pointer bg-slate-50/50 hover:bg-blue-50/20 transition">
                  <input
                    type="file"
                    multiple
                    accept="image/*"
                    onChange={handleGalleryChange}
                    className="hidden"
                  />
                  <Plus className="w-6 h-6 text-slate-400" />
                  <span className="text-[10px] font-bold text-slate-500 mt-1">Add Photo</span>
                </label>
              </div>
            </div>
          </div>
        </div>

        {/* ─── SECTION 6: FEATURES & AMENITIES ──────────────────────── */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
          <div className="border-b border-slate-100 pb-3">
            <span className="text-blue-600 font-black text-xs uppercase tracking-wider">Step 6 of 6</span>
            <h2 className="text-xl font-black text-slate-900">Features &amp; Amenities</h2>
            <p className="text-xs text-slate-500">Select customer convenience features available at your business</p>
          </div>

          {/* Common Amenities Checklist */}
          <div className="space-y-3">
            <h3 className="font-extrabold text-slate-900 text-sm">Common Features & Amenities</h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5">
              {COMMON_AMENITIES.map((amenity) => {
                const isChecked = selectedAmenities.includes(amenity.label);
                return (
                  <button
                    type="button"
                    key={amenity.id}
                    onClick={() => toggleAmenity(amenity.label)}
                    className={`py-2.5 px-3 rounded-xl border text-xs font-bold transition flex items-center gap-2 text-left ${isChecked
                        ? 'border-blue-600 bg-blue-50 text-blue-700 ring-1 ring-blue-500'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                  >
                    <span>{amenity.icon}</span>
                    <span className="truncate">{amenity.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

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

        {/* ─── ERROR MESSAGE & SUBMISSION BAR ────────────────────────────── */}
        {errorMsg && (
          <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 flex items-center gap-3 text-rose-700 text-xs font-bold">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div className="bg-white border border-slate-200 text-slate-900 rounded-3xl p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-6 shadow-sm">
          <div>
            <div className="inline-block text-blue-800 bg-blue-50 border border-blue-200 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider mb-2">
              Ready to Publish in Kurnool
            </div>
            <div className="text-xl sm:text-2xl font-black text-slate-900">
              Total: <span className="text-blue-700">₹{activePlan.price}</span>{' '}
              <span className="text-xs font-medium text-slate-500">({activePlan.name} • {activePlan.period})</span>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              {selectedPlanId === 'biz_free'
                ? 'Free listing — instant activation with no payment required.'
                : 'Secure online payments (UPI, Credit/Debit Cards, NetBanking) • Final price, inclusive of taxes.'}
            </p>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full sm:w-auto px-5 sm:px-10 py-4 bg-gradient-to-r from-blue-700 via-indigo-700 to-blue-600 hover:from-blue-600 hover:to-indigo-600 text-white font-bold text-sm rounded-2xl shadow-md transition transform hover:scale-[1.02] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {loading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>Processing Storefront...</span>
              </>
            ) : (
              <>
                <span>
                  {selectedPlanId === 'biz_free'
                    ? 'Publish Business for Free'
                    : `Publish Business & Pay ₹${activePlan.price}`}
                </span>
                <ArrowRight className="w-5 h-5" />
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
