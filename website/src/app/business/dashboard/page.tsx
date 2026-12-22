'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '@/config/firebase';
import {
  Building2,
  Eye,
  Phone,
  MessageCircle,
  Star,
  ShieldCheck,
  Crown,
  Edit3,
  Tag,
  CheckCircle2,
  Calendar,
  Clock,
  MapPin,
  Globe,
  Plus,
  Loader2,
  AlertCircle,
  ExternalLink,
  Sparkles,
  LogOut,
  ShoppingBag,
  Trash2,
  Upload,
  Lock,
} from 'lucide-react';
import {
  fetchMyBusinesses,
  updateBusinessProfile,
  createBusinessOffer,
  deleteBusinessOffer,
  fetchOffersByEntity,
  fetchMyLeadsPage,
  fetchMarketplaceByEntity,
  createMarketplaceItem,
  deleteMarketplaceItem,
  deleteBusiness,
  uploadBusinessLogo,
  uploadBusinessCover,
  uploadMediaFile,
  BusinessItem,
  OfferItem,
  LeadItem,
  MarketplaceItem,
} from '@/services/directoryService';
import { useAuth } from '@/context/AuthContext';
import { launchCashfreeCheckout } from '@/utils/webCashfree';
import WorkingHoursSelector, {
  DEFAULT_OPERATING_HOURS,
  OperatingHoursSchedule,
  normalizeSchedule,
  generateWorkingHoursSummary,
} from '@/components/WorkingHoursSelector';

const CANONICAL_AMENITIES = [
  'AC',
  'Wi-Fi',
  'UPI',
  'Cards',
  'Parking',
  'Home Delivery',
  'Wheelchair Accessible',
];

type PortalTab = 'analytics' | 'edit' | 'offers' | 'products' | 'plan';

const OFFER_DISCOUNT_CHIPS = [
  'FLAT 10% OFF',
  'FLAT 20% OFF',
  'FLAT 50% OFF',
  'BUY 1 GET 1 FREE',
  'UP TO 40% OFF',
  'FREE CONSULTATION',
  'FESTIVAL SPECIAL',
  '₹100 OFF ON ₹500+',
];

const BAZAAR_PRODUCT_CATEGORIES = [
  'Electronics',
  'Mobiles & Tablets',
  'Fashion & Lifestyle',
  'Furniture & Home',
  'Appliances',
  'Two-Wheelers',
  'Tools & Equipment',
  'Other',
];

function formatDateLabel(dateStr: string): string {
  if (!dateStr) return '';
  const d = new Date(`${dateStr}T23:59:59`);
  if (Number.isNaN(d.getTime())) return dateStr;
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `Valid till ${d.getDate()} ${months[d.getMonth()]}, ${d.getFullYear()}`;
}

function getISTIsoDateDaysFromNow(days: number): string {
  const istNow = new Date(Date.now() + 5.5 * 60 * 60 * 1000);
  istNow.setUTCDate(istNow.getUTCDate() + days);
  const y = istNow.getUTCFullYear();
  const m = String(istNow.getUTCMonth() + 1).padStart(2, '0');
  const day = String(istNow.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function formatPlanExpiryDisplay(raw?: string): string {
  if (!raw) return '';
  const d = new Date(/^\d{4}-\d{2}-\d{2}$/.test(raw.trim()) ? `${raw.trim()}T23:59:59+05:30` : raw);
  if (Number.isNaN(d.getTime())) return raw;
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export default function BusinessDashboardPage() {
  const router = useRouter();
  const { user, loading: authLoading, logout } = useAuth();
  const [activeTab, setActiveTab] = useState<PortalTab>('analytics');
  const [businesses, setBusinesses] = useState<BusinessItem[]>([]);
  const [selectedBiz, setSelectedBiz] = useState<BusinessItem | null>(null);
  const [loading, setLoading] = useState(true);

  // Edit form state
  const [phone, setPhone] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [timing, setTiming] = useState('');
  const [address, setAddress] = useState('');
  const [landmark, setLandmark] = useState('');
  const [website, setWebsite] = useState('');
  const [googleMapsUrl, setGoogleMapsUrl] = useState('');
  const [description, setDescription] = useState('');

  // Social media links
  const [facebook, setFacebook] = useState('');
  const [instagram, setInstagram] = useState('');
  const [youtube, setYoutube] = useState('');
  const [linkedin, setLinkedin] = useState('');

  // Operating hours Monday to Sunday
  const [operatingHours, setOperatingHours] = useState<OperatingHoursSchedule>(DEFAULT_OPERATING_HOURS);
  const [amenities, setAmenities] = useState<string[]>([]);

  const [savingProfile, setSavingProfile] = useState(false);
  const [profileSuccess, setProfileSuccess] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);

  // New offer form state
  const [offerTitle, setOfferTitle] = useState('');
  const [discountTag, setDiscountTag] = useState('FLAT 20% OFF');
  const [offerPrice, setOfferPrice] = useState('');
  const [validUntilDateStr, setValidUntilDateStr] = useState('');
  const [offerBannerFile, setOfferBannerFile] = useState<File | null>(null);
  const [savingOffer, setSavingOffer] = useState(false);
  const [upgradingPlan, setUpgradingPlan] = useState<string | null>(null);
  const [uploadingGallery, setUploadingGallery] = useState(false);
  const [offerSuccess, setOfferSuccess] = useState(false);
  const [myOffers, setMyOffers] = useState<OfferItem[]>([]);
  const [myLeads, setMyLeads] = useState<LeadItem[]>([]);
  const [leadsCursor, setLeadsCursor] = useState<any>(null);
  const [leadsHasMore, setLeadsHasMore] = useState(false);
  const [loadingMoreLeads, setLoadingMoreLeads] = useState(false);
  const [showAllLeadsModal, setShowAllLeadsModal] = useState(false);
  const [myProducts, setMyProducts] = useState<MarketplaceItem[]>([]);

  // Bazaar product form state
  const [prodTitle, setProdTitle] = useState('');
  const [prodPrice, setProdPrice] = useState('');
  const [prodCategory, setProdCategory] = useState('Electronics');
  const [prodDesc, setProdDesc] = useState('');
  const [prodFile, setProdFile] = useState<File | null>(null);
  const [savingProd, setSavingProd] = useState(false);
  const [leadsRefreshKey, setLeadsRefreshKey] = useState(0);

  const isBizExpired = selectedBiz?.planExpiresAt
    ? new Date(selectedBiz.planExpiresAt.includes('T') ? selectedBiz.planExpiresAt : `${selectedBiz.planExpiresAt}T23:59:59+05:30`).getTime() < Date.now()
    : false;
  const isBizFeatured = Boolean(
    selectedBiz && !isBizExpired && (
      selectedBiz.tier === 'featured' ||
      selectedBiz.tier === 'premium' ||
      selectedBiz.planId === 'yearly' ||
      selectedBiz.planId === 'premium' ||
      (selectedBiz.planId as string) === 'biz_premium'
    )
  );
  const isBizPaidActive = Boolean(
    selectedBiz && !isBizExpired && (
      isBizFeatured ||
      selectedBiz.tier === 'standard' ||
      selectedBiz.paymentStatus === 'paid' ||
      (selectedBiz.planId as string) === 'biz_standard'
    )
  );
  const bazaarProductLimit = isBizFeatured ? 50 : isBizPaidActive ? 15 : 0;

  useEffect(() => {
    if (selectedBiz?.id) {
      Promise.all([
        fetchOffersByEntity(selectedBiz.id),
        isBizPaidActive
          ? fetchMyLeadsPage(user?.uid, selectedBiz.id, 10, null)
          : Promise.resolve({ leads: [], lastDoc: null, hasMore: false }),
        fetchMarketplaceByEntity('businessId', selectedBiz.id),
      ]).then(([offs, leadsRes, prods]) => {
        setMyOffers(offs || []);
        setMyLeads(leadsRes.leads || []);
        setLeadsCursor(leadsRes.lastDoc);
        setLeadsHasMore(leadsRes.hasMore);
        setMyProducts(prods || []);
      }).catch(() => {});
    }
  }, [selectedBiz?.id, user?.uid, isBizPaidActive, leadsRefreshKey]);

  const handleLoadMoreLeads = async () => {
    if (!selectedBiz?.id || !user?.uid || !leadsCursor || loadingMoreLeads) return;
    setLoadingMoreLeads(true);
    try {
      const res = await fetchMyLeadsPage(user.uid, selectedBiz.id, 10, leadsCursor);
      setMyLeads((prev) => [...prev, ...res.leads]);
      setLeadsCursor(res.lastDoc);
      setLeadsHasMore(res.hasMore);
    } finally {
      setLoadingMoreLeads(false);
    }
  };

  useEffect(() => {
    if (user) {
      loadBusinesses(user.uid);
    } else if (!authLoading) {
      setLoading(false);
    }
  }, [user, authLoading]);

  const loadBusinesses = async (uid?: string) => {
    setLoading(true);
    try {
      const list = await fetchMyBusinesses(uid);
      setBusinesses(list);
      if (list.length > 0) {
        selectBusiness(list[0]);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleUploadLogo = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!selectedBiz || !e.target.files || !e.target.files[0]) return;
    const file = e.target.files[0];
    setUploadingLogo(true);
    try {
      const url = await uploadBusinessLogo(file);
      await updateBusinessProfile(selectedBiz.id, { logoUrl: url });
      setSelectedBiz(prev => (prev ? { ...prev, logoUrl: url } : null));
      setBusinesses(prev => prev.map(b => (b.id === selectedBiz.id ? { ...b, logoUrl: url } : b)));
      alert('Business Logo updated successfully!');
    } catch (err) {
      console.error(err);
      alert('Failed to upload business logo');
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleUploadCover = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!selectedBiz || !e.target.files || !e.target.files[0]) return;
    const file = e.target.files[0];
    setUploadingCover(true);
    try {
      const url = await uploadBusinessCover(file);
      await updateBusinessProfile(selectedBiz.id, { coverImage: url, bannerUrl: url });
      setSelectedBiz(prev => (prev ? { ...prev, coverImage: url, bannerUrl: url } : null));
      setBusinesses(prev => prev.map(b => (b.id === selectedBiz.id ? { ...b, coverImage: url, bannerUrl: url } : b)));
      alert('Business Cover Image updated successfully!');
    } catch (err) {
      console.error(err);
      alert('Failed to upload business cover image');
    } finally {
      setUploadingCover(false);
    }
  };

  const selectBusiness = (biz: BusinessItem) => {
    setSelectedBiz(biz);
    setPhone(biz.phone || '');
    setWhatsapp(biz.whatsapp || '');
    setTiming(biz.timing || '');
    setAddress(biz.address || '');
    setLandmark(biz.landmark || '');
    setWebsite(biz.website || '');
    setGoogleMapsUrl(biz.googleMapsUrl || '');
    setDescription(biz.description_en || '');
    setFacebook(biz.socialLinks?.facebook || '');
    setInstagram(biz.socialLinks?.instagram || '');
    setYoutube(biz.socialLinks?.youtube || '');
    setLinkedin(biz.socialLinks?.linkedin || '');
    setAmenities(Array.isArray(biz.amenities) ? biz.amenities : []);
    setOperatingHours(normalizeSchedule(biz.operatingHours as any));
    setProfileSuccess(false);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBiz || savingProfile) return;
    const cleanPhone = phone.replace(/\D/g, '').slice(-10);
    if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
      alert('Please enter a valid 10-digit Indian mobile number.');
      return;
    }
    if (!address.trim()) {
      alert('Please enter your business address.');
      return;
    }
    setSavingProfile(true);
    setProfileSuccess(false);
    try {
      let cleanWebsite = website.trim();
      if (cleanWebsite && !cleanWebsite.startsWith('http://') && !cleanWebsite.startsWith('https://')) {
        cleanWebsite = `https://${cleanWebsite}`;
      }
      const cleanWa = whatsapp.trim() ? whatsapp.replace(/\D/g, '').slice(-10) : cleanPhone;

      const computedTiming = generateWorkingHoursSummary(operatingHours);
      const updatedPatch: Partial<BusinessItem> = {
        phone: cleanPhone,
        whatsapp: cleanWa,
        timing: computedTiming,
        address: address.trim().slice(0, 300),
        landmark: landmark.trim().slice(0, 150),
        website: cleanWebsite,
        googleMapsUrl: googleMapsUrl.trim(),
        description_en: description.trim().slice(0, 2000),
        operatingHours: operatingHours as any,
        amenities,
        socialLinks: {
          facebook: facebook.trim(),
          instagram: instagram.trim(),
          youtube: youtube.trim(),
          linkedin: linkedin.trim(),
        },
      };
      await updateBusinessProfile(selectedBiz.id, updatedPatch);
      const nextBiz = { ...selectedBiz, ...updatedPatch } as BusinessItem;
      setSelectedBiz(nextBiz);
      setBusinesses((prev) => prev.map((b) => (b.id === nextBiz.id ? nextBiz : b)));
      setTiming(computedTiming);
      setProfileSuccess(true);
      setTimeout(() => setProfileSuccess(false), 4000);
    } catch (err) {
      console.error(err);
      alert('Failed to update business profile');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleCreateOffer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBiz || !offerTitle.trim()) return;
    if (!isBizPaidActive) {
      alert('Upgrade to Standard or Featured plan to publish City Offers.');
      return;
    }
    if (!isBizFeatured && myOffers.length >= 3) {
      alert('Standard plan allows up to 3 active offers. Delete an old offer or upgrade to Featured for unlimited offers.');
      return;
    }
    if (!validUntilDateStr) {
      alert('Please select an Offer Expiry Date using the Calendar or quick presets.');
      return;
    }
    setSavingOffer(true);
    setOfferSuccess(false);
    try {
      let bannerUrl = selectedBiz.coverImage || selectedBiz.images?.[0] || '';
      if (offerBannerFile) {
        bannerUrl = await uploadMediaFile(offerBannerFile, 'offers');
      }
      const expIso = new Date(`${validUntilDateStr}T23:59:59+05:30`).toISOString();
      await createBusinessOffer({
        businessId: selectedBiz.id,
        businessName: selectedBiz.name_en,
        ownerUid: user?.uid || '',
        title_en: offerTitle.trim(),
        description_en: `Exclusive offer from ${selectedBiz.name_en}. Call or visit to redeem.`,
        discountText: discountTag.trim(),
        offerPrice: offerPrice.trim() ? (offerPrice.trim().startsWith('₹') ? offerPrice.trim() : `₹${offerPrice.trim()}`) : '',
        validUntil: formatDateLabel(validUntilDateStr),
        expiresAt: expIso,
        bannerUrl,
        images: bannerUrl ? [bannerUrl] : [],
        phone: selectedBiz.phone,
        category: selectedBiz.categoryId,
      });
      setOfferTitle('');
      setOfferPrice('');
      setValidUntilDateStr('');
      setOfferBannerFile(null);
      setOfferSuccess(true);
      const refreshed = await fetchOffersByEntity(selectedBiz.id);
      setMyOffers(refreshed);
      setTimeout(() => setOfferSuccess(false), 4000);
    } catch (err) {
      console.error(err);
      alert('Failed to publish offer');
    } finally {
      setSavingOffer(false);
    }
  };

  const handleDeleteOffer = async (offerId: string) => {
    if (!confirm('Delete this offer?')) return;
    try {
      await deleteBusinessOffer(offerId);
      setMyOffers((prev) => prev.filter((o) => o.id !== offerId));
    } catch {
      alert('Failed to delete offer');
    }
  };

  const handleCreateBazaarProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBiz || !prodTitle.trim() || !prodPrice.trim()) return;
    if (!isBizPaidActive) {
      alert('Upgrade to Standard or Featured plan to list items in Local Market.');
      return;
    }
    if (myProducts.length >= bazaarProductLimit) {
      alert(`Plan limit reached (${bazaarProductLimit} products).`);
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
        sellerName: selectedBiz.name_en,
        sellerUid: user?.uid || '',
        sellerPhone: selectedBiz.phone,
        sellerWhatsapp: selectedBiz.whatsapp || selectedBiz.phone,
        area: selectedBiz.area || selectedBiz.address || 'Kurnool',
        condition: 'New / Store Item',
        postedDate: 'Just now',
        imageUrl,
        images: imageUrl ? [imageUrl] : [],
        description: prodDesc.trim() || `Sold by ${selectedBiz.name_en}, Kurnool.`,
        status: 'active',
        sourceType: 'business',
        businessId: selectedBiz.id,
        businessName: selectedBiz.name_en,
      });
      setProdTitle('');
      setProdPrice('');
      setProdDesc('');
      setProdFile(null);
      const refreshed = await fetchMarketplaceByEntity('businessId', selectedBiz.id);
      setMyProducts(refreshed);
    } catch {
      alert('Failed to post product');
    } finally {
      setSavingProd(false);
    }
  };

  const handleDeleteBazaarProduct = async (itemId: string) => {
    if (!confirm('Remove this item from Local Market?')) return;
    try {
      await deleteMarketplaceItem(itemId);
      setMyProducts((prev) => prev.filter((p) => p.id !== itemId));
    } catch {
      alert('Failed to remove product');
    }
  };

  const handleDeleteBusinessListing = async () => {
    if (!selectedBiz) return;
    if (!confirm(`Permanently delete "${selectedBiz.name_en}"? This cannot be undone.`)) return;
    try {
      await deleteBusiness(selectedBiz.id);
      const remaining = businesses.filter((b) => b.id !== selectedBiz.id);
      setBusinesses(remaining);
      setSelectedBiz(remaining[0] || null);
      alert('Business listing deleted.');
    } catch {
      alert('Failed to delete business.');
    }
  };

  // Auth Gate
  if (!user && !authLoading) {
    return (
      <div className="min-h-[80vh] flex items-center justify-center p-4 bg-slate-50">
        <div className="max-w-md w-full bg-white rounded-3xl p-8 border border-blue-100 shadow-xl text-center space-y-5">
          <div className="w-16 h-16 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto">
            <Building2 className="w-8 h-8" />
          </div>
          <div>
            <h2 className="text-2xl font-black text-slate-900 tracking-tight">Manage Business Access</h2>
            <p className="text-slate-600 text-sm mt-1">
              Please sign in with your business credentials to access your store analytics, inquiries, and settings.
            </p>
          </div>
          <div className="space-y-3 pt-2">
            <Link
              href="/business/login"
              className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm shadow-md transition-all"
            >
              Sign In to Business Portal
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
          <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
          <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Loading Merchant Dashboard...</p>
        </div>
      </div>
    );
  }

  if (businesses.length === 0) {
    return (
      <div className="min-h-[80vh] flex items-center justify-center p-4 bg-slate-50">
        <div className="max-w-md w-full bg-white rounded-3xl p-8 border border-slate-200/80 shadow-xl text-center space-y-5">
          <div className="w-16 h-16 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto">
            <Building2 className="w-8 h-8" />
          </div>
          <div>
            <h2 className="text-2xl font-black text-slate-900 tracking-tight">No Business Listing Found</h2>
            <p className="text-slate-600 text-xs sm:text-sm mt-1 leading-relaxed">
              You do not have any registered business under your account ({user?.email}) yet. Register your store today to get customer inquiries and phone calls!
            </p>
          </div>
          <div className="space-y-3 pt-2">
            <Link
              href="/register-business"
              className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm shadow-md transition-all"
            >
              <Plus className="w-4 h-4" />
              Register Your Business Now
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 py-5 sm:py-8 px-3 sm:px-6">
      <div className="max-w-7xl mx-auto space-y-4 sm:space-y-6">

        {/* Multi-Business Switcher Bar (Only shown when merchant owns > 1 business — App Parity) */}
        {businesses.length > 1 && (
          <div className="bg-blue-700 text-white rounded-3xl p-3.5 sm:p-5 shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 min-w-0">
              <span className="text-[11px] font-black uppercase tracking-wider text-blue-200 mr-1 whitespace-nowrap">
                My Businesses ({businesses.length}):
              </span>
              {businesses.map((b) => {
                const isSelected = selectedBiz?.id === b.id;
                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => selectBusiness(b)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer max-w-full truncate ${
                      isSelected
                        ? 'bg-white text-blue-800 shadow-sm'
                        : 'bg-blue-600/70 hover:bg-blue-600 text-blue-100 border border-blue-400/40'
                    }`}
                  >
                    {b.name_en}
                  </button>
                );
              })}
            </div>
            <Link
              href="/register-business"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs transition shrink-0 whitespace-nowrap self-start sm:self-auto"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Another Business</span>
            </Link>
          </div>
        )}

        {/* Top Header Card */}
        <div className="bg-white rounded-3xl p-4 sm:p-6 border border-slate-200/80 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-blue-600 text-white flex items-center justify-center font-black text-xl shadow-md shadow-blue-600/20 shrink-0">
              <Building2 className="w-6 h-6 sm:w-7 sm:h-7" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className={`text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full border shrink-0 ${
                  isBizExpired
                    ? 'text-rose-700 bg-rose-50 border-rose-200'
                    : isBizFeatured
                    ? 'text-amber-800 bg-amber-50 border-amber-200'
                    : isBizPaidActive
                    ? 'text-blue-700 bg-blue-50 border-blue-200'
                    : 'text-slate-600 bg-slate-100 border-slate-200'
                }`}>
                  {isBizExpired ? 'PLAN EXPIRED' : isBizFeatured ? 'FEATURED PLAN' : isBizPaidActive ? 'STANDARD PLAN' : 'FREE BASIC'}
                </span>
                <span className="text-[11px] text-slate-400 font-medium truncate max-w-[180px] sm:max-w-xs">{user?.email}</span>
              </div>
              <h1 className="text-lg sm:text-2xl font-black text-slate-900 tracking-tight mt-1 break-words">
                {selectedBiz?.name_en || 'Business Dashboard'}
              </h1>
              {selectedBiz?.address && (
                <p className="text-[11px] text-slate-500 truncate mt-0.5">{selectedBiz.address}</p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {selectedBiz?.planExpiresAt && (
              <span className={`px-3 py-1.5 rounded-xl text-xs font-bold border whitespace-nowrap ${
                isBizExpired
                  ? 'bg-rose-50 text-rose-700 border-rose-200'
                  : 'bg-emerald-50 text-emerald-700 border-emerald-200'
              }`}>
                {isBizExpired ? `Expired: ${formatPlanExpiryDisplay(selectedBiz.planExpiresAt)}` : `Valid till: ${formatPlanExpiryDisplay(selectedBiz.planExpiresAt)}`}
              </span>
            )}
            {businesses.length <= 1 && (
              <Link
                href="/register-business"
                className="inline-flex items-center gap-1.5 py-2 px-3 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-bold transition whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Branch</span>
              </Link>
            )}
            {selectedBiz && (
              <Link
                href={`/business/${selectedBiz.id}`}
                target="_blank"
                className="inline-flex items-center gap-1.5 py-2 px-3.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold transition-all whitespace-nowrap"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>View Public</span>
              </Link>
            )}
          </div>
        </div>

        {/* Mobile-First Wrapping Navigation Tabs (All 5 Tabs Visible Without Hidden Scroll) */}
        <div className="grid grid-cols-2 sm:flex sm:flex-wrap bg-white p-1.5 rounded-2xl border border-slate-200 shadow-sm gap-1.5">
          {[
            { id: 'analytics', label: 'Overview & Leads', icon: Eye },
            { id: 'edit', label: 'Storefront & Hours', icon: Edit3 },
            { id: 'offers', label: `Offers (${myOffers.length})`, icon: Tag },
            { id: 'products', label: `Local Market (${myProducts.length})`, icon: ShoppingBag },
            { id: 'plan', label: 'Plan & Verification', icon: Crown },
          ].map((tab, idx) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center justify-center sm:justify-start gap-1.5 sm:gap-2 px-3 sm:px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                idx === 4 ? 'col-span-2 sm:col-span-1' : ''
              } ${activeTab === tab.id
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
            >
              <tab.icon className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
              <span className="truncate">{tab.label}</span>
            </button>
          ))}
        </div>

        {/* Tab 1: Analytics & Overview */}
        {activeTab === 'analytics' && (
          <div className="space-y-4 sm:space-y-6">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              <div className="bg-white p-3.5 sm:p-5 rounded-2xl border border-slate-200/80 shadow-sm">
                <div className="flex items-center justify-between text-slate-500 mb-1.5">
                  <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider truncate">Impressions</span>
                  <Eye className="w-4 h-4 text-blue-600 shrink-0" />
                </div>
                <div className="text-xl sm:text-2xl font-black text-slate-900">{selectedBiz?.viewCount || 0}</div>
                <p className="text-[10px] sm:text-[11px] text-slate-500 font-medium mt-0.5">Directory views</p>
              </div>

              <div className="bg-white p-3.5 sm:p-5 rounded-2xl border border-slate-200/80 shadow-sm">
                <div className="flex items-center justify-between text-slate-500 mb-1.5">
                  <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider truncate">Calls</span>
                  <Phone className="w-4 h-4 text-emerald-600 shrink-0" />
                </div>
                <div className="text-xl sm:text-2xl font-black text-slate-900">{selectedBiz?.callCount || 0}</div>
                <p className="text-[10px] sm:text-[11px] text-slate-500 font-medium mt-0.5">Direct call taps</p>
              </div>

              <div className="bg-white p-3.5 sm:p-5 rounded-2xl border border-slate-200/80 shadow-sm">
                <div className="flex items-center justify-between text-slate-500 mb-1.5">
                  <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider truncate">WhatsApp</span>
                  <MessageCircle className="w-4 h-4 text-teal-600 shrink-0" />
                </div>
                <div className="text-xl sm:text-2xl font-black text-slate-900">{selectedBiz?.whatsappCount || 0}</div>
                <p className="text-[10px] sm:text-[11px] text-slate-500 font-medium mt-0.5">Chats started</p>
              </div>

              <div className="bg-white p-3.5 sm:p-5 rounded-2xl border border-slate-200/80 shadow-sm">
                <div className="flex items-center justify-between text-slate-500 mb-1.5">
                  <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider truncate">Rating</span>
                  <Star className="w-4 h-4 text-amber-500 fill-amber-500 shrink-0" />
                </div>
                <div className="text-xl sm:text-2xl font-black text-slate-900 flex items-baseline gap-1">
                  {selectedBiz?.ratingCount ? Number(selectedBiz.ratingAvg || 0).toFixed(1) : '—'}
                  <span className="text-[10px] sm:text-xs font-medium text-slate-400">({selectedBiz?.ratingCount || 0})</span>
                </div>
                <p className={`text-[10px] sm:text-[11px] font-semibold mt-0.5 ${(selectedBiz?.ratingCount || 0) > 0 ? 'text-emerald-600' : 'text-slate-400'}`}>
                  {(selectedBiz?.ratingCount || 0) > 0 ? 'Customer reviews' : 'No reviews yet'}
                </p>
              </div>
            </div>

            {/* Quick Manage Hub (Consistent Manage All Shortcuts Across Dashboard) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-black text-slate-900 truncate">Active Offers ({myOffers.length})</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">Post or remove deals</p>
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
                  <p className="text-[11px] text-slate-500 mt-0.5">Mark sold or edit stock</p>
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
                  <p className="text-xs font-black text-slate-900 truncate">Gallery ({(selectedBiz?.images || selectedBiz?.galleryUrls || []).length}/10)</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">Storefront &amp; hours</p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('edit')}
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
                  onClick={() => (isBizPaidActive ? setShowAllLeadsModal(true) : setActiveTab('plan'))}
                  className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer transition"
                >
                  Manage All →
                </button>
              </div>
            </div>

            {/* Customer Leads (Strictly Gated to Active Paid Plans) */}
            <div className="bg-white rounded-3xl border border-slate-200 p-4 sm:p-6 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-base font-black text-slate-900">Inquiries ({myLeads.length})</h3>
                <div className="flex items-center gap-2">
                  {isBizPaidActive && myLeads.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setShowAllLeadsModal(true)}
                      className="px-3 py-1 rounded-full bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-bold transition cursor-pointer"
                    >
                      Manage All →
                    </button>
                  )}
                  {isBizPaidActive && selectedBiz && (
                    <button
                      type="button"
                      onClick={() => setLeadsRefreshKey((k) => k + 1)}
                      className="px-2.5 py-1 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold transition cursor-pointer"
                    >
                      Refresh
                    </button>
                  )}
                  <span className={`text-[11px] font-black px-2.5 py-1 rounded-full whitespace-nowrap shrink-0 ${isBizPaidActive ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-amber-50 text-amber-700 border border-amber-200'}`}>
                    {isBizPaidActive ? 'ACTIVE PAID' : 'LOCKED (FREE PLAN)'}
                  </span>
                </div>
              </div>

              {!isBizPaidActive ? (
                <div className="p-4 sm:p-5 rounded-2xl bg-amber-50/70 border border-amber-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <Lock className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                    <div className="text-xs text-amber-900">
                      <p className="font-bold">Upgrade to Standard (₹399) or Featured (₹999) to unlock your Call &amp; WhatsApp Inquiry Log</p>
                      <p className="text-amber-800 mt-0.5">See real-time Call &amp; WhatsApp inquiries from Kurnool customers.</p>
                    </div>
                  </div>
                  <button
                    onClick={() => setActiveTab('plan')}
                    className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs shrink-0 cursor-pointer"
                  >
                    View Plans →
                  </button>
                </div>
              ) : myLeads.length === 0 ? (
                <p className="text-xs text-slate-500 py-4 text-center">No inquiries recorded yet. Inquiries appear automatically when citizens tap Call or WhatsApp.</p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {myLeads.map((lead) => {
                      const leadName = lead.citizenName || lead.userName || 'Kurnool Citizen';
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
                                : 'bg-blue-50 text-blue-700 border border-blue-200'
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
                                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs whitespace-nowrap"
                                >
                                  <Phone className="w-3.5 h-3.5" />
                                  <span>{leadPhone}</span>
                                </a>
                                {cleanDigits.length === 10 && (
                                  <a
                                    href={`https://wa.me/91${cleanDigits}?text=${encodeURIComponent(`Hi ${leadName}, thank you for contacting ${selectedBiz?.name_en || 'us'} on Kurnool One!`)}`}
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
                        className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-blue-50 text-blue-700 font-bold text-xs border border-slate-200 transition cursor-pointer disabled:opacity-50"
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

        {/* Tab 2: Storefront Details & Monday to Sunday Operating Hours */}
        {activeTab === 'edit' && (
          <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm">
            <h2 className="text-lg font-black text-slate-900 mb-6">Storefront Details & Operating Hours</h2>

            {profileSuccess && (
              <div className="mb-6 p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center gap-3 text-xs font-bold text-emerald-800">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                Business details and operating hours updated successfully!
              </div>
            )}

            <div className="mb-8 p-6 rounded-2xl bg-slate-50 border border-slate-200 space-y-5">
              <h3 className="text-sm font-black uppercase tracking-wider text-slate-900 flex items-center gap-2">
                <Building2 className="w-4 h-4 text-blue-600" />
                Business Visual Branding (Logo & Cover Image)
              </h3>
              <p className="text-xs text-slate-500">
                Upload your official Business Logo and high-resolution Storefront Cover Image to stand out in the directory.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2">
                {/* 1. Business Logo */}
                <div className="bg-white p-4 rounded-2xl border border-slate-200 space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                      Business Logo (Square 1:1)
                    </label>
                    {uploadingLogo && <Loader2 className="w-3.5 h-3.5 text-blue-600 animate-spin" />}
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="w-20 h-20 rounded-2xl overflow-hidden bg-slate-100 border border-slate-200 shrink-0 flex items-center justify-center">
                      {selectedBiz?.logoUrl ? (
                        <img src={selectedBiz.logoUrl} alt="Logo" className="w-full h-full object-cover" />
                      ) : (
                        <Building2 className="w-8 h-8 text-slate-400" />
                      )}
                    </div>
                    <div className="space-y-2">
                      <label className="inline-block py-2 px-3.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer transition shadow-xs">
                        Change Logo
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleUploadLogo}
                          disabled={uploadingLogo}
                          className="hidden"
                        />
                      </label>
                      <p className="text-[10px] text-slate-400">PNG or JPG, Recommended 500x500px</p>
                    </div>
                  </div>
                </div>

                {/* 2. Cover Image */}
                <div className="bg-white p-4 rounded-2xl border border-slate-200 space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                      Storefront Cover (16:9 Landscape)
                    </label>
                    {uploadingCover && <Loader2 className="w-3.5 h-3.5 text-blue-600 animate-spin" />}
                  </div>
                  <div className="space-y-2">
                    <div className="w-full h-24 rounded-2xl overflow-hidden bg-slate-100 border border-slate-200 flex items-center justify-center">
                      {selectedBiz?.coverImage || selectedBiz?.bannerUrl ? (
                        <img
                          src={selectedBiz.coverImage || selectedBiz.bannerUrl}
                          alt="Cover"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <Building2 className="w-8 h-8 text-slate-400" />
                      )}
                    </div>
                    <label className="inline-block py-2 px-3.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer transition shadow-xs">
                      Change Cover Image
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleUploadCover}
                        disabled={uploadingCover}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>
              </div>

              {/* Multi-Photo Store Gallery Uploader (Paid Plan Gate + 10-Photo Cap — App Parity) */}
              <div className="pt-4 border-t border-slate-100 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                      Store Photo Gallery ({(selectedBiz?.images || selectedBiz?.galleryUrls || []).length}/10)
                    </h4>
                    <p className="text-[11px] text-slate-500">
                      {isBizPaidActive
                        ? 'Upload up to 10 photos of your shop, products, or menu.'
                        : 'Upgrade to Standard (₹399) or Featured (₹999) to unlock up to 10 gallery photos.'}
                    </p>
                  </div>
                  {isBizPaidActive ? (
                    (selectedBiz?.images || selectedBiz?.galleryUrls || []).length < 10 && (
                    <label className="inline-flex items-center justify-center gap-1.5 py-2 px-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer transition whitespace-nowrap self-start sm:self-auto">
                      {uploadingGallery ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
                      <span>{uploadingGallery ? 'Uploading...' : '+ Add Photo'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        disabled={uploadingGallery}
                        className="hidden"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file || !selectedBiz) return;
                          const existingImgs = selectedBiz.images || selectedBiz.galleryUrls || [];
                          if (existingImgs.length >= 10) {
                            alert('Maximum 10 store gallery photos allowed.');
                            return;
                          }
                          setUploadingGallery(true);
                          try {
                            const url = await uploadBusinessCover(file);
                            const nextImages = Array.from(new Set([...existingImgs, url]));
                            await updateBusinessProfile(selectedBiz.id, { images: nextImages, galleryUrls: nextImages });
                            const nextBiz = { ...selectedBiz, images: nextImages, galleryUrls: nextImages };
                            setSelectedBiz(nextBiz);
                            setBusinesses((prev) => prev.map((b) => (b.id === nextBiz.id ? nextBiz : b)));
                          } catch (err: any) {
                            alert(err?.message || 'Failed to upload gallery photo');
                          } finally {
                            setUploadingGallery(false);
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
                      <span>Unlock Gallery</span>
                    </button>
                  )}
                </div>

                {(selectedBiz?.images || selectedBiz?.galleryUrls || []).length > 0 ? (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {(selectedBiz?.images || selectedBiz?.galleryUrls || []).map((imgUrl, idx) => (
                      <div key={idx} className="relative group aspect-[4/3] rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
                        <img src={imgUrl} alt={`Gallery ${idx + 1}`} className="w-full h-full object-cover" />
                        <button
                          type="button"
                          onClick={async () => {
                            if (!selectedBiz) return;
                            const existingImgs = selectedBiz.images || selectedBiz.galleryUrls || [];
                            const nextImages = existingImgs.filter((_, i) => i !== idx);
                            await updateBusinessProfile(selectedBiz.id, { images: nextImages, galleryUrls: nextImages });
                            const nextBiz = { ...selectedBiz, images: nextImages, galleryUrls: nextImages };
                            setSelectedBiz(nextBiz);
                            setBusinesses((prev) => prev.map((b) => (b.id === nextBiz.id ? nextBiz : b)));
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
                  <p className="text-xs text-slate-400">No gallery photos added yet.</p>
                )}
              </div>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Customer Phone Number *
                  </label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none"
                    placeholder="9848012345"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    WhatsApp Orders Number
                  </label>
                  <input
                    type="text"
                    value={whatsapp}
                    onChange={(e) => setWhatsapp(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none"
                    placeholder="9848012345"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Full Address (Street / Area / Kurnool) *
                  </label>
                  <input
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none"
                    placeholder="Near Old Bus Stand, Kurnool"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Landmark
                  </label>
                  <input
                    type="text"
                    value={landmark}
                    onChange={(e) => setLandmark(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none"
                    placeholder="Opposite State Bank"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Website URL (Optional)
                  </label>
                  <input
                    type="text"
                    value={website}
                    onChange={(e) => setWebsite(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none"
                    placeholder="https://mybusiness.com"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Google Maps Share Link
                  </label>
                  <input
                    type="text"
                    value={googleMapsUrl}
                    onChange={(e) => setGoogleMapsUrl(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none"
                    placeholder="https://maps.app.goo.gl/..."
                  />
                </div>
              </div>

              {/* Operating Hours Monday to Sunday (Unified 12-Hour Dropdown + 24/7) */}
              <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200">
                <WorkingHoursSelector
                  value={operatingHours}
                  onChange={(sched, sum) => {
                    setOperatingHours(sched);
                    setTiming(sum);
                  }}
                  title="Operating Hours (Monday – Sunday)"
                  subtitle="Specify opening and closing timings or enable Open 24/7 so visitors know when your shop is open."
                  accent="blue"
                />
              </div>

              {/* Canonical Amenities Checkboxes */}
              <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                <h3 className="text-xs font-black uppercase tracking-wider text-slate-900">
                  Store Amenities &amp; Features
                </h3>
                <div className="flex flex-wrap gap-2">
                  {CANONICAL_AMENITIES.map((item) => {
                    const checked = amenities.includes(item);
                    return (
                      <button
                        key={item}
                        type="button"
                        onClick={() =>
                          setAmenities((prev) =>
                            prev.includes(item) ? prev.filter((a) => a !== item) : [...prev, item]
                          )
                        }
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                          checked
                            ? 'bg-blue-50 border-blue-600 text-blue-800'
                            : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        {checked ? '✓ ' : '+ '}
                        {item}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Social Media & Channels (All Optional) */}
              <div className="p-4 sm:p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-xs font-black uppercase tracking-wider text-slate-800 flex items-center gap-2">
                    <Globe className="w-4 h-4 text-blue-600" />
                    Social Media &amp; Links
                  </h3>
                  <span className="text-[11px] font-semibold text-slate-500 bg-white px-2.5 py-0.5 rounded-full border border-slate-200">
                    All Optional
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Facebook Page <span className="text-slate-400 font-normal">(Optional)</span>
                    </label>
                    <input
                      type="text"
                      value={facebook}
                      onChange={(e) => setFacebook(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none"
                      placeholder="https://facebook.com/yourbusiness"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Instagram Handle / URL <span className="text-slate-400 font-normal">(Optional)</span>
                    </label>
                    <input
                      type="text"
                      value={instagram}
                      onChange={(e) => setInstagram(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none"
                      placeholder="https://instagram.com/yourbusiness"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      YouTube Channel <span className="text-slate-400 font-normal">(Optional)</span>
                    </label>
                    <input
                      type="text"
                      value={youtube}
                      onChange={(e) => setYoutube(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none"
                      placeholder="https://youtube.com/@yourbusiness"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      LinkedIn Page <span className="text-slate-400 font-normal">(Optional)</span>
                    </label>
                    <input
                      type="text"
                      value={linkedin}
                      onChange={(e) => setLinkedin(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none"
                      placeholder="https://linkedin.com/company/yourbusiness"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  About Business / Products Description
                </label>
                <textarea
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none"
                  placeholder="Describe your specialties, services, and offers..."
                />
              </div>

              <button
                type="submit"
                disabled={savingProfile}
                className="w-full sm:w-auto py-3 px-6 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm shadow-md transition-all active:scale-[0.99] disabled:opacity-50 cursor-pointer"
              >
                {savingProfile ? 'Saving Changes...' : 'Save & Publish Updates'}
              </button>
            </form>
          </div>
        )}

        {/* Tab 3: Offers & Deals (Paid-Plan Gated + Calendar Date Picker + Quick Chips) */}
        {activeTab === 'offers' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-6 bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4">
              <h2 className="text-lg font-black text-slate-900">Post an Offer</h2>
              <p className="text-xs text-slate-500">
                Your offers appear live on the Kurnool One City Offers page across both mobile app & website.
              </p>

              {!isBizPaidActive ? (
                <div className="p-5 rounded-2xl bg-amber-50 border border-amber-200 space-y-3">
                  <div className="flex items-center gap-2 text-amber-900 font-bold text-sm">
                    <Lock className="w-4 h-4 text-amber-600" />
                    <span>Paid Plan Required</span>
                  </div>
                  <p className="text-xs text-amber-800">
                    Free Basic listings cannot publish City Offers. Upgrade to Standard (₹399 / 6mo) or Featured (₹999 / 1yr) to post offers.
                  </p>
                  <button
                    onClick={() => setActiveTab('plan')}
                    className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs cursor-pointer"
                  >
                    Upgrade Plan →
                  </button>
                </div>
              ) : (
                <>
                  {offerSuccess && (
                    <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-800 flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      Offer published live on Kurnool One!
                    </div>
                  )}

                  <form onSubmit={handleCreateOffer} className="space-y-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                        Offer Headline *
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={100}
                        value={offerTitle}
                        onChange={(e) => setOfferTitle(e.target.value)}
                        placeholder="e.g. 20% OFF on all Family Dining Orders"
                        className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                        Discount Tag *
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={40}
                        value={discountTag}
                        onChange={(e) => setDiscountTag(e.target.value)}
                        placeholder="FLAT 20% OFF"
                        className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none"
                      />
                      {/* Quick Discount Suggestion Chips immediately under Discount Tag */}
                      <div className="flex flex-wrap gap-1.5 mt-2">
                        {OFFER_DISCOUNT_CHIPS.map((chip) => (
                          <button
                            key={chip}
                            type="button"
                            onClick={() => setDiscountTag(chip)}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition cursor-pointer ${
                              discountTag === chip
                                ? 'bg-blue-600 text-white border-blue-600'
                                : 'bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100'
                            }`}
                          >
                            {chip}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                        Offer Price (Optional)
                      </label>
                      <input
                        type="text"
                        maxLength={30}
                        value={offerPrice}
                        onChange={(e) => setOfferPrice(e.target.value)}
                        placeholder="e.g. ₹499 (leave blank if not applicable)"
                        className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                        Offer Expiry Date (Calendar) *
                      </label>
                      <div className="flex gap-2 mb-2">
                        {[7, 15, 30].map((d) => {
                          const targetDate = getISTIsoDateDaysFromNow(d);
                          const isSelected = validUntilDateStr === targetDate;
                          return (
                            <button
                              key={d}
                              type="button"
                              onClick={() => setValidUntilDateStr(targetDate)}
                              className={`flex-1 py-1.5 rounded-lg border text-xs font-bold cursor-pointer transition ${
                                isSelected
                                  ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                                  : 'bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-700 border-slate-200'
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
                        min={getISTIsoDateDaysFromNow(0)}
                        value={validUntilDateStr}
                        onChange={(e) => setValidUntilDateStr(e.target.value)}
                        className="w-full min-w-0 max-w-full appearance-none px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none"
                      />
                      {validUntilDateStr && (
                        <p className="text-[11px] font-bold text-blue-600 mt-1">{formatDateLabel(validUntilDateStr)}</p>
                      )}
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                        Offer Banner Photo (Optional)
                      </label>
                      <label className="flex items-center justify-center gap-2 w-full py-2.5 px-4 rounded-xl border-2 border-dashed border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer overflow-hidden">
                        <Upload className="w-4 h-4 text-blue-600 shrink-0" />
                        <span className="truncate min-w-0">{offerBannerFile ? offerBannerFile.name : 'Upload Offer Image'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => setOfferBannerFile(e.target.files?.[0] || null)}
                          className="hidden"
                        />
                      </label>
                    </div>

                    <button
                      type="submit"
                      disabled={savingOffer}
                      className="w-full py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow-md transition-all disabled:opacity-50 cursor-pointer"
                    >
                      {savingOffer ? 'Publishing...' : 'Publish Offer Live'}
                    </button>
                  </form>
                </>
              )}
            </div>

            {/* Active Offers List */}
            <div className="lg:col-span-6 bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-black text-slate-900">Your Active Offers ({myOffers.length})</h3>
                <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 text-[11px] font-bold">Manage All ({myOffers.length})</span>
              </div>
              {myOffers.length === 0 ? (
                <p className="text-xs text-slate-500 py-8 text-center">No active offers published yet.</p>
              ) : (
                <div className="space-y-3">
                  {myOffers.map((o) => (
                    <div key={o.id} className="p-4 rounded-2xl border border-slate-200 flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-black">{o.discountText}</span>
                          {o.offerPrice && <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-black">{o.offerPrice}</span>}
                        </div>
                        <p className="font-bold text-sm text-slate-900 break-words">{o.title_en}</p>
                        <p className="text-[11px] text-slate-500">{o.validUntil}</p>
                      </div>
                      <button
                        onClick={() => handleDeleteOffer(o.id)}
                        className="p-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 cursor-pointer shrink-0"
                        title="Delete Offer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Tab 4: Local Market Products (15 Standard / 50 Featured) */}
        {activeTab === 'products' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-black text-slate-900">Post in Local Market</h2>
                <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">
                  {myProducts.length} / {bazaarProductLimit}
                </span>
              </div>

              {!isBizPaidActive ? (
                <div className="p-5 rounded-2xl bg-amber-50 border border-amber-200 space-y-3">
                  <p className="text-xs font-bold text-amber-900">Upgrade to Standard (15 items) or Featured (50 items) to post items in Local Market.</p>
                  <button
                    onClick={() => setActiveTab('plan')}
                    className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs cursor-pointer"
                  >
                    View Plans →
                  </button>
                </div>
              ) : (
                <form onSubmit={handleCreateBazaarProduct} className="space-y-3">
                  <input
                    type="text"
                    required
                    maxLength={80}
                    value={prodTitle}
                    onChange={(e) => setProdTitle(e.target.value)}
                    placeholder="Product Name *"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:border-emerald-600"
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <input
                      type="text"
                      required
                      maxLength={20}
                      value={prodPrice}
                      onChange={(e) => setProdPrice(e.target.value)}
                      placeholder="Price (₹) *"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:border-emerald-600"
                    />
                    <input type="text" required maxLength={50} value={prodCategory} onChange={(e) => setProdCategory(e.target.value)} placeholder="Category (e.g. Sarees, Mobiles, Cakes) *" className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:border-emerald-600" />
                  </div>
                  <label className="flex items-center justify-center gap-2 w-full py-2.5 px-4 rounded-xl border-2 border-dashed border-emerald-200 text-xs font-bold text-emerald-700 cursor-pointer hover:bg-emerald-50 overflow-hidden">
                    <Upload className="w-4 h-4 shrink-0" />
                    <span className="truncate min-w-0">{prodFile ? prodFile.name : 'Upload Product Photo'}</span>
                    <input type="file" accept="image/*" onChange={(e) => setProdFile(e.target.files?.[0] || null)} className="hidden" />
                  </label>
                  <textarea
                    rows={2}
                    maxLength={300}
                    value={prodDesc}
                    onChange={(e) => setProdDesc(e.target.value)}
                    placeholder="Short product details..."
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm outline-none focus:border-emerald-600"
                  />
                  <button
                    type="submit"
                    disabled={savingProd}
                    className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm cursor-pointer disabled:opacity-50"
                  >
                    {savingProd ? 'Posting...' : '+ Post to Local Market'}
                  </button>
                </form>
              )}
            </div>

            <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200 p-4 sm:p-6 shadow-sm space-y-4">
              <h3 className="text-base font-black text-slate-900">Your Local Market ({myProducts.length})</h3>
              {myProducts.length === 0 ? (
                <p className="text-xs text-slate-500 py-8 text-center">No products posted yet.</p>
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
                        <p className="text-xs font-black text-emerald-700 mt-0.5">{p.price}</p>
                        <p className="text-[11px] text-slate-400 truncate">{p.category}</p>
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
                              alert('Failed to update product status.');
                            }
                          }}
                          className={`flex-1 sm:flex-none px-3 py-2 rounded-xl text-xs font-bold cursor-pointer ${
                            isSold ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100' : 'bg-amber-50 text-amber-700 hover:bg-amber-100'
                          }`}
                        >
                          {isSold ? 'Activate' : 'Mark Sold'}
                        </button>
                        <button
                          onClick={() => handleDeleteBazaarProduct(p.id)}
                          className="p-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 cursor-pointer"
                          title="Delete Product"
                        >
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

        {/* Tab 4: Plan & Verification */}
        {activeTab === 'plan' && (
          <div className="bg-white rounded-3xl border border-slate-200 p-4 sm:p-8 shadow-sm space-y-5 sm:space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-black text-slate-900">Listing Plan &amp; Verification Badge</h2>
              {selectedBiz?.planExpiresAt && (
                <span className={`px-3 py-1 rounded-xl text-xs font-bold border ${
                  isBizExpired ? 'bg-rose-50 text-rose-700 border-rose-200' : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                }`}>
                  {isBizExpired ? `Expired on ${formatPlanExpiryDisplay(selectedBiz.planExpiresAt)}` : `Valid till ${formatPlanExpiryDisplay(selectedBiz.planExpiresAt)}`}
                </span>
              )}
            </div>

            {isBizExpired && (
              <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-900">
                <strong className="font-black">Plan Expired:</strong> Your previous paid plan has expired. Renew below to restore your Verified badge, WhatsApp button, and Inquiry log.
              </div>
            )}

            {selectedBiz?.paymentStatus === 'unpaid' && (
              <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                <strong className="font-black">Listing Pending Activation:</strong> Complete your plan checkout below or contact Kurnool One support to activate your paid tier.
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[
                {
                  id: 'biz_free' as const,
                  name: 'Free Basic',
                  price: '₹0',
                  desc: 'Basic store listing on Kurnool One directory (Call-only)',
                  active: !isBizPaidActive && !isBizExpired,
                },
                {
                  id: 'biz_standard' as const,
                  name: 'Standard',
                  price: '₹399 / 6mo',
                  desc: 'Blue Tick badge, WhatsApp, Live Leads, 3 Offers & 15 Local Market items',
                  active: isBizPaidActive && !isBizFeatured,
                },
                {
                  id: 'biz_premium' as const,
                  name: 'Featured',
                  price: '₹999 / yr',
                  desc: 'Top #1 Homepage spotlight, Unlimited Offers & 50 Local Market items',
                  active: isBizFeatured,
                },
              ].map((tier) => (
                <div
                  key={tier.id}
                  className={`p-5 rounded-2xl border flex flex-col justify-between gap-4 transition-all ${tier.active ? 'border-blue-600 bg-blue-50/40 ring-2 ring-blue-600/20' : 'border-slate-200 bg-white'
                    }`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-black text-slate-900 uppercase tracking-wider">{tier.name}</span>
                      {tier.active && (
                        <span className="text-[10px] bg-blue-600 text-white font-bold px-2 py-0.5 rounded-full">
                          ACTIVE
                        </span>
                      )}
                    </div>
                    <div className="text-xl font-black text-slate-900 mb-1">{tier.price}</div>
                    <p className="text-xs text-slate-500 leading-relaxed">{tier.desc}</p>
                  </div>

                  {tier.id !== 'biz_free' && user && selectedBiz && (
                    <button
                      type="button"
                      disabled={upgradingPlan !== null}
                      onClick={() => {
                        setUpgradingPlan(tier.id);
                        launchCashfreeCheckout({
                          user,
                          planId: tier.id,
                          entityType: 'business',
                          entityId: selectedBiz.id,
                          entityName: selectedBiz.name_en,
                          phone: selectedBiz.phone,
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
                      className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs transition cursor-pointer disabled:opacity-50"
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

            {isBizPaidActive && (
              <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-start gap-3">
                <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <div className="text-xs text-emerald-900">
                  <span className="font-bold">Business Priority Badge Active: </span>
                  Your store displays an official verified badge on Kurnool One, building customer trust.
                </div>
              </div>
            )}
            <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div className="text-xs text-rose-900">
                <span className="font-bold">Danger Zone: </span>
                Permanently delete this business listing from Kurnool One.
              </div>
              <button
                onClick={handleDeleteBusinessListing}
                className="w-full sm:w-auto justify-center px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shrink-0 cursor-pointer flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete Business</span>
              </button>
            </div>
          </div>
        )}

        {showAllLeadsModal && (
          <div className="fixed inset-0 z-[70] bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4" onClick={() => setShowAllLeadsModal(false)}>
            <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[85vh] flex flex-col overflow-hidden shadow-2xl border border-slate-200" onClick={(e) => e.stopPropagation()}>
              <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-black text-slate-900">All Customer Inquiries ({myLeads.length})</h3>
                  <p className="text-xs text-slate-500">Direct Call &amp; WhatsApp leads for {selectedBiz?.name_en}</p>
                </div>
                <button type="button" onClick={() => setShowAllLeadsModal(false)} className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer">Close</button>
              </div>
              <div className="p-5 overflow-y-auto divide-y divide-slate-100">
                {myLeads.length === 0 ? (
                  <p className="text-xs text-slate-500 text-center py-8">No inquiries recorded yet.</p>
                ) : (
                  myLeads.map((lead) => {
                    const leadName = lead.citizenName || lead.userName || 'Kurnool Citizen';
                    const leadPhone = lead.citizenPhone || lead.userPhone || '';
                    const cleanDigits = String(leadPhone).replace(/\D/g, '').slice(-10);
                    return (
                      <div key={lead.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                        <div>
                          <span className="font-bold text-slate-900">{leadName}</span>
                          <span className="ml-2 px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 text-[10px] font-bold uppercase">{lead.actionType || 'inquiry'}</span>
                          {(lead.citizenArea || (lead as any).citizenGender) && (
                            <p className="text-[11px] text-slate-500 mt-0.5">{[lead.citizenArea, (lead as any).citizenGender].filter(Boolean).join(' • ')}</p>
                          )}
                        </div>
                        {leadPhone && (
                          <div className="flex items-center gap-2">
                            <a href={`tel:${leadPhone}`} className="px-3 py-1.5 rounded-xl bg-blue-600 text-white font-bold">Call</a>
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
                      className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-blue-50 text-blue-700 font-bold text-xs border border-slate-200 transition cursor-pointer disabled:opacity-50"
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
