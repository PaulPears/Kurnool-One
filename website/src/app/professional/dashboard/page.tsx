'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '@/config/firebase';
import {
  Briefcase,
  Eye,
  Phone,
  MessageCircle,
  Star,
  ShieldCheck,
  Edit3,
  CheckCircle2,
  MapPin,
  Globe,
  Plus,
  Loader2,
  ExternalLink,
  Sparkles,
  LogOut,
  Share2,
  Video,
  DollarSign,
  Award,
  Tag,
  ShoppingBag,
  Trash2,
  Upload,
  Lock,
} from 'lucide-react';
import {
  fetchMyProfessionalProfiles,
  updateProfessionalProfile,
  uploadProfessionalAvatar,
  createBusinessOffer,
  deleteBusinessOffer,
  fetchOffersByEntity,
  fetchMyLeadsPage,
  fetchMarketplaceByEntity,
  createMarketplaceItem,
  deleteMarketplaceItem,
  deleteProfessional,
  uploadMediaFile,
  ProfessionalItem,
  OfferItem,
  LeadItem,
  MarketplaceItem,
  PROFESSIONAL_CATEGORIES,
} from '@/services/directoryService';
import { useAuth } from '@/context/AuthContext';
import { launchCashfreeCheckout } from '@/utils/webCashfree';
import WorkingHoursSelector, {
  DEFAULT_OPERATING_HOURS,
  OperatingHoursSchedule,
  normalizeSchedule,
  generateWorkingHoursSummary,
} from '@/components/WorkingHoursSelector';

type ProTab = 'overview' | 'rates' | 'offers' | 'products' | 'plan';

const PRO_DISCOUNT_CHIPS = [
  'FREE INSPECTION',
  'FREE VISIT',
  'FLAT 20% OFF',
  'FLAT 10% OFF',
  '₹100 OFF',
  'FIRST SERVICE DEAL',
  'FREE CONSULTATION',
  'FESTIVAL SPECIAL',
];

const PRO_BAZAAR_CATEGORIES = [
  'Tools & Equipment',
  'Electronics',
  'Appliances',
  'Mobiles & Tablets',
  'Furniture & Home',
  'Other',
];

function formatProDateLabel(dateStr: string): string {
  if (!dateStr) return '';
  const d = new Date(`${dateStr}T23:59:59`);
  if (Number.isNaN(d.getTime())) return dateStr;
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `Valid till ${d.getDate()} ${months[d.getMonth()]}, ${d.getFullYear()}`;
}

function getProISTIsoDateDaysFromNow(days: number): string {
  const istNow = new Date(Date.now() + 5.5 * 60 * 60 * 1000);
  istNow.setUTCDate(istNow.getUTCDate() + days);
  const y = istNow.getUTCFullYear();
  const m = String(istNow.getUTCMonth() + 1).padStart(2, '0');
  const day = String(istNow.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function formatProPlanExpiryDisplay(raw?: string): string {
  if (!raw) return '';
  const d = new Date(/^\d{4}-\d{2}-\d{2}$/.test(raw.trim()) ? `${raw.trim()}T23:59:59+05:30` : raw);
  if (Number.isNaN(d.getTime())) return raw;
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export default function ProfessionalDashboardPage() {
  const router = useRouter();
  const { user, loading: authLoading, logout } = useAuth();
  const [activeTab, setActiveTab] = useState<ProTab>('overview');
  const [profiles, setProfiles] = useState<ProfessionalItem[]>([]);
  const [profile, setProfile] = useState<ProfessionalItem | null>(null);
  const [loading, setLoading] = useState(true);

  // Edit fields
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [experienceYears, setExperienceYears] = useState(0);
  const [serviceAreas, setServiceAreas] = useState('');
  const [visitingCharges, setVisitingCharges] = useState('');
  const [hourlyRate, setHourlyRate] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [instagramUrl, setInstagramUrl] = useState('');
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [linkedinUrl, setLinkedinUrl] = useState('');
  const [facebookUrl, setFacebookUrl] = useState('');
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  // Paid plan state, Offers, Leads & Local Market Items
  const [myOffers, setMyOffers] = useState<OfferItem[]>([]);
  const [myLeads, setMyLeads] = useState<LeadItem[]>([]);
  const [leadsCursor, setLeadsCursor] = useState<any>(null);
  const [leadsHasMore, setLeadsHasMore] = useState(false);
  const [loadingMoreLeads, setLoadingMoreLeads] = useState(false);
  const [showAllLeadsModal, setShowAllLeadsModal] = useState(false);
  const [myProducts, setMyProducts] = useState<MarketplaceItem[]>([]);
  const [offerTitle, setOfferTitle] = useState('');
  const [discountTag, setDiscountTag] = useState('FREE INSPECTION');
  const [offerPrice, setOfferPrice] = useState('');
  const [validUntilDateStr, setValidUntilDateStr] = useState('');
  const [offerBannerFile, setOfferBannerFile] = useState<File | null>(null);
  const [savingOffer, setSavingOffer] = useState(false);
  const [upgradingPlan, setUpgradingPlan] = useState<string | null>(null);
  const [uploadingPortfolio, setUploadingPortfolio] = useState(false);
  const [operatingHours, setOperatingHours] = useState<OperatingHoursSchedule>(DEFAULT_OPERATING_HOURS);
  const [offerSuccess, setOfferSuccess] = useState(false);
  const [prodTitle, setProdTitle] = useState('');
  const [prodPrice, setProdPrice] = useState('');
  const [prodCategory, setProdCategory] = useState('Tools & Equipment');
  const [prodDesc, setProdDesc] = useState('');
  const [prodFile, setProdFile] = useState<File | null>(null);
  const [savingProd, setSavingProd] = useState(false);
  const [leadsRefreshKey, setLeadsRefreshKey] = useState(0);

  const isProExpired = profile?.planExpiresAt
    ? new Date(profile.planExpiresAt.includes('T') ? profile.planExpiresAt : `${profile.planExpiresAt}T23:59:59+05:30`).getTime() < Date.now()
    : false;
  const isProElite = Boolean(
    profile && !isProExpired && (
      profile.tier === 'featured' ||
      profile.tier === 'premium' ||
      (profile.tier as any) === 'elite' ||
      profile.planId === 'pro_elite' ||
      profile.planId === 'pro_premium' ||
      profile.planId === 'elite' ||
      profile.planId === 'yearly'
    )
  );
  const isProPaidActive = Boolean(
    profile && !isProExpired && (
      isProElite ||
      profile.tier === 'standard' ||
      profile.paymentStatus === 'paid' ||
      profile.planId === 'pro_standard' ||
      profile.planId === 'half_yearly'
    )
  );
  const proBazaarLimit = isProElite ? 50 : isProPaidActive ? 15 : 0;

  useEffect(() => {
    if (profile?.id) {
      Promise.all([
        fetchOffersByEntity(profile.id),
        isProPaidActive
          ? fetchMyLeadsPage(user?.uid, profile.id, 10, null)
          : Promise.resolve({ leads: [], lastDoc: null, hasMore: false }),
        fetchMarketplaceByEntity('proId', profile.id),
      ]).then(([offs, leadsRes, prods]) => {
        setMyOffers(offs || []);
        setMyLeads(leadsRes.leads || []);
        setLeadsCursor(leadsRes.lastDoc);
        setLeadsHasMore(leadsRes.hasMore);
        setMyProducts(prods || []);
      }).catch(() => {});
    }
  }, [profile?.id, user?.uid, isProPaidActive, leadsRefreshKey]);

  const handleLoadMoreLeads = async () => {
    if (!profile?.id || !user?.uid || !leadsCursor || loadingMoreLeads) return;
    setLoadingMoreLeads(true);
    try {
      const res = await fetchMyLeadsPage(user.uid, profile.id, 10, leadsCursor);
      setMyLeads((prev) => [...prev, ...res.leads]);
      setLeadsCursor(res.lastDoc);
      setLeadsHasMore(res.hasMore);
    } finally {
      setLoadingMoreLeads(false);
    }
  };

  const handleCreateProOffer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !offerTitle.trim()) return;
    if (!isProPaidActive) {
      alert('Upgrade to Standard Pro (₹199) or Elite Pro (₹499) to post service offers.');
      return;
    }
    if (!isProElite && myOffers.length >= 3) {
      alert('Standard Pro allows up to 3 active offers. Delete an old offer or upgrade to Elite Pro for unlimited offers.');
      return;
    }
    if (!validUntilDateStr) {
      alert('Please select an Offer Expiry Date using the Calendar or quick presets.');
      return;
    }
    setSavingOffer(true);
    setOfferSuccess(false);
    try {
      let bannerUrl = profile.avatarUrl || '';
      if (offerBannerFile) {
        bannerUrl = await uploadMediaFile(offerBannerFile, 'offers');
      }
      const expIso = new Date(`${validUntilDateStr}T23:59:59+05:30`).toISOString();
      await createBusinessOffer({
        businessId: profile.id,
        businessName: profile.fullName,
        ownerUid: user?.uid || '',
        title_en: offerTitle.trim(),
        description_en: `Special service offer by ${profile.fullName} (${profile.category}). Call to book service.`,
        discountText: discountTag.trim(),
        offerPrice: offerPrice.trim() ? (offerPrice.trim().startsWith('₹') ? offerPrice.trim() : `₹${offerPrice.trim()}`) : '',
        validUntil: formatProDateLabel(validUntilDateStr),
        expiresAt: expIso,
        bannerUrl,
        images: bannerUrl ? [bannerUrl] : [],
        phone: profile.phone,
        category: profile.category,
      });
      setOfferTitle('');
      setOfferPrice('');
      setValidUntilDateStr('');
      setOfferBannerFile(null);
      setOfferSuccess(true);
      const refreshed = await fetchOffersByEntity(profile.id);
      setMyOffers(refreshed);
      setTimeout(() => setOfferSuccess(false), 4000);
    } catch {
      alert('Failed to publish service offer.');
    } finally {
      setSavingOffer(false);
    }
  };

  const handleDeleteProOffer = async (offerId: string) => {
    if (!confirm('Delete this offer?')) return;
    try {
      await deleteBusinessOffer(offerId);
      setMyOffers((prev) => prev.filter((o) => o.id !== offerId));
    } catch {
      alert('Failed to delete offer.');
    }
  };

  const handleCreateProProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !prodTitle.trim() || !prodPrice.trim()) return;
    if (!isProPaidActive) {
      alert('Upgrade to Standard Pro or Elite Pro to list items in Local Market.');
      return;
    }
    if (myProducts.length >= proBazaarLimit) {
      alert(`Plan limit reached (${proBazaarLimit} items).`);
      return;
    }
    setSavingProd(true);
    try {
      let imageUrl = '';
      if (prodFile) {
        imageUrl = await uploadMediaFile(prodFile, 'marketplace');
      }
      await createMarketplaceItem({
        title_en: prodTitle.trim(),
        title_te: prodTitle.trim(),
        price: prodPrice.trim().startsWith('₹') ? prodPrice.trim() : `₹${prodPrice.trim()}`,
        category: prodCategory,
        sellerName: profile.fullName,
        sellerUid: user?.uid || '',
        sellerPhone: profile.phone,
        sellerWhatsapp: profile.whatsapp || profile.phone,
        area: profile.serviceAreas?.[0] || 'Kurnool',
        condition: 'Service / Tool Item',
        postedDate: 'Just now',
        imageUrl,
        images: imageUrl ? [imageUrl] : [],
        description: prodDesc.trim() || `Listed by ${profile.fullName} (${profile.category}).`,
        status: 'active',
        sourceType: 'professional',
        proId: profile.id,
        proName: profile.fullName,
      });
      setProdTitle('');
      setProdPrice('');
      setProdDesc('');
      setProdFile(null);
      const refreshed = await fetchMarketplaceByEntity('proId', profile.id);
      setMyProducts(refreshed);
    } catch {
      alert('Failed to post item.');
    } finally {
      setSavingProd(false);
    }
  };

  const handleDeleteProProduct = async (itemId: string) => {
    if (!confirm('Remove this item from Local Market?')) return;
    try {
      await deleteMarketplaceItem(itemId);
      setMyProducts((prev) => prev.filter((p) => p.id !== itemId));
    } catch {
      alert('Failed to remove item.');
    }
  };

  const handleDeleteProListing = async () => {
    if (!profile) return;
    if (!confirm(`Permanently delete your professional profile "${profile.fullName}"?`)) return;
    try {
      await deleteProfessional(profile.id);
      const remaining = profiles.filter((p) => p.id !== profile.id);
      setProfiles(remaining);
      if (remaining.length > 0) {
        applyProfileToForm(remaining[0]);
      } else {
        setProfile(null);
      }
      alert('Professional profile deleted.');
    } catch {
      alert('Failed to delete profile.');
    }
  };

  const handleAvatarFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingAvatar(true);
    try {
      const url = await uploadProfessionalAvatar(file);
      setAvatarUrl(url);
      if (profile?.id) {
        await updateProfessionalProfile(profile.id, { avatarUrl: url });
        setProfile({ ...profile, avatarUrl: url });
      }
    } catch (err) {
      console.error('Failed to upload headshot:', err);
      alert('Could not upload image. Please try again.');
    } finally {
      setUploadingAvatar(false);
    }
  };

  useEffect(() => {
    if (user) {
      loadProfile(user.uid);
    } else if (!authLoading) {
      setLoading(false);
    }
  }, [user, authLoading]);

  const applyProfileToForm = (p: ProfessionalItem) => {
    setProfile(p);
    setFullName(p.fullName || '');
    setPhone(p.phone || '');
    setWhatsapp(p.whatsapp || '');
    setExperienceYears(p.experienceYears ?? 0);
    setServiceAreas(Array.isArray(p.serviceAreas) ? p.serviceAreas.join(', ') : 'All Kurnool');
    setVisitingCharges(p.visitingCharges || '');
    setHourlyRate(p.hourlyRate || '');
    setAvatarUrl(p.avatarUrl || '');
    setInstagramUrl(p.instagramUrl || '');
    setYoutubeUrl(p.youtubeUrl || '');
    setLinkedinUrl(p.linkedinUrl || '');
    setFacebookUrl(p.facebookUrl || '');
    setWebsiteUrl(p.websiteUrl || '');
    setDescription(p.description || '');
    setOperatingHours(normalizeSchedule((p as any).operatingHours));
  };

  const loadProfile = async (uid: string) => {
    setLoading(true);
    try {
      const list = await fetchMyProfessionalProfiles(uid);
      setProfiles(list);
      if (list.length > 0) {
        applyProfileToForm(list[0]);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || saving) return;
    if (!fullName.trim()) {
      alert('Please enter your Full Name.');
      return;
    }
    const cleanPhone = phone.replace(/\D/g, '').slice(-10);
    if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
      alert('Please enter a valid 10-digit Indian mobile number.');
      return;
    }
    setSaving(true);
    setSaveSuccess(false);
    try {
      const areas = serviceAreas.split(',').map((s) => s.trim()).filter(Boolean);
      const cleanWa = whatsapp.trim() ? whatsapp.replace(/\D/g, '').slice(-10) : cleanPhone;
      await updateProfessionalProfile(profile.id, {
        fullName: fullName.trim().slice(0, 100),
        phone: cleanPhone,
        whatsapp: cleanWa,
        experienceYears: Math.max(0, Math.min(70, Number(experienceYears) || 0)),
        serviceAreas: areas.length > 0 ? areas : ['All Kurnool'],
        visitingCharges: visitingCharges.trim().slice(0, 50),
        hourlyRate: hourlyRate.trim().slice(0, 50),
        avatarUrl: avatarUrl.trim(),
        instagramUrl: instagramUrl.trim(),
        youtubeUrl: youtubeUrl.trim(),
        linkedinUrl: linkedinUrl.trim(),
        facebookUrl: facebookUrl.trim(),
        websiteUrl: websiteUrl.trim(),
        description: description.trim().slice(0, 1500),
        operatingHours,
        timing: generateWorkingHoursSummary(operatingHours),
      } as any);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 4000);
    } catch (err) {
      console.error(err);
      alert('Failed to update professional profile');
    } finally {
      setSaving(false);
    }
  };

  // Auth Gate
  if (!user && !authLoading) {
    return (
      <div className="min-h-[80vh] flex items-center justify-center p-4 bg-slate-50">
        <div className="max-w-md w-full bg-white rounded-3xl p-8 border border-teal-100 shadow-xl text-center space-y-5">
          <div className="w-16 h-16 rounded-2xl bg-teal-50 text-teal-600 flex items-center justify-center mx-auto">
            <Briefcase className="w-8 h-8" />
          </div>
          <div>
            <h2 className="text-2xl font-black text-slate-900 tracking-tight">Manage Professional Profile</h2>
            <p className="text-slate-600 text-sm mt-1">
              Please sign in with your professional account to manage your profile, rates, and inquiries.
            </p>
          </div>
          <div className="space-y-3 pt-2">
            <Link
              href="/professional/login"
              className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-sm shadow-md transition-all"
            >
              Sign In to Manage Professional
            </Link>

          </div>
        </div>
      </div>
    );
  }

  if (loading || authLoading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-8 h-8 text-teal-600 animate-spin" />
          <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Loading Professional Dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 py-5 sm:py-8 px-3 sm:px-6">
      <div className="max-w-7xl mx-auto space-y-4 sm:space-y-6">

        {/* Multi-Professional Switcher Bar (Only shown when > 1 profile — App Parity) */}
        {profiles.length > 1 && (
          <div className="bg-teal-700 text-white rounded-3xl p-3.5 sm:p-5 shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 min-w-0">
              <span className="text-[11px] font-black uppercase tracking-wider text-teal-200 mr-1 whitespace-nowrap">
                My Pro Profiles ({profiles.length}):
              </span>
              {profiles.map((p) => {
                const isSelected = profile?.id === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => applyProfileToForm(p)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer max-w-full truncate ${
                      isSelected
                        ? 'bg-white text-teal-800 shadow-sm'
                        : 'bg-teal-600/70 hover:bg-teal-600 text-teal-100 border border-teal-400/40'
                    }`}
                  >
                    {p.fullName} ({p.category})
                  </button>
                );
              })}
            </div>
            <Link
              href="/register-professional"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs transition shrink-0 whitespace-nowrap self-start sm:self-auto"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Another Pro Profile</span>
            </Link>
          </div>
        )}
        
        {/* Top Profile Header Card */}
        <div className="bg-white rounded-3xl p-4 sm:p-6 border border-slate-200/80 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-teal-600 text-white flex items-center justify-center font-black text-xl shadow-md shadow-teal-600/20 shrink-0 overflow-hidden">
              {avatarUrl ? (
                <img src={avatarUrl} alt={profile?.fullName || 'Pro'} className="w-full h-full object-cover" />
              ) : (
                <Briefcase className="w-6 h-6 sm:w-7 sm:h-7" />
              )}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className={`text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full border shrink-0 ${
                  isProExpired
                    ? 'text-rose-700 bg-rose-50 border-rose-200'
                    : isProElite
                    ? 'text-amber-800 bg-amber-50 border-amber-200'
                    : isProPaidActive
                    ? 'text-teal-700 bg-teal-50 border-teal-200'
                    : 'text-slate-600 bg-slate-100 border-slate-200'
                }`}>
                  {isProExpired ? 'PLAN EXPIRED' : isProElite ? 'ELITE PRO' : isProPaidActive ? 'STANDARD PRO' : 'FREE BASIC'}
                </span>
                <span className="text-[11px] text-slate-400 font-medium truncate max-w-[180px] sm:max-w-xs">{user?.email}</span>
              </div>
              <h1 className="text-lg sm:text-2xl font-black text-slate-900 tracking-tight mt-1 break-words">
                {profile?.fullName || user?.displayName || 'Professional Dashboard'}
              </h1>
              <p className="text-[11px] sm:text-xs text-slate-500 font-medium mt-0.5 truncate">
                {profile?.category || 'Expert Professional'} • Kurnool, AP
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {profile?.planExpiresAt && (
              <span className={`px-3 py-1.5 rounded-xl text-xs font-bold border whitespace-nowrap ${
                isProExpired
                  ? 'bg-rose-50 text-rose-700 border-rose-200'
                  : 'bg-emerald-50 text-emerald-700 border-emerald-200'
              }`}>
                {isProExpired ? `Expired: ${formatProPlanExpiryDisplay(profile.planExpiresAt)}` : `Valid till: ${formatProPlanExpiryDisplay(profile.planExpiresAt)}`}
              </span>
            )}
            {profiles.length <= 1 && (
              <Link
                href="/register-professional"
                className="inline-flex items-center gap-1.5 py-2 px-3 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-bold transition whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Skill</span>
              </Link>
            )}
            {profile && (
              <Link
                href={`/professional/${profile.id}`}
                target="_blank"
                className="inline-flex items-center gap-1.5 py-2 px-3.5 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-800 text-xs font-bold transition-all whitespace-nowrap"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>View Public</span>
              </Link>
            )}
          </div>
        </div>

        {/* If no profile yet */}
        {!profile && (
          <div className="bg-teal-50/60 border border-teal-200 rounded-3xl p-6 text-center space-y-3">
            <h3 className="text-sm font-bold text-teal-950">You have not published your Professional Profile yet</h3>
            <p className="text-xs text-teal-700 max-w-lg mx-auto">
              Join Kurnool&apos;s leading network of verified doctors, software engineers, lawyers, teachers, and skilled creators.
            </p>
            <Link
              href="/register-professional"
              className="inline-flex items-center gap-2 py-2.5 px-5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs shadow-md transition-all"
            >
              + List Your Professional Profile Now
            </Link>
          </div>
        )}

        {/* Mobile-First Wrapping Navigation Tabs (All 5 Tabs Visible Without Hidden Scroll) */}
        {profile && (
        <div className="grid grid-cols-2 sm:flex sm:flex-wrap bg-white p-1.5 rounded-2xl border border-slate-200 shadow-sm gap-1.5">
          {[
            { id: 'overview', label: 'Overview & Leads', icon: Eye },
            { id: 'rates', label: 'Profile, Rates & Hours', icon: Edit3 },
            { id: 'offers', label: `Offers (${myOffers.length})`, icon: Tag },
            { id: 'products', label: `Local Market (${myProducts.length})`, icon: ShoppingBag },
            { id: 'plan', label: 'Plan & Verification', icon: Award },
          ].map((tab, idx) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center justify-center sm:justify-start gap-1.5 sm:gap-2 px-3 sm:px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                idx === 4 ? 'col-span-2 sm:col-span-1' : ''
              } ${
                activeTab === tab.id
                  ? 'bg-teal-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <tab.icon className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
              <span className="truncate">{tab.label}</span>
            </button>
          ))}
        </div>
        )}

        {/* Tab 1: Leads & Performance */}
        {profile && activeTab === 'overview' && (
          <div className="space-y-4 sm:space-y-6">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              <div className="bg-white p-3.5 sm:p-5 rounded-2xl border border-slate-200/80 shadow-sm">
                <div className="flex items-center justify-between text-slate-500 mb-1.5">
                  <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider truncate">Views</span>
                  <Eye className="w-4 h-4 text-teal-600 shrink-0" />
                </div>
                <div className="text-xl sm:text-2xl font-black text-slate-900">{(profile as any)?.viewCount || 0}</div>
                <p className="text-[10px] sm:text-[11px] text-teal-600 font-semibold mt-0.5">Profile views</p>
              </div>

              <div className="bg-white p-3.5 sm:p-5 rounded-2xl border border-slate-200/80 shadow-sm">
                <div className="flex items-center justify-between text-slate-500 mb-1.5">
                  <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider truncate">Calls</span>
                  <Phone className="w-4 h-4 text-emerald-600 shrink-0" />
                </div>
                <div className="text-xl sm:text-2xl font-black text-slate-900">{(profile as any)?.callCount || 0}</div>
                <p className="text-[10px] sm:text-[11px] text-slate-500 font-medium mt-0.5">Phone taps</p>
              </div>

              <div className="bg-white p-3.5 sm:p-5 rounded-2xl border border-slate-200/80 shadow-sm">
                <div className="flex items-center justify-between text-slate-500 mb-1.5">
                  <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider truncate">WhatsApp</span>
                  <MessageCircle className="w-4 h-4 text-teal-600 shrink-0" />
                </div>
                <div className="text-xl sm:text-2xl font-black text-slate-900">{(profile as any)?.whatsappCount || 0}</div>
                <p className="text-[10px] sm:text-[11px] text-slate-500 font-medium mt-0.5">Chats started</p>
              </div>

              <div className="bg-white p-3.5 sm:p-5 rounded-2xl border border-slate-200/80 shadow-sm">
                <div className="flex items-center justify-between text-slate-500 mb-1.5">
                  <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider truncate">Rating</span>
                  <Star className="w-4 h-4 text-amber-500 fill-amber-500 shrink-0" />
                </div>
                <div className="text-xl sm:text-2xl font-black text-slate-900 flex items-baseline gap-1">
                  {profile?.ratingCount ? Number(profile.ratingAvg || 0).toFixed(1) : '—'}
                  <span className="text-[10px] sm:text-xs font-medium text-slate-400">({profile?.ratingCount || 0})</span>
                </div>
                <p className={`text-[10px] sm:text-[11px] font-semibold mt-0.5 ${(profile?.ratingCount || 0) > 0 ? 'text-emerald-600' : 'text-slate-400'}`}>
                  {(profile?.ratingCount || 0) > 0 ? 'Client reviews' : 'No reviews yet'}
                </p>
              </div>
            </div>

            {/* Quick Manage Hub (Consistent Manage All Shortcuts Across Dashboard) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-black text-slate-900 truncate">Service Offers ({myOffers.length})</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">Post or remove offers</p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('offers')}
                  className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer transition"
                >
                  Manage All →
                </button>
              </div>
              <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-black text-slate-900 truncate">Products ({myProducts.length})</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">Mark sold or edit items</p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('products')}
                  className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer transition"
                >
                  Manage All →
                </button>
              </div>
              <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-black text-slate-900 truncate">Portfolio ({profile?.portfolioPhotos?.length || 0}/4)</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">Photos, rates &amp; hours</p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('rates')}
                  className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer transition"
                >
                  Manage All →
                </button>
              </div>
              <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-black text-slate-900 truncate">Inquiries ({myLeads.length})</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">Call &amp; WhatsApp leads</p>
                </div>
                <button
                  type="button"
                  onClick={() => (isProPaidActive ? setShowAllLeadsModal(true) : setActiveTab('plan'))}
                  className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer transition"
                >
                  Manage All →
                </button>
              </div>
            </div>

            {/* Client Leads (Gated to Paid Plans) */}
            <div className="bg-white rounded-3xl border border-slate-200 p-4 sm:p-6 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-base font-black text-slate-900">Inquiries ({myLeads.length})</h3>
                <div className="flex items-center gap-2">
                  {isProPaidActive && myLeads.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setShowAllLeadsModal(true)}
                      className="px-3 py-1 rounded-full bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-bold transition cursor-pointer"
                    >
                      Manage All →
                    </button>
                  )}
                  {isProPaidActive && profile && (
                    <button
                      type="button"
                      onClick={() => setLeadsRefreshKey((k) => k + 1)}
                      className="px-2.5 py-1 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold transition cursor-pointer"
                    >
                      Refresh
                    </button>
                  )}
                  <span className={`text-[11px] font-black px-2.5 py-1 rounded-full whitespace-nowrap shrink-0 ${isProPaidActive ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-amber-50 text-amber-700 border border-amber-200'}`}>
                    {isProPaidActive ? 'ACTIVE PAID' : 'LOCKED (FREE PLAN)'}
                  </span>
                </div>
              </div>
              {!isProPaidActive ? (
                <div className="p-4 sm:p-5 rounded-2xl bg-amber-50/70 border border-amber-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <Lock className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                    <p className="text-xs text-amber-900 font-semibold">
                      Upgrade to Standard Pro (₹199 / 6mo) or Elite Pro (₹499 / 1yr) to unlock your Call &amp; WhatsApp Inquiry Log.
                    </p>
                  </div>
                  <button onClick={() => setActiveTab('plan')} className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs shrink-0 cursor-pointer">
                    View Plans →
                  </button>
                </div>
              ) : myLeads.length === 0 ? (
                <p className="text-xs text-slate-500 py-4 text-center">No inquiries recorded yet.</p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {myLeads.map((lead) => {
                      const leadName = lead.citizenName || lead.userName || 'Kurnool Client';
                      const leadPhone = lead.citizenPhone || lead.userPhone || '';
                      const cleanDigits = String(leadPhone).replace(/\D/g, '').slice(-10);
                      const isCall = lead.actionType === 'call';
                      const isWa = lead.actionType === 'whatsapp';
                      return (
                        <div key={lead.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs">
                          <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                            <span className="font-bold text-slate-900">{leadName}</span>
                            <span className={`px-2 py-0.5 rounded-full font-bold uppercase text-[10px] ${
                              isCall
                                ? 'bg-green-50 text-green-700 border border-green-200'
                                : isWa
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : 'bg-teal-50 text-teal-700 border border-teal-200'
                            }`}>
                              {lead.actionType || 'inquiry'}
                            </span>
                            {(lead.citizenArea || (lead as any).citizenGender) && (
                              <span className="text-slate-500 text-[11px]">
                                • {[lead.citizenArea, (lead as any).citizenGender].filter(Boolean).join(' • ')}
                              </span>
                            )}
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            {leadPhone ? (
                              <>
                                <a
                                  href={`tel:${leadPhone}`}
                                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs whitespace-nowrap"
                                >
                                  <Phone className="w-3.5 h-3.5" />
                                  <span>{leadPhone}</span>
                                </a>
                                {cleanDigits.length === 10 && (
                                  <a
                                    href={`https://wa.me/91${cleanDigits}?text=${encodeURIComponent(`Hi ${leadName}, thank you for contacting ${profile?.fullName || 'me'} on Kurnool One!`)}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs whitespace-nowrap"
                                  >
                                    <MessageCircle className="w-3.5 h-3.5" />
                                    <span>WhatsApp</span>
                                  </a>
                                )}
                              </>
                            ) : (
                              <span className="text-slate-400 font-mono">—</span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  {leadsHasMore && (
                    <div className="pt-4 text-center">
                      <button
                        type="button"
                        onClick={handleLoadMoreLeads}
                        disabled={loadingMoreLeads}
                        className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-teal-50 text-teal-700 font-bold text-xs border border-slate-200 transition cursor-pointer disabled:opacity-50"
                      >
                        {loadingMoreLeads ? 'Loading more...' : 'Load More Leads'}
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Tab 2: Profile, Rates & Links Editor */}
        {activeTab === 'rates' && (
          <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6">
            <h2 className="text-lg font-black text-slate-900">Profile Details, Rates & Social Links</h2>

            {saveSuccess && (
              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center gap-3 text-xs font-bold text-emerald-800">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                Professional profile and rates updated successfully!
              </div>
            )}

            <form onSubmit={handleSave} className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Full Name / Handle *
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-teal-600 focus:outline-none"
                    placeholder="e.g. Dr. Srinivas Rao"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Experience in Years
                  </label>
                  <input
                    type="number"
                    value={experienceYears}
                    onChange={(e) => setExperienceYears(Number(e.target.value))}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-teal-600 focus:outline-none"
                    placeholder="e.g. 5"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Call Phone *
                  </label>
                  <input
                    type="text"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-teal-600 focus:outline-none"
                    placeholder="9848012345"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    WhatsApp Booking Number
                  </label>
                  <input
                    type="text"
                    value={whatsapp}
                    onChange={(e) => setWhatsapp(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-teal-600 focus:outline-none"
                    placeholder="9848012345"
                  />
                </div>
              </div>

              {/* Pricing & Fees Card */}
              <div className="p-5 rounded-2xl bg-teal-50/60 border border-teal-200 space-y-4">
                <h3 className="text-xs font-black uppercase tracking-wider text-teal-900 flex items-center gap-2">
                  <DollarSign className="w-4 h-4 text-teal-600" />
                  Client Fees & Hourly Rates
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-teal-800 uppercase tracking-wider mb-1">
                      Visiting / Consultation Fee
                    </label>
                    <input
                      type="text"
                      value={visitingCharges}
                      onChange={(e) => setVisitingCharges(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:ring-2 focus:ring-teal-600 focus:outline-none"
                      placeholder="e.g. ₹150 or ₹500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-teal-800 uppercase tracking-wider mb-1">
                      Hourly / Package Rate (Optional)
                    </label>
                    <input
                      type="text"
                      value={hourlyRate}
                      onChange={(e) => setHourlyRate(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:ring-2 focus:ring-teal-600 focus:outline-none"
                      placeholder="e.g. ₹250/hr or ₹3,000/mo"
                    />
                  </div>
                </div>
              </div>

              {/* Service Areas */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Service Localities (Comma separated)
                </label>
                <input
                  type="text"
                  value={serviceAreas}
                  onChange={(e) => setServiceAreas(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-teal-600 focus:outline-none"
                  placeholder="e.g. Camp Area, C-Camp, Budhawarapet, All Kurnool"
                />
              </div>

              {/* Profile Photo / Headshot Upload */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                    Profile Photo / Headshot
                  </label>
                  <span className="text-[10px] text-teal-700 font-semibold bg-white px-2 py-0.5 rounded-full border border-slate-200">
                    Displayed on your profile
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-3.5">
                  {avatarUrl ? (
                    <div className="relative w-16 h-16 rounded-2xl overflow-hidden border-2 border-teal-500 shadow-sm shrink-0">
                      <img
                        src={avatarUrl}
                        alt="Avatar Preview"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  ) : (
                    <div className="w-16 h-16 rounded-2xl bg-teal-50 border-2 border-dashed border-teal-300 flex items-center justify-center text-teal-600 font-bold text-xl shrink-0">
                      📷
                    </div>
                  )}
                  <div className="flex-1">
                    <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold cursor-pointer transition shadow-sm">
                      {uploadingAvatar ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Uploading...</span>
                        </>
                      ) : (
                        <>
                          <Plus className="w-4 h-4" />
                          <span>{avatarUrl ? 'Change Profile Photo' : 'Upload Profile Photo'}</span>
                        </>
                      )}
                      <input
                        type="file"
                        accept="image/*"
                        disabled={uploadingAvatar}
                        onChange={handleAvatarFileChange}
                        className="hidden"
                      />
                    </label>
                    <p className="text-[11px] text-slate-500 mt-1.5">
                      JPG, PNG or WebP. Choose a clear face photo.
                    </p>
                  </div>
                  {avatarUrl && (
                    <button
                      type="button"
                      onClick={async () => {
                        setAvatarUrl('');
                        if (profile) {
                          try {
                            await updateProfessionalProfile(profile.id, { avatarUrl: '' });
                            setProfile({ ...profile, avatarUrl: '' });
                          } catch {}
                        }
                      }}
                      className="text-xs text-red-500 hover:text-red-700 font-semibold px-2 py-1 cursor-pointer"
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>

              {/* Social Channels (All Optional) */}
              <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-black uppercase tracking-wider text-slate-800 flex items-center gap-2">
                    <Share2 className="w-4 h-4 text-teal-600" />
                    Social Media & Web Accounts
                  </h3>
                  <span className="text-[11px] font-semibold text-slate-500 bg-white px-2.5 py-0.5 rounded-full border border-slate-200">
                    All Optional
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1.5">
                      <Share2 className="w-3.5 h-3.5 text-pink-600" />
                      Instagram URL <span className="text-slate-400 font-normal">(Optional)</span>
                    </label>
                    <input
                      type="text"
                      value={instagramUrl}
                      onChange={(e) => setInstagramUrl(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:ring-2 focus:ring-teal-600 focus:outline-none"
                      placeholder="https://instagram.com/your_handle"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1.5">
                      <Video className="w-3.5 h-3.5 text-red-600" />
                      YouTube Channel <span className="text-slate-400 font-normal">(Optional)</span>
                    </label>
                    <input
                      type="text"
                      value={youtubeUrl}
                      onChange={(e) => setYoutubeUrl(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:ring-2 focus:ring-teal-600 focus:outline-none"
                      placeholder="https://youtube.com/@channel"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1.5">
                      <Share2 className="w-3.5 h-3.5 text-blue-700" />
                      Facebook Profile / Page <span className="text-slate-400 font-normal">(Optional)</span>
                    </label>
                    <input
                      type="text"
                      value={facebookUrl}
                      onChange={(e) => setFacebookUrl(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:ring-2 focus:ring-teal-600 focus:outline-none"
                      placeholder="https://facebook.com/your_page"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1.5">
                      <Globe className="w-3.5 h-3.5 text-teal-600" />
                      Website / Portfolio <span className="text-slate-400 font-normal">(Optional)</span>
                    </label>
                    <input
                      type="text"
                      value={websiteUrl}
                      onChange={(e) => setWebsiteUrl(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:ring-2 focus:ring-teal-600 focus:outline-none"
                      placeholder="https://yourwebsite.com"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1.5">
                      <Globe className="w-3.5 h-3.5 text-blue-600" />
                      LinkedIn Profile <span className="text-slate-400 font-normal">(Optional)</span>
                    </label>
                    <input
                      type="text"
                      value={linkedinUrl}
                      onChange={(e) => setLinkedinUrl(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:ring-2 focus:ring-teal-600 focus:outline-none"
                      placeholder="https://linkedin.com/in/yourprofile"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  About Your Skills & Expertise
                </label>
                <textarea
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-teal-600 focus:outline-none"
                  placeholder="Describe your qualifications, past client work, awards, and why clients should choose you..."
                />
              </div>

              {/* Multi-Photo Work Portfolio Uploader (Paid Plan Gate + 4-Photo Cap — App Parity) */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                      Work &amp; Portfolio Photos ({profile?.portfolioPhotos?.length || 0}/4)
                    </h4>
                    <p className="text-[11px] text-slate-500">
                      {isProPaidActive
                        ? 'Upload up to 4 photos of your completed work or certificates.'
                        : 'Upgrade to Standard Pro (₹199) or Elite Pro (₹499) to unlock up to 4 portfolio photos.'}
                    </p>
                  </div>
                  {isProPaidActive ? (
                    (profile?.portfolioPhotos?.length || 0) < 4 && (
                    <label className="inline-flex items-center justify-center gap-1.5 py-2 px-3.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold cursor-pointer transition whitespace-nowrap self-start sm:self-auto">
                      {uploadingPortfolio ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
                      <span>{uploadingPortfolio ? 'Uploading...' : '+ Add Work Photo'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        disabled={uploadingPortfolio}
                        className="hidden"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file || !profile) return;
                          if ((profile.portfolioPhotos || []).length >= 4) {
                            alert('Maximum 4 portfolio work photos allowed.');
                            return;
                          }
                          setUploadingPortfolio(true);
                          try {
                            const url = await uploadProfessionalAvatar(file);
                            const nextPhotos = Array.from(new Set([...(profile.portfolioPhotos || []), url]));
                            await updateProfessionalProfile(profile.id, { portfolioPhotos: nextPhotos });
                            setProfile({ ...profile, portfolioPhotos: nextPhotos });
                          } catch (err: any) {
                            alert(err?.message || 'Failed to upload portfolio photo');
                          } finally {
                            setUploadingPortfolio(false);
                            e.target.value = '';
                          }
                        }}
                      />
                    </label>
                    )
                  ) : (
                    <button
                      type="button"
                      onClick={() => setActiveTab('plan')}
                      className="inline-flex items-center justify-center gap-1.5 py-2 px-3.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold cursor-pointer transition whitespace-nowrap self-start sm:self-auto"
                    >
                      <Lock className="w-3.5 h-3.5" />
                      <span>Unlock Portfolio</span>
                    </button>
                  )}
                </div>

                {profile?.portfolioPhotos && profile.portfolioPhotos.length > 0 ? (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {profile.portfolioPhotos.map((imgUrl, idx) => (
                      <div key={idx} className="relative group aspect-[4/3] rounded-xl overflow-hidden border border-slate-200 bg-white">
                        <img src={imgUrl} alt={`Work ${idx + 1}`} className="w-full h-full object-cover" />
                        <button
                          type="button"
                          onClick={async () => {
                            if (!profile) return;
                            const nextPhotos = (profile.portfolioPhotos || []).filter((_, i) => i !== idx);
                            await updateProfessionalProfile(profile.id, { portfolioPhotos: nextPhotos });
                            setProfile({ ...profile, portfolioPhotos: nextPhotos });
                          }}
                          className="absolute top-1.5 right-1.5 p-1 rounded-lg bg-rose-600 text-white opacity-90 hover:opacity-100 cursor-pointer"
                          title="Remove photo"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-400">No work portfolio photos uploaded yet.</p>
                )}
              </div>

              {/* Mon-Sun Working Hours Editor (Saved together with Save & Publish Updates) */}
              <div className="p-3.5 sm:p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                <WorkingHoursSelector
                  value={operatingHours}
                  onChange={(sched) => setOperatingHours(sched)}
                  title="Weekly Working Hours (Mon–Sun)"
                  subtitle="Choose 12-hour AM/PM timings or enable Open 24/7"
                  accent="teal"
                />
              </div>

              <button
                type="submit"
                disabled={saving}
                className="w-full sm:w-auto py-3 px-6 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-sm shadow-md transition-all active:scale-[0.99] disabled:opacity-50 cursor-pointer"
              >
                {saving ? 'Saving Changes...' : 'Save & Publish Updates'}
              </button>
            </form>
          </div>
        )}

        {/* Tab 3: Service Offers (Calendar Date Picker + Quick Discount Chips) */}
        {activeTab === 'offers' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-6 bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4">
              <h2 className="text-lg font-black text-slate-900">Post Special Service Offer</h2>
              {!isProPaidActive ? (
                <div className="p-5 rounded-2xl bg-amber-50 border border-amber-200 space-y-3">
                  <p className="text-xs font-bold text-amber-900">Upgrade to Standard Pro (₹199) or Elite Pro (₹499) to post Service Offers.</p>
                  <button onClick={() => setActiveTab('plan')} className="px-4 py-2 rounded-xl bg-amber-600 text-white font-bold text-xs cursor-pointer">View Plans →</button>
                </div>
              ) : (
                <form onSubmit={handleCreateProOffer} className="space-y-4">
                  {offerSuccess && (
                    <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-800">Offer published live!</div>
                  )}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Offer Headline *</label>
                    <input
                      type="text"
                      required
                      maxLength={100}
                      value={offerTitle}
                      onChange={(e) => setOfferTitle(e.target.value)}
                      placeholder="e.g. Free AC Inspection"
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:border-teal-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Discount Tag *</label>
                    <input
                      type="text"
                      required
                      maxLength={40}
                      value={discountTag}
                      onChange={(e) => setDiscountTag(e.target.value)}
                      placeholder="e.g. FREE VISIT or 20% OFF"
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:border-teal-600"
                    />
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {PRO_DISCOUNT_CHIPS.map((chip) => (
                        <button
                          key={chip}
                          type="button"
                          onClick={() => setDiscountTag(chip)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
                            discountTag === chip ? 'bg-teal-600 text-white border-teal-600' : 'bg-teal-50 text-teal-700 border-teal-200'
                          }`}
                        >
                          {chip}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Offer Price (Optional)</label>
                    <input
                      type="text"
                      maxLength={30}
                      value={offerPrice}
                      onChange={(e) => setOfferPrice(e.target.value)}
                      placeholder="e.g. ₹299 (leave blank if not applicable)"
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:border-teal-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Offer Expiry Date (Calendar) *</label>
                    <div className="flex gap-2 mb-2">
                      {[7, 15, 30].map((d) => {
                        const targetDate = getProISTIsoDateDaysFromNow(d);
                        const isSelected = validUntilDateStr === targetDate;
                        return (
                          <button
                            key={d}
                            type="button"
                            onClick={() => setValidUntilDateStr(targetDate)}
                            className={`flex-1 py-1.5 rounded-lg border text-xs font-bold cursor-pointer transition ${
                              isSelected
                                ? 'bg-teal-600 text-white border-teal-600 shadow-xs'
                                : 'bg-slate-100 hover:bg-teal-50 text-slate-700 hover:text-teal-700 border-slate-200'
                            }`}
                          >
                            {d} Days
                          </button>
                        );
                      })}
                    </div>
                    <input
                      type="date"
                      required
                      min={getProISTIsoDateDaysFromNow(0)}
                      value={validUntilDateStr}
                      onChange={(e) => setValidUntilDateStr(e.target.value)}
                      className="w-full min-w-0 max-w-full appearance-none px-4 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:border-teal-600"
                    />
                    {validUntilDateStr && <p className="text-[11px] font-bold text-teal-700 mt-1">{formatProDateLabel(validUntilDateStr)}</p>}
                  </div>
                  <label className="flex items-center justify-center gap-2 w-full py-2.5 px-4 rounded-xl border-2 border-dashed border-slate-200 text-xs font-bold text-slate-600 cursor-pointer overflow-hidden">
                    <Upload className="w-4 h-4 text-teal-600 shrink-0" />
                    <span className="truncate min-w-0">{offerBannerFile ? offerBannerFile.name : 'Upload Offer Photo (Optional)'}</span>
                    <input type="file" accept="image/*" onChange={(e) => setOfferBannerFile(e.target.files?.[0] || null)} className="hidden" />
                  </label>
                  <button type="submit" disabled={savingOffer} className="w-full py-3 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-sm cursor-pointer disabled:opacity-50">
                    {savingOffer ? 'Publishing...' : 'Publish Service Offer'}
                  </button>
                </form>
              )}
            </div>
            <div className="lg:col-span-6 bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-black text-slate-900">Your Active Offers ({myOffers.length})</h3>
                <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 text-[11px] font-bold">Manage All ({myOffers.length})</span>
              </div>
              {myOffers.length === 0 ? (
                <p className="text-xs text-slate-500 py-8 text-center">No active offers yet.</p>
              ) : (
                <div className="space-y-3">
                  {myOffers.map((o) => (
                    <div key={o.id} className="p-4 rounded-2xl border border-slate-200 flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="px-2 py-0.5 rounded-full bg-teal-100 text-teal-800 text-[10px] font-black">{o.discountText}</span>
                          {o.offerPrice && <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-black">{o.offerPrice}</span>}
                        </div>
                        <p className="font-bold text-sm text-slate-900 break-words">{o.title_en}</p>
                        <p className="text-[11px] text-slate-500">{o.validUntil}</p>
                      </div>
                      <button onClick={() => handleDeleteProOffer(o.id)} className="p-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 cursor-pointer shrink-0" title="Delete Offer">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Tab 4: Local Market Items (15 Standard Pro / 50 Elite Pro) */}
        {activeTab === 'products' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-black text-slate-900">Post in Local Market</h2>
                <span className="text-xs font-bold text-teal-700 bg-teal-50 px-2.5 py-1 rounded-full">{myProducts.length} / {proBazaarLimit}</span>
              </div>
              {!isProPaidActive ? (
                <div className="p-5 rounded-2xl bg-amber-50 border border-amber-200 space-y-3">
                  <p className="text-xs font-bold text-amber-900">Upgrade to Standard Pro (15 items) or Elite Pro (50 items) to post items in Local Market.</p>
                  <button onClick={() => setActiveTab('plan')} className="px-4 py-2 rounded-xl bg-amber-600 text-white font-bold text-xs cursor-pointer">View Plans →</button>
                </div>
              ) : (
                <form onSubmit={handleCreateProProduct} className="space-y-3">
                  <input type="text" required maxLength={80} value={prodTitle} onChange={(e) => setProdTitle(e.target.value)} placeholder="Item Name *" className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm" />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <input type="text" required maxLength={20} value={prodPrice} onChange={(e) => setProdPrice(e.target.value)} placeholder="Price (₹) *" className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm" />
                    <input type="text" required maxLength={50} value={prodCategory} onChange={(e) => setProdCategory(e.target.value)} placeholder="Category (e.g. AC Service, Photography) *" className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:border-teal-600" />
                  </div>
                  <label className="flex items-center justify-center gap-2 w-full py-2.5 px-4 rounded-xl border-2 border-dashed border-teal-200 text-xs font-bold text-teal-700 cursor-pointer overflow-hidden">
                    <Upload className="w-4 h-4 shrink-0" />
                    <span className="truncate min-w-0">{prodFile ? prodFile.name : 'Upload Photo'}</span>
                    <input type="file" accept="image/*" onChange={(e) => setProdFile(e.target.files?.[0] || null)} className="hidden" />
                  </label>
                  <textarea rows={2} maxLength={300} value={prodDesc} onChange={(e) => setProdDesc(e.target.value)} placeholder="Short item details..." className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm" />
                  <button type="submit" disabled={savingProd} className="w-full py-3 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-sm cursor-pointer disabled:opacity-50">
                    {savingProd ? 'Posting...' : '+ Post to Local Market'}
                  </button>
                </form>
              )}
            </div>
            <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200 p-4 sm:p-6 shadow-sm space-y-4">
              <h3 className="text-base font-black text-slate-900">Your Local Market ({myProducts.length})</h3>
              {myProducts.length === 0 ? (
                <p className="text-xs text-slate-500 py-8 text-center">No items listed yet.</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {myProducts.map((p) => {
                    const isSold = p.status === 'sold';
                    return (
                    <div key={p.id} className="p-3.5 rounded-2xl border border-slate-200 flex flex-col justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <p className="font-bold text-sm text-slate-900 truncate">{p.title_en}</p>
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${isSold ? 'bg-slate-100 text-slate-500' : 'bg-emerald-50 text-emerald-700'}`}>
                            {isSold ? 'SOLD' : 'ACTIVE'}
                          </span>
                        </div>
                        <p className="text-xs font-black text-teal-700 mt-0.5">{p.price}</p>
                      </div>
                      <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              const nextStatus = isSold ? 'active' : 'sold';
                              await updateDoc(doc(db, 'marketplace', p.id), { status: nextStatus });
                              setMyProducts((prev) => prev.map((x) => (x.id === p.id ? { ...x, status: nextStatus } : x)));
                            } catch {
                              alert('Failed to update item status.');
                            }
                          }}
                          className={`flex-1 sm:flex-none px-3 py-2 rounded-xl text-xs font-bold cursor-pointer ${
                            isSold ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100' : 'bg-amber-50 text-amber-700 hover:bg-amber-100'
                          }`}
                        >
                          {isSold ? 'Activate' : 'Mark Sold'}
                        </button>
                        <button onClick={() => handleDeleteProProduct(p.id)} className="p-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 cursor-pointer" title="Delete Item">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Tab 5: Subscription Plan */}
        {profile && activeTab === 'plan' && (
          <div className="bg-white rounded-3xl border border-slate-200 p-4 sm:p-8 shadow-sm space-y-5 sm:space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-black text-slate-900">Personal Profile Plan</h2>
              {profile?.planExpiresAt && (
                <span className={`px-3 py-1 rounded-xl text-xs font-bold border ${
                  isProExpired ? 'bg-rose-50 text-rose-700 border-rose-200' : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                }`}>
                  {isProExpired ? `Expired on ${formatProPlanExpiryDisplay(profile.planExpiresAt)}` : `Valid till ${formatProPlanExpiryDisplay(profile.planExpiresAt)}`}
                </span>
              )}
            </div>

            {isProExpired && (
              <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-900">
                <strong className="font-black">Plan Expired:</strong> Your previous paid plan has expired. Renew below to restore your Verified Pro badge, WhatsApp button, and Inquiry log.
              </div>
            )}

            {profile?.paymentStatus === 'unpaid' && (
              <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                <strong className="font-black">Profile Pending Activation:</strong> Complete your plan checkout below or contact Kurnool One support to activate your paid tier.
              </div>
            )}
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[
                {
                  id: 'pro_free' as const,
                  name: 'Free Basic',
                  price: '₹0',
                  desc: 'Basic professional listing in Kurnool directory (Call-only)',
                  active: !isProPaidActive && !isProExpired,
                },
                {
                  id: 'pro_standard' as const,
                  name: 'Standard Pro',
                  price: '₹199 / 6mo',
                  desc: 'Standard Pro badge, WhatsApp, live leads, 3 Offers & 15 Local Market items',
                  active: isProPaidActive && !isProElite,
                },
                {
                  id: 'pro_premium' as const,
                  name: 'Elite Pro',
                  price: '₹499 / yr',
                  desc: 'Gold Crown, Homepage spotlight, Unlimited Offers & 50 Local Market items',
                  active: isProElite,
                },
              ].map((tier) => (
                <div
                  key={tier.id}
                  className={`p-5 rounded-2xl border flex flex-col justify-between gap-4 transition-all ${
                    tier.active ? 'border-teal-600 bg-teal-50/40 ring-2 ring-teal-600/20' : 'border-slate-200 bg-white'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-black text-slate-900 uppercase tracking-wider">{tier.name}</span>
                      {tier.active && (
                        <span className="text-[10px] bg-teal-600 text-white font-bold px-2 py-0.5 rounded-full">
                          ACTIVE
                        </span>
                      )}
                    </div>
                    <div className="text-xl font-black text-slate-900 mb-1">{tier.price}</div>
                    <p className="text-xs text-slate-500 leading-relaxed">{tier.desc}</p>
                  </div>

                  {tier.id !== 'pro_free' && user && profile && (
                    <button
                      type="button"
                      disabled={upgradingPlan !== null}
                      onClick={() => {
                        setUpgradingPlan(tier.id);
                        launchCashfreeCheckout({
                          user,
                          planId: tier.id,
                          entityType: 'professional',
                          entityId: profile.id,
                          entityName: profile.fullName,
                          phone: profile.phone,
                          email: user.email || '',
                          onSuccess: () => {
                            setUpgradingPlan(null);
                            alert(`Upgrade to ${tier.name} successful!`);
                            window.location.reload();
                          },
                          onError: (msg) => {
                            setUpgradingPlan(null);
                            if (msg) alert(msg);
                          },
                          onDismiss: () => {
                            setUpgradingPlan(null);
                          },
                        });
                      }}
                      className="w-full py-2.5 px-4 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs transition cursor-pointer disabled:opacity-50"
                    >
                      {upgradingPlan === tier.id
                        ? 'Opening secure checkout...'
                        : tier.active
                        ? `Renew ${tier.name} (${tier.price})`
                        : `Upgrade to ${tier.name}`}
                    </button>
                  )}
                </div>
              ))}
            </div>

            {isProPaidActive && (
              <div className="p-4 rounded-2xl bg-teal-50 border border-teal-200 flex items-start gap-3">
                <ShieldCheck className="w-5 h-5 text-teal-600 shrink-0 mt-0.5" />
                <div className="text-xs text-teal-900">
                  <span className="font-bold">Pro Priority Badge Active: </span>
                  Your profile displays the verified pro badge, giving Kurnool clients confidence in your credentials.
                </div>
              </div>
            )}
            {profile && (
              <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div className="text-xs text-rose-900">
                  <span className="font-bold">Danger Zone: </span>
                  Permanently delete your professional profile from Kurnool One.
                </div>
                <button
                  onClick={handleDeleteProListing}
                  className="w-full sm:w-auto justify-center px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shrink-0 cursor-pointer flex items-center gap-1.5"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete Profile</span>
                </button>
              </div>
            )}
          </div>
        )}

        {showAllLeadsModal && (
          <div className="fixed inset-0 z-[70] bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4" onClick={() => setShowAllLeadsModal(false)}>
            <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[85vh] flex flex-col overflow-hidden shadow-2xl border border-slate-200" onClick={(e) => e.stopPropagation()}>
              <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-black text-slate-900">All Client Inquiries ({myLeads.length})</h3>
                  <p className="text-xs text-slate-500">Direct Call &amp; WhatsApp leads for {profile?.fullName}</p>
                </div>
                <button type="button" onClick={() => setShowAllLeadsModal(false)} className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer">Close</button>
              </div>
              <div className="p-5 overflow-y-auto divide-y divide-slate-100">
                {myLeads.length === 0 ? (
                  <p className="text-xs text-slate-500 text-center py-8">No inquiries recorded yet.</p>
                ) : (
                  myLeads.map((lead) => {
                    const leadName = lead.citizenName || lead.userName || 'Kurnool Client';
                    const leadPhone = lead.citizenPhone || lead.userPhone || '';
                    const cleanDigits = String(leadPhone).replace(/\D/g, '').slice(-10);
                    return (
                      <div key={lead.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                        <div>
                          <span className="font-bold text-slate-900">{leadName}</span>
                          <span className="ml-2 px-2 py-0.5 rounded-full bg-teal-50 text-teal-700 text-[10px] font-bold uppercase">{lead.actionType || 'inquiry'}</span>
                          {(lead.citizenArea || (lead as any).citizenGender) && (
                            <p className="text-[11px] text-slate-500 mt-0.5">{[lead.citizenArea, (lead as any).citizenGender].filter(Boolean).join(' • ')}</p>
                          )}
                        </div>
                        {leadPhone && (
                          <div className="flex items-center gap-2">
                            <a href={`tel:${leadPhone}`} className="px-3 py-1.5 rounded-xl bg-teal-600 text-white font-bold">Call</a>
                            {cleanDigits.length === 10 && (
                              <a href={`https://wa.me/91${cleanDigits}`} target="_blank" rel="noopener noreferrer" className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white font-bold">WhatsApp</a>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
                {leadsHasMore && (
                  <div className="pt-4 text-center">
                    <button
                      type="button"
                      onClick={handleLoadMoreLeads}
                      disabled={loadingMoreLeads}
                      className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-teal-50 text-teal-700 font-bold text-xs border border-slate-200 transition cursor-pointer disabled:opacity-50"
                    >
                      {loadingMoreLeads ? 'Loading more...' : 'Load More Leads'}
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
