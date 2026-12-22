'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import {
  Tag,
  Phone,
  Clock,
  Sparkles,
  ShoppingBag,
  PlusCircle,
  MapPin,
  MessageCircle,
  CheckCircle2,
  X,
  Search,
  Share2,
  ExternalLink,
  Upload,
  Loader2,
  Eye,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  Flag,
  Trash2,
  RefreshCw,
  Flame,
  Building2,
  Briefcase,
} from 'lucide-react';
import {
  fetchOffers,
  fetchMarketplaceItems,
  createMarketplaceItem,
  updateMarketplaceItem,
  deleteMarketplaceItem,
  uploadMediaFile,
  trackItemView,
  submitContentReport,
  OfferItem,
  MarketplaceItem,
} from '@/services/directoryService';
import { useLanguage } from '@/context/LanguageContext';
import { useAuth } from '@/context/AuthContext';
import AppInstallModal from '@/components/AppInstallModal';
import { getISTDateString } from '@/utils/workingHoursHelper';

const MARKET_FILTER_CATEGORIES = [
  { id: 'all', label_en: 'All Items', label_te: 'అన్నీ' },
  { id: 'Two-Wheelers', label_en: '🏍️ Two-Wheelers', label_te: '🏍️ బైక్స్ & స్కూటర్లు' },
  { id: 'Mobiles & Tablets', label_en: '📱 Mobiles', label_te: '📱 మొబైల్స్' },
  { id: 'Electronics', label_en: '💻 Electronics', label_te: '💻 ఎలక్ట్రానిక్స్' },
  { id: 'Home Appliances', label_en: '📺 Appliances', label_te: '📺 గృహోపకరణాలు' },
  { id: 'Properties & Plots', label_en: '🏠 Properties', label_te: '🏠 ఇళ్ళు & ప్లాట్లు' },
  { id: 'Furniture', label_en: '🛋️ Furniture', label_te: '🛋️ ఫర్నిచర్' },
  { id: 'Others', label_en: '🛠️ Tools & Others', label_te: '🛠️ టూల్స్ & ఇతరాలు' },
];

const POST_CATEGORIES = [
  'Two-Wheelers',
  'Mobiles & Tablets',
  'Electronics',
  'Home Appliances',
  'Properties & Plots',
  'Furniture',
  'Others',
];

const CONDITION_OPTIONS = [
  'Brand New',
  'Like New',
  'Good Condition',
  'Used / Pre-owned',
];

function formatWaNumber(raw?: string): string {
  const d = (raw || '').replace(/[^0-9]/g, '');
  if (!d) return '';
  return d.startsWith('91') && d.length > 10 ? d : `91${d.slice(-10)}`;
}

function formatViewCount(count?: number): string {
  if (!count || count <= 0) return '0';
  if (count >= 1000000) return `${(count / 1000000).toFixed(1)}M`;
  if (count >= 1000) return `${(count / 1000).toFixed(1)}k`;
  return String(count);
}

function isOfferExpired(offer: OfferItem): boolean {
  if ((offer as any).isExpired === true) return true;
  const raw = offer.expiresAt || offer.validUntil;
  if (!raw || typeof raw !== 'string') return false;
  const trimmed = raw.trim();
  const ts = /^\d{4}-\d{2}-\d{2}$/.test(trimmed)
    ? new Date(`${trimmed}T23:59:59+05:30`).getTime()
    : new Date(trimmed).getTime();
  return !Number.isNaN(ts) && ts < Date.now();
}

function getOfferPhotos(offer: OfferItem): string[] {
  return Array.from(
    new Set(
      [...(offer.images || []), offer.bannerUrl].filter(
        (u): u is string => typeof u === 'string' && u.trim().length > 0
      )
    )
  );
}

function getMarketPhotos(item: MarketplaceItem): string[] {
  return Array.from(
    new Set(
      [...(item.images || []), item.imageUrl].filter(
        (u): u is string => typeof u === 'string' && u.trim().length > 0
      )
    )
  );
}

function isProOffer(offer: OfferItem): boolean {
  return (
    (offer as any).sourceType === 'professional' ||
    (offer.description_en || '').toLowerCase().includes('service offer by')
  );
}

export default function OffersPage() {
  const { language, t } = useLanguage();
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<'deals' | 'market'>('deals');

  const [offers, setOffers] = useState<OfferItem[]>([]);
  const [marketItems, setMarketItems] = useState<MarketplaceItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters & "View More" pagination (cost-efficient explicit load)
  const [dealSearchQuery, setDealSearchQuery] = useState('');
  const [bazaarCategory, setBazaarCategory] = useState('all');
  const [sellerTypeFilter, setSellerTypeFilter] = useState<'all' | 'business' | 'professional' | 'user'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [dealsVisible, setDealsVisible] = useState(18);
  const [bazaarVisible, setBazaarVisible] = useState(18);

  // Detail Modals & Photo Indexes
  const [selectedOffer, setSelectedOffer] = useState<OfferItem | null>(null);
  const [offerPhotoIdx, setOfferPhotoIdx] = useState(0);
  const [selectedItem, setSelectedItem] = useState<MarketplaceItem | null>(null);
  const [itemPhotoIdx, setItemPhotoIdx] = useState(0);

  // Post Offer Chooser Modal
  const [postOfferModalOpen, setPostOfferModalOpen] = useState(false);

  // Sell an Item Modal (up to 5 photos + Condition)
  const [postModalOpen, setPostModalOpen] = useState(false);
  const [postTitle, setPostTitle] = useState('');
  const [postCategory, setPostCategory] = useState('Two-Wheelers');
  const [postPrice, setPostPrice] = useState('');
  const [postCondition, setPostCondition] = useState('Good Condition');
  const [postArea, setPostArea] = useState('');
  const [postPhone, setPostPhone] = useState('');
  const [postWhatsapp, setPostWhatsapp] = useState('');
  const [postDesc, setPostDesc] = useState('');
  const [postFiles, setPostFiles] = useState<File[]>([]);
  const [postPreviews, setPostPreviews] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [postSuccess, setPostSuccess] = useState(false);

  // Report Modal
  const [reportTarget, setReportTarget] = useState<{
    id: string;
    title: string;
    type: 'deal' | 'marketplace';
  } | null>(null);
  const [reportReason, setReportReason] = useState('Expired deal or refused offer discount');
  const [reportDetails, setReportDetails] = useState('');
  const [reporting, setReporting] = useState(false);
  const [reportDone, setReportDone] = useState(false);
  const [appInstallModal, setAppInstallModal] = useState<{ open: boolean; action: string }>({
    open: false,
    action: '',
  });

  const [loadedTabs, setLoadedTabs] = useState<{ deals: boolean; market: boolean }>({
    deals: false,
    market: false,
  });

  // Sync ?tab=market / ?tab=bazaar / ?tab=marketplace & ?item=<id> on mount and navigation
  useEffect(() => {
    const syncFromUrl = () => {
      if (typeof window === 'undefined') return;
      const params = new URLSearchParams(window.location.search);
      const tabParam = (params.get('tab') || '').toLowerCase();
      if (tabParam === 'bazaar' || tabParam === 'marketplace' || tabParam === 'market') {
        setActiveTab('market');
      } else if (tabParam === 'deals' || tabParam === 'offers') {
        setActiveTab('deals');
      }
    };
    syncFromUrl();
    window.addEventListener('popstate', syncFromUrl);
    return () => window.removeEventListener('popstate', syncFromUrl);
  }, []);

  useEffect(() => {
    loadData(false);
  }, [activeTab]);

  const loadData = async (force = false) => {
    if (!force && loadedTabs[activeTab]) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      if (activeTab === 'deals') {
        const data = await fetchOffers();
        setOffers(data || []);
        setLoadedTabs((prev) => ({ ...prev, deals: true }));
      } else {
        const data = await fetchMarketplaceItems();
        setMarketItems((data || []).filter((i) => i.status !== 'suspended'));
        setLoadedTabs((prev) => ({ ...prev, market: true }));
      }
    } catch (err) {
      console.error(err);
      if (activeTab === 'deals') setOffers([]);
      else setMarketItems([]);
    } finally {
      setLoading(false);
    }
  };

  const filteredOffers = useMemo(() => {
    const q = dealSearchQuery.trim().toLowerCase();
    if (!q) return offers;
    return offers.filter(
      (o) =>
        (o.title_en || '').toLowerCase().includes(q) ||
        (o.businessName || '').toLowerCase().includes(q) ||
        (o.discountText || '').toLowerCase().includes(q) ||
        (o.category || '').toLowerCase().includes(q) ||
        (o.description_en || '').toLowerCase().includes(q)
    );
  }, [offers, dealSearchQuery]);

  const filteredBazaarItems = useMemo(() => {
    const knownMainCats = [
      'two-wheelers',
      'mobiles & tablets',
      'electronics',
      'home appliances',
      'properties & plots',
      'furniture',
    ];
    return marketItems.filter((item) => {
      const itemCat = (item.category || '').toLowerCase();
      const selCat = bazaarCategory.toLowerCase();
      const catOk =
        bazaarCategory === 'all' ||
        itemCat === selCat ||
        (bazaarCategory === 'Furniture' && itemCat.includes('furniture')) ||
        (bazaarCategory === 'Home Appliances' && itemCat.includes('appliance')) ||
        (bazaarCategory === 'Electronics' && (itemCat.includes('electronic') || itemCat.includes('gadget'))) ||
        (bazaarCategory === 'Others' &&
          !knownMainCats.some((k) => itemCat === k || itemCat.includes(k.split(' ')[0])));

      const sellerOk =
        sellerTypeFilter === 'all' ||
        (sellerTypeFilter === 'business' && (item.sourceType === 'business' || Boolean((item as any).businessName))) ||
        (sellerTypeFilter === 'professional' &&
          (item.sourceType === 'professional' || Boolean((item as any).proName || (item as any).professionalName))) ||
        (sellerTypeFilter === 'user' &&
          (!item.sourceType || item.sourceType === 'user') &&
          !(item as any).businessName &&
          !(item as any).proName &&
          !(item as any).professionalName);

      const q = searchQuery.trim().toLowerCase();
      const qOk =
        !q ||
        (item.title_en || '').toLowerCase().includes(q) ||
        (item.description || '').toLowerCase().includes(q) ||
        (item.area || '').toLowerCase().includes(q) ||
        (item.sellerName || '').toLowerCase().includes(q);

      return catOk && sellerOk && qOk;
    });
  }, [marketItems, bazaarCategory, sellerTypeFilter, searchQuery]);

  const handleOpenOffer = (offer: OfferItem) => {
    setOfferPhotoIdx(0);
    setSelectedOffer(offer);
    if (offer.id) {
      trackItemView('promotions', offer.id);
      setOffers((prev) =>
        prev.map((o) => (o.id === offer.id ? { ...o, viewCount: (o.viewCount || 0) + 1 } : o))
      );
    }
  };

  const handleOpenItem = (item: MarketplaceItem) => {
    setItemPhotoIdx(0);
    setSelectedItem(item);
    if (item.id) {
      trackItemView('marketplace', item.id);
      setMarketItems((prev) =>
        prev.map((m) => (m.id === item.id ? { ...m, viewCount: (m.viewCount || 0) + 1 } : m))
      );
    }
  };

  const handleToggleSold = async (item: MarketplaceItem) => {
    const newStatus: 'active' | 'sold' = item.status === 'sold' ? 'active' : 'sold';
    try {
      await updateMarketplaceItem(item.id, { status: newStatus });
      setMarketItems((prev) => prev.map((m) => (m.id === item.id ? { ...m, status: newStatus } : m)));
      setSelectedItem((prev) => (prev && prev.id === item.id ? { ...prev, status: newStatus } : prev));
    } catch {
      alert('Failed to update item status. Please try again.');
    }
  };

  const handleDeleteItem = async (item: MarketplaceItem) => {
    if (!confirm('Are you sure you want to delete this listing from Local Market?')) return;
    try {
      await deleteMarketplaceItem(item.id);
      setMarketItems((prev) => prev.filter((m) => m.id !== item.id));
      setSelectedItem(null);
    } catch {
      alert('Failed to delete item. Please try again.');
    }
  };

  const handleOpenSellModal = () => {
    if (!user) {
      window.location.href = `/login?returnUrl=${encodeURIComponent('/offers?tab=bazaar')}`;
      return;
    }
    if (!postPhone && user.phoneNumber) {
      setPostPhone(user.phoneNumber.replace(/\D/g, '').slice(-10));
    }
    setPostModalOpen(true);
  };

  const handleFilesChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const incoming = Array.from(e.target.files || []);
    if (incoming.length === 0) return;
    const remainingSlots = Math.max(0, 5 - postFiles.length);
    const chosen = incoming.slice(0, remainingSlots);
    setPostFiles((prev) => [...prev, ...chosen]);
    setPostPreviews((prev) => [...prev, ...chosen.map((f) => URL.createObjectURL(f))]);
    e.target.value = '';
  };

  const handleRemovePhoto = (idx: number) => {
    setPostFiles((prev) => prev.filter((_, i) => i !== idx));
    setPostPreviews((prev) => prev.filter((_, i) => i !== idx));
  };

  const handlePostItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    if (!user) {
      window.location.href = `/login?returnUrl=${encodeURIComponent('/offers?tab=bazaar')}`;
      return;
    }
    if (!postTitle.trim() || !postPrice.trim() || !postArea.trim() || !postPhone.trim()) {
      alert(
        t(
          'Please fill in Title, Price, Area, and Contact Phone.',
          'దయచేసి శీర్షిక, ధర, ప్రాంతం మరియు ఫోన్ నంబర్‌ను నమోదు చేయండి.'
        )
      );
      return;
    }
    const cleanPriceDigits = postPrice.replace(/[^0-9.]/g, '');
    const numericPrice = Number(cleanPriceDigits);
    if (!cleanPriceDigits || !Number.isFinite(numericPrice) || numericPrice <= 0) {
      alert(
        t(
          'Please enter a valid numeric price (e.g. 15000).',
          'దయచేసి సరైన సంఖ్యా ధరను నమోదు చేయండి (ఉదా: 15000).'
        )
      );
      return;
    }
    const cleanPhone = postPhone.replace(/\D/g, '').slice(-10);
    if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
      alert(
        t(
          'Please enter a valid 10-digit mobile number.',
          'దయచేసి సరైన 10 అంకెల మొబైల్ నంబర్‌ను నమోదు చేయండి.'
        )
      );
      return;
    }

    setSubmitting(true);
    try {
      const uploadedUrls: string[] = [];
      for (const file of postFiles) {
        const url = await uploadMediaFile(file, 'marketplace');
        if (url) uploadedUrls.push(url);
      }

      await createMarketplaceItem({
        title_en: postTitle.trim(),
        title_te: postTitle.trim(),
        price: postPrice.trim().startsWith('₹') ? postPrice.trim() : `₹${postPrice.trim()}`,
        category: postCategory,
        sellerName: user.displayName || 'Citizen Seller',
        sellerUid: user.uid,
        sourceType: 'user',
        sellerPhone: cleanPhone,
        sellerWhatsapp: postWhatsapp.trim() ? postWhatsapp.replace(/\D/g, '').slice(-10) : cleanPhone,
        area: postArea.trim(),
        condition: postCondition,
        postedDate: 'Just now',
        imageUrl: uploadedUrls[0] || '',
        images: uploadedUrls,
        description: postDesc.trim() || 'Item listed in Local Market.',
        status: 'active',
      });

      setPostSuccess(true);
      setTimeout(() => {
        setPostSuccess(false);
        setPostModalOpen(false);
        setPostTitle('');
        setPostPrice('');
        setPostArea('');
        setPostPhone('');
        setPostWhatsapp('');
        setPostDesc('');
        setPostCondition('Good Condition');
        setPostFiles([]);
        setPostPreviews([]);
        loadData(true);
      }, 1200);
    } catch (err) {
      console.error(err);
      alert(t('Failed to post item. Please try again.', 'పోస్ట్ చేయడం విఫలమైంది. దయచేసి మళ్ళీ ప్రయత్నించండి.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportTarget) return;
    setReporting(true);
    try {
      await submitContentReport({
        targetId: reportTarget.id,
        targetTitle: reportTarget.title,
        reportType: reportTarget.type,
        reason: reportReason,
        details: reportDetails.trim(),
        reporterUid: user?.uid || 'guest',
        reporterPhone: user?.phoneNumber || '',
      });
      setReportDone(true);
      setReportDetails('');
      setTimeout(() => {
        setReportDone(false);
        setReportTarget(null);
      }, 1600);
    } catch {
      alert('Could not submit report. Please try again.');
    } finally {
      setReporting(false);
    }
  };

  const handleShare = async (title: string, text: string) => {
    const url = typeof window !== 'undefined' ? window.location.href : 'https://kurnoolone.com/offers';
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({ title, text, url });
        return;
      } catch {}
    }
    try {
      await navigator.clipboard.writeText(`${title}\n${text}\n${url}`);
      alert(t('Link copied to clipboard!', 'లింక్ కాపీ చేయబడింది!'));
    } catch {}
  };

  return (
    <div className="min-h-screen bg-slate-100 py-8 sm:py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-8 space-y-8">
        {/* Top Banner */}
        <div
          className={`relative overflow-hidden text-white rounded-3xl p-8 sm:p-10 shadow-xl transition-colors ${
            activeTab === 'deals'
              ? 'bg-gradient-to-r from-rose-600 via-orange-600 to-amber-600'
              : 'bg-gradient-to-r from-emerald-700 via-teal-600 to-emerald-800'
          }`}
        >
          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="max-w-2xl space-y-3">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/20 backdrop-blur-md text-white text-xs font-bold uppercase tracking-wider">
                <Sparkles className="w-4 h-4 text-amber-200" />
                <span>{t('Local Offers & Local Market', 'స్థానిక ఆఫర్లు & లోకల్ మార్కెట్')}</span>
              </div>

              <h1 className="text-3xl sm:text-4xl font-black text-white leading-tight">
                {activeTab === 'deals'
                  ? t('Local Deals & Store Offers', 'స్థానిక డీల్స్ & షాప్ ఆఫర్లు')
                  : t('Local Market', 'లోకల్ మార్కెట్')}
              </h1>

              <p className="text-white/90 text-sm sm:text-base leading-relaxed">
                {activeTab === 'deals'
                  ? t(
                      'Exclusive discounts and special offers from local businesses and professionals in Kurnool.',
                      'కర్నూలు వ్యాపారాలు మరియు నిపుణుల నుండి ప్రత్యేక తగ్గింపులు మరియు ఆఫర్లు.'
                    )
                  : t(
                      'Free community listings posted by Kurnool residents. Meet in person — Kurnool One does not sell these items or hold any item price.',
                      'కర్నూలు ప్రజలు మరియు స్థానిక దుకాణాలతో నేరుగా వస్తువులను కొనండి & అమ్మండి.'
                    )}
              </p>
            </div>

            <div className="shrink-0">
              {activeTab === 'deals' ? (
                <button
                  type="button"
                  onClick={() => setPostOfferModalOpen(true)}
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-white text-rose-700 hover:bg-rose-50 font-black text-sm shadow-lg transition cursor-pointer"
                >
                  <Flame className="w-4 h-4 text-rose-600" />
                  <span>{t('+ Post Offer', '+ ఆఫర్ పోస్ట్')}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() =>
                    setAppInstallModal({
                      open: true,
                      action: 'sell items for free with up to 5 photos in Local Market',
                    })
                  }
                  className="inline-flex items-center gap-2 px-5 sm:px-6 py-3 rounded-2xl bg-white text-emerald-800 hover:bg-emerald-50 font-black text-xs sm:text-sm shadow-lg transition cursor-pointer"
                >
                  <PlusCircle className="w-4 h-4 text-emerald-700" />
                  <span>{t('+ Sell an Item (Free)', '+ వస్తువు అమ్మండి (ఉచితం)')}</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* 2-Tab Navigator */}
        <div className="flex items-center justify-center">
          <div className="inline-flex max-w-full overflow-x-auto no-scrollbar p-1.5 rounded-2xl bg-white border border-slate-200 shadow-sm gap-1.5">
            <button
              type="button"
              onClick={() => setActiveTab('deals')}
              className={`flex items-center gap-1.5 sm:gap-2 px-3.5 sm:px-6 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold transition cursor-pointer whitespace-nowrap shrink-0 ${
                activeTab === 'deals'
                  ? 'bg-rose-600 text-white shadow-md'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <Flame className="w-4 h-4 shrink-0" />
              <span>{t('Hot Deals & Offers', 'హాట్ డీల్స్ & ఆఫర్లు')}</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('market')}
              className={`flex items-center gap-1.5 sm:gap-2 px-3.5 sm:px-6 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold transition cursor-pointer whitespace-nowrap shrink-0 ${
                activeTab === 'market'
                  ? 'bg-emerald-600 text-white shadow-md'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <ShoppingBag className="w-4 h-4 shrink-0" />
              <span>{t('Local Market', 'లోకల్ మార్కెట్')}</span>
            </button>
          </div>
        </div>

        {/* Loading */}
        {loading ? (
          <div className="py-16 flex justify-center">
            <Loader2
              className={`w-8 h-8 animate-spin ${
                activeTab === 'deals' ? 'text-rose-600' : 'text-emerald-600'
              }`}
            />
          </div>
        ) : activeTab === 'deals' ? (
          /* ─── TAB 1: HOT DEALS & OFFERS ─── */
          <div className="space-y-6">
            {/* Search Bar */}
            <div className="bg-white p-3.5 sm:p-4 rounded-2xl border border-slate-200 shadow-xs">
              <div className="relative w-full">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={dealSearchQuery}
                  onChange={(e) => setDealSearchQuery(e.target.value)}
                  placeholder={t(
                    'Search any shop, service, or discount...',
                    'ఏదైనా దుకాణం, సేవ లేదా డిస్కౌంట్ శోధించండి...'
                  )}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-base sm:text-sm font-medium outline-none focus:border-rose-500 focus:bg-white"
                />
              </div>
            </div>

            {/* Prominent Merchant Hot Deals Disclaimer (Always Visible Above Grid) */}
            <div className="bg-amber-50 rounded-2xl border border-amber-200 p-3.5 sm:p-4 flex items-start gap-3 shadow-xs">
              <ShieldCheck className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <p className="text-xs text-amber-950 leading-relaxed">
                <strong>Merchant Hot Deals Disclaimer:</strong> Discounts, pricing, and availability are set directly by respective local stores and professionals. Please confirm offer terms directly before purchase.
              </p>
            </div>

            {filteredOffers.length === 0 ? (
              <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center space-y-2">
                <Tag className="w-10 h-10 text-rose-500 mx-auto" />
                <h3 className="text-lg font-black text-slate-900">
                  {t('No Active Offers Today', 'ప్రస్తుతం ఆఫర్లు లేవు')}
                </h3>
                <p className="text-xs text-slate-500">
                  {t(
                    'Local shops and professionals post exclusive discounts here. Check back soon!',
                    'త్వరలో కొత్త ఆఫర్లు ఇక్కడ అందుబాటులో ఉంటాయి.'
                  )}
                </p>
              </div>
            ) : (
              <>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredOffers.slice(0, dealsVisible).map((offer) => {
                  const photos = getOfferPhotos(offer);
                  const expired = isOfferExpired(offer);
                  return (
                    <div
                      key={offer.id}
                      onClick={() => handleOpenOffer(offer)}
                      className={`relative bg-white rounded-3xl border overflow-hidden shadow-xs transition flex flex-col justify-between cursor-pointer group ${
                        expired
                          ? 'border-slate-300 grayscale-[35%]'
                          : 'border-slate-200 hover:shadow-xl hover:border-rose-300'
                      }`}
                    >
                      <div>
                        <div className="h-44 bg-slate-100 overflow-hidden relative">
                          {photos.length > 0 ? (
                            <img
                              src={photos[0]}
                              alt={offer.title_en}
                              className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                            />
                          ) : (
                            <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-rose-50 to-amber-50 text-rose-500 pt-8 pb-3 px-4">
                              <Tag className="w-10 h-10 mb-1.5" />
                              <span className="text-[11px] font-bold text-rose-700/80 text-center line-clamp-1">
                                {offer.businessName}
                              </span>
                            </div>
                          )}
                          {(offer.discountText || offer.offerPrice) && (
                            <div className="absolute top-3 inset-x-3 flex items-start justify-between gap-2 pointer-events-none">
                              {offer.discountText ? (
                                <span className="bg-rose-600 text-white text-[11px] font-black px-3 py-1 rounded-full uppercase shadow max-w-[65%] truncate">
                                  {offer.discountText}
                                </span>
                              ) : <span />}
                              {offer.offerPrice && (
                                <span className="bg-emerald-600 text-white text-xs font-black px-3 py-1 rounded-full shadow shrink-0">
                                  {offer.offerPrice}
                                </span>
                              )}
                            </div>
                          )}
                          {photos.length > 1 && (
                            <span className="absolute bottom-2.5 right-2.5 bg-black/65 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
                              1 / {photos.length} Photos
                            </span>
                          )}
                        </div>

                        <div className="p-5 space-y-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-xs font-extrabold text-blue-600 truncate">
                              {offer.businessName}
                            </p>
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md shrink-0">
                              <Eye className="w-3 h-3" />
                              {formatViewCount(offer.viewCount)}
                            </span>
                          </div>

                          <h3 className="font-extrabold text-slate-900 text-base sm:text-lg line-clamp-2 group-hover:text-rose-600 transition">
                            {language === 'te' ? offer.title_te || offer.title_en : offer.title_en}
                          </h3>
                          <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">
                            {offer.description_en}
                          </p>

                          <div className="flex items-center justify-between text-xs text-slate-500 pt-3 border-t border-slate-100">
                            <div className="flex items-center gap-1.5">
                              <Clock className="w-3.5 h-3.5 text-slate-400" />
                              <span>{offer.validUntil || 'Active'}</span>
                            </div>
                            <span className="font-bold text-rose-600">
                              {t('View Offer →', 'ఆఫర్ చూడండి →')}
                            </span>
                          </div>
                        </div>
                      </div>
                      {expired && (
                        <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-[1px] flex items-center justify-center pointer-events-none z-10">
                          <span className="px-6 py-2 rounded-xl border-2 border-white bg-slate-700/95 text-white text-base font-black tracking-[0.22em] uppercase shadow-xl -rotate-12">
                            EXPIRED
                          </span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
              {filteredOffers.length > dealsVisible && (
                <div className="flex justify-center pt-2">
                  <button
                    type="button"
                    onClick={() => setDealsVisible((v) => v + 18)}
                    className="px-6 py-3 rounded-2xl bg-white hover:bg-rose-50 text-rose-700 border border-rose-200 font-black text-xs shadow-xs transition cursor-pointer"
                  >
                    View More Offers ({filteredOffers.length - dealsVisible} remaining)
                  </button>
                </div>
              )}
              </>
            )}
          </div>
        ) : (
          /* ─── TAB 2: KURNOOL BAZAAR (BUY & SELL) ─── */
          <div className="space-y-5">
            {/* Prominent Local Market Safety Disclaimer (Always Visible Above Grid) */}
            <div className="bg-emerald-50 rounded-2xl border border-emerald-200 p-3.5 sm:p-4 flex items-start gap-3 shadow-xs">
              <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
              <p className="text-xs text-emerald-950 leading-relaxed">
                <strong>Local Market Safety Disclaimer:</strong> Free community Local Market board. Always inspect items in person before paying. Kurnool One does not sell items, guarantee quality, or handle payments.
              </p>
            </div>
            {/* Search + Sell Button */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t(
                    'Search mobiles, bikes, furniture, locality...',
                    'మొబైల్స్, బైక్‌లు, ఫర్నిచర్ వెతకండి...'
                  )}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-base sm:text-sm font-medium outline-none focus:border-emerald-600 focus:bg-white"
                />
              </div>
            </div>

            {/* 4-Way Seller Filter (Matches App: All / Stores / Pros / Citizens) */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {[
                { id: 'all', label: t('All Items', 'అన్నీ') },
                { id: 'business', label: t('🏢 Stores', '🏢 దుకాణాలు') },
                { id: 'professional', label: t('🔧 Pros', '🔧 నిపుణులు') },
                { id: 'user', label: t('👤 Citizens', '👤 పౌరులు') },
              ].map((f) => {
                const active = sellerTypeFilter === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setSellerTypeFilter(f.id as any)}
                    className={`py-2.5 px-3 rounded-xl text-xs font-extrabold border transition cursor-pointer ${
                      active
                        ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-emerald-50'
                    }`}
                  >
                    {f.label}
                  </button>
                );
              })}
            </div>

            {/* Category Filter Pills (Synced with App) */}
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
              {MARKET_FILTER_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setBazaarCategory(cat.id)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold shrink-0 transition cursor-pointer ${
                    bazaarCategory === cat.id
                      ? 'bg-emerald-700 text-white shadow-sm'
                      : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {language === 'te' ? cat.label_te : cat.label_en}
                </button>
              ))}
            </div>

            {filteredBazaarItems.length === 0 ? (
              <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center space-y-2">
                <ShoppingBag className="w-10 h-10 text-emerald-600 mx-auto" />
                <h3 className="text-lg font-black text-slate-900">
                  {t('No Items Found', 'వస్తువులు లభించలేదు')}
                </h3>
                <p className="text-xs text-slate-500">
                  {t(
                    'Try another filter or be the first to post an item in Local Market.',
                    'మరొక వర్గాన్ని ప్రయత్నించండి లేదా మీ వస్తువును అమ్మండి.'
                  )}
                </p>
              </div>
            ) : (
              <>
              <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6">
                {filteredBazaarItems.slice(0, bazaarVisible).map((item) => {
                  const photos = getMarketPhotos(item);
                  const isSold = item.status === 'sold';
                  return (
                    <div
                      key={item.id}
                      onClick={() => handleOpenItem(item)}
                      className={`bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-xs hover:shadow-xl hover:border-emerald-400 transition flex flex-col justify-between cursor-pointer group ${
                        isSold ? 'opacity-80' : ''
                      }`}
                    >
                      <div>
                        <div className="h-48 bg-slate-100 relative overflow-hidden">
                          {photos.length > 0 ? (
                            <img
                              src={photos[0]}
                              alt={item.title_en}
                              className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center bg-emerald-50 text-emerald-500">
                              <ShoppingBag className="w-12 h-12" />
                            </div>
                          )}

                          {isSold && (
                            <div className="absolute inset-0 bg-black/45 flex items-center justify-center">
                              <span className="bg-red-600 text-white text-xs font-black px-4 py-1.5 rounded-full tracking-wider shadow-lg">
                                🔴 SOLD OUT
                              </span>
                            </div>
                          )}

                          <span className="absolute top-3 left-3 bg-white/95 text-slate-900 text-[11px] font-bold px-2.5 py-1 rounded-full shadow-xs">
                            {item.category}
                          </span>
                          <span className="absolute bottom-3 left-3 bg-emerald-600 text-white text-sm font-black px-3 py-1 rounded-xl shadow">
                            {item.price}
                          </span>
                          {photos.length > 1 && (
                            <span className="absolute bottom-3 right-3 bg-black/65 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
                              1 / {photos.length}
                            </span>
                          )}
                        </div>

                        <div className="p-5 space-y-2.5">
                          <div className="flex items-center justify-between gap-2">
                            {item.sourceType === 'business' ? (
                              <span className="bg-blue-50 text-blue-700 border border-blue-200 text-[10px] font-extrabold px-2 py-0.5 rounded-md">
                                🏢 Store
                              </span>
                            ) : item.sourceType === 'professional' ? (
                              <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-extrabold px-2 py-0.5 rounded-md">
                                💼 Pro
                              </span>
                            ) : (
                              <span className="bg-slate-100 text-slate-600 text-[10px] font-bold px-2 py-0.5 rounded-md">
                                👤 Citizen
                              </span>
                            )}

                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md">
                              <Eye className="w-3 h-3" />
                              {formatViewCount(item.viewCount)}
                            </span>
                          </div>

                          <h3 className="font-extrabold text-slate-900 text-base line-clamp-1 group-hover:text-emerald-700 transition">
                            {language === 'te' ? item.title_te || item.title_en : item.title_en}
                          </h3>
                          <p className="text-xs text-slate-500 line-clamp-2">{item.description}</p>
                          <div className="flex items-center justify-between text-[11px] text-slate-500 pt-2 border-t border-slate-100">
                            <span className="inline-flex items-center gap-1 truncate">
                              <MapPin className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                              <span className="truncate">{item.area}</span>
                            </span>
                            <span className="font-bold text-emerald-700 shrink-0">
                              {t('View Details →', 'వివరాలు →')}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
              {filteredBazaarItems.length > bazaarVisible && (
                <div className="flex justify-center pt-2">
                  <button
                    type="button"
                    onClick={() => setBazaarVisible((v) => v + 18)}
                    className="px-6 py-3 rounded-2xl bg-white hover:bg-emerald-50 text-emerald-700 border border-emerald-200 font-black text-xs shadow-xs transition cursor-pointer"
                  >
                    View More Items ({filteredBazaarItems.length - bazaarVisible} remaining)
                  </button>
                </div>
              )}
              </>
            )}
          </div>
        )}
      </div>

      {/* ─── POST OFFER CHOOSER MODAL ─── */}
      {postOfferModalOpen && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-black text-slate-900">Post an Offer</h3>
              <button
                type="button"
                onClick={() => setPostOfferModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-slate-600">
              Choose whether you are publishing an offer for your local business or as a professional:
            </p>
            <div className="grid grid-cols-1 gap-3">
              <Link
                href="/business/dashboard"
                className="flex items-center gap-3 p-4 rounded-2xl bg-blue-50 hover:bg-blue-100 border border-blue-200 transition"
              >
                <Building2 className="w-6 h-6 text-blue-600 shrink-0" />
                <div>
                  <div className="text-sm font-black text-blue-950">Business / Shop Offer</div>
                  <div className="text-xs text-blue-700">Open Business Dashboard → Offers</div>
                </div>
              </Link>
              <Link
                href="/professional/dashboard"
                className="flex items-center gap-3 p-4 rounded-2xl bg-teal-50 hover:bg-teal-100 border border-teal-200 transition"
              >
                <Briefcase className="w-6 h-6 text-teal-600 shrink-0" />
                <div>
                  <div className="text-sm font-black text-teal-950">Professional Service Offer</div>
                  <div className="text-xs text-teal-700">Open Professional Dashboard → Offers</div>
                </div>
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* ─── OFFER DETAIL MODAL ─── */}
      {selectedOffer && (() => {
        const photos = getOfferPhotos(selectedOffer);
        const profileHref = selectedOffer.businessId
          ? isProOffer(selectedOffer)
            ? `/professional/${selectedOffer.businessId}`
            : `/business/${selectedOffer.businessId}`
          : null;
        return (
          <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
            <div className="bg-white rounded-3xl max-w-lg w-full max-h-[90vh] overflow-y-auto shadow-2xl relative">
              <button
                type="button"
                onClick={() => setSelectedOffer(null)}
                aria-label="Close offer details"
                className="absolute top-4 right-4 z-10 p-2 rounded-full bg-white/95 hover:bg-slate-100 text-slate-700 shadow border border-slate-200 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>

              {photos.length > 0 && (
                <div className="h-56 bg-slate-900 overflow-hidden relative">
                  <img
                    src={photos[offerPhotoIdx] || photos[0]}
                    alt={selectedOffer.title_en}
                    className="w-full h-full object-contain"
                  />
                  {photos.length > 1 && (
                    <>
                      <button
                        type="button"
                        onClick={() => setOfferPhotoIdx((i) => (i - 1 + photos.length) % photos.length)}
                        className="absolute left-2 top-1/2 -translate-y-1/2 p-1.5 rounded-full bg-black/60 text-white cursor-pointer"
                      >
                        <ChevronLeft className="w-5 h-5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setOfferPhotoIdx((i) => (i + 1) % photos.length)}
                        className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-full bg-black/60 text-white cursor-pointer"
                      >
                        <ChevronRight className="w-5 h-5" />
                      </button>
                      <span className="absolute bottom-2.5 right-3 bg-black/70 text-white text-[11px] font-bold px-2.5 py-0.5 rounded-full">
                        {offerPhotoIdx + 1} / {photos.length}
                      </span>
                    </>
                  )}
                </div>
              )}

              <div className="p-6 space-y-4">
                <div className={`flex flex-wrap items-center gap-2 ${photos.length === 0 ? 'pr-12' : ''}`}>
                  {selectedOffer.discountText && (
                    <span className="bg-rose-600 text-white text-xs font-black px-3 py-1 rounded-full uppercase">
                      {selectedOffer.discountText}
                    </span>
                  )}
                  {selectedOffer.offerPrice && (
                    <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-black px-3 py-1 rounded-full">
                      {selectedOffer.offerPrice}
                    </span>
                  )}
                </div>

                <div>
                  <h2 className="text-xl font-black text-slate-900">{selectedOffer.title_en}</h2>
                  <p className="text-sm font-bold text-blue-600 mt-0.5">{selectedOffer.businessName}</p>
                </div>

                <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                  {selectedOffer.description_en}
                </p>

                <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 bg-slate-50 p-3 rounded-xl border border-slate-200">
                  <Clock className="w-4 h-4 text-rose-600" />
                  <span>{selectedOffer.validUntil || 'Active Offer'}</span>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-2">
                  {selectedOffer.phone && (
                    <button
                      type="button"
                      onClick={() =>
                        setAppInstallModal({
                          open: true,
                          action: 'call merchants & claim exclusive Hot Deals',
                        })
                      }
                      className="flex items-center justify-center gap-2 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs transition cursor-pointer"
                    >
                      <Phone className="w-4 h-4" />
                      <span>{t('Call Merchant', 'కాల్ చేయండి')}</span>
                    </button>
                  )}
                  {selectedOffer.phone && (
                    <button
                      type="button"
                      onClick={() =>
                        setAppInstallModal({
                          open: true,
                          action: 'claim offers directly on WhatsApp',
                        })
                      }
                      className="flex items-center justify-center gap-2 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition cursor-pointer"
                    >
                      <MessageCircle className="w-4 h-4" />
                      <span>WhatsApp</span>
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2 pt-1">
                  {profileHref && (
                    <Link
                      href={profileHref}
                      className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs transition"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>{t('View Profile →', 'ప్రొఫైల్ చూడండి →')}</span>
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      handleShare(
                        selectedOffer.title_en,
                        `${selectedOffer.discountText} at ${selectedOffer.businessName}`
                      )
                    }
                    className="px-4 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    <span>Share</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    setReportTarget({
                      id: selectedOffer.id,
                      title: selectedOffer.title_en,
                      type: 'deal',
                    })
                  }
                  className="w-full flex items-center justify-center gap-1.5 text-xs font-bold text-red-600 hover:underline pt-1 cursor-pointer"
                >
                  <Flag className="w-3.5 h-3.5" />
                  <span>Report issue with this deal</span>
                </button>

                <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 flex items-start gap-2.5 text-[11px] text-amber-950 leading-relaxed">
                  <ShieldCheck className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                  <span>
                    <strong>Disclaimer:</strong> Discounts, pricing, and stock availability are set solely by the merchant. Please verify terms in-store before purchase.
                  </span>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* ─── BAZAAR ITEM DETAIL MODAL ─── */}
      {selectedItem && (() => {
        const photos = getMarketPhotos(selectedItem);
        const isSold = selectedItem.status === 'sold';
        const isOwner = Boolean(user?.uid && selectedItem.sellerUid && user.uid === selectedItem.sellerUid);
        return (
          <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
            <div className="bg-white rounded-3xl max-w-lg w-full max-h-[90vh] overflow-y-auto shadow-2xl relative">
              <button
                type="button"
                onClick={() => setSelectedItem(null)}
                aria-label="Close item details"
                className="absolute top-4 right-4 z-10 p-2 rounded-full bg-white/95 hover:bg-slate-100 text-slate-700 shadow border border-slate-200 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>

              {photos.length > 0 && (
                <div className="h-64 bg-slate-900 overflow-hidden relative">
                  <img
                    src={photos[itemPhotoIdx] || photos[0]}
                    alt={selectedItem.title_en}
                    className="w-full h-full object-contain"
                  />
                  {isSold && (
                    <div className="absolute inset-0 bg-black/45 flex items-center justify-center">
                      <span className="bg-red-600 text-white text-sm font-black px-4 py-1.5 rounded-full">
                        🔴 SOLD OUT
                      </span>
                    </div>
                  )}
                  {photos.length > 1 && (
                    <>
                      <button
                        type="button"
                        onClick={() => setItemPhotoIdx((i) => (i - 1 + photos.length) % photos.length)}
                        className="absolute left-2 top-1/2 -translate-y-1/2 p-1.5 rounded-full bg-black/60 text-white cursor-pointer"
                      >
                        <ChevronLeft className="w-5 h-5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setItemPhotoIdx((i) => (i + 1) % photos.length)}
                        className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-full bg-black/60 text-white cursor-pointer"
                      >
                        <ChevronRight className="w-5 h-5" />
                      </button>
                      <span className="absolute bottom-2.5 right-3 bg-black/70 text-white text-[11px] font-bold px-2.5 py-0.5 rounded-full">
                        {itemPhotoIdx + 1} / {photos.length}
                      </span>
                    </>
                  )}
                </div>
              )}

              <div className="p-6 space-y-4">
                <div className={`flex flex-wrap items-center justify-between gap-2 ${photos.length === 0 ? 'pr-12' : ''}`}>
                  <span className="text-2xl font-black text-emerald-700">{selectedItem.price}</span>
                  <div className="flex items-center gap-1.5">
                    {selectedItem.sourceType === 'business' ? (
                      <span className="px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200 text-xs font-bold">
                        🏢 Store Product
                      </span>
                    ) : selectedItem.sourceType === 'professional' ? (
                      <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold">
                        💼 Pro Offering
                      </span>
                    ) : (
                      <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-bold">
                        👤 Pre-Owned
                      </span>
                    )}
                    <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-bold">
                      {selectedItem.category}
                    </span>
                  </div>
                </div>

                <div>
                  <h2 className="text-xl font-black text-slate-900">{selectedItem.title_en}</h2>
                  <p className="text-xs text-slate-500 mt-1">
                    {selectedItem.sellerName} • {selectedItem.area} • {selectedItem.condition}
                  </p>
                </div>

                <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                  {selectedItem.description}
                </p>

                {/* Owner Controls: Mark Sold / Reactivate & Delete */}
                {isOwner && (
                  <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => handleToggleSold(selectedItem)}
                      className={`flex-1 py-2.5 px-4 rounded-xl text-white text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer transition ${
                        isSold
                          ? 'bg-emerald-600 hover:bg-emerald-700'
                          : 'bg-amber-600 hover:bg-amber-700'
                      }`}
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>{isSold ? 'Reactivate as Available' : 'Mark as Sold'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteItem(selectedItem)}
                      className="p-2.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 cursor-pointer"
                      title="Delete Listing"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                )}

                {!isSold ? (
                  <div className="grid grid-cols-2 gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() =>
                        setAppInstallModal({
                          open: true,
                          action: 'call Local Market sellers directly',
                        })
                      }
                      className="flex items-center justify-center gap-2 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs transition cursor-pointer"
                    >
                      <Phone className="w-4 h-4" />
                      <span>{t('Call Seller', 'కాల్ చేయండి')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setAppInstallModal({
                          open: true,
                          action: 'chat with Local Market sellers on WhatsApp',
                        })
                      }
                      className="flex items-center justify-center gap-2 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition cursor-pointer"
                    >
                      <MessageCircle className="w-4 h-4" />
                      <span>WhatsApp</span>
                    </button>
                  </div>
                ) : (
                  <div className="py-3 px-4 rounded-xl bg-red-50 border border-red-200 text-center text-xs font-black text-red-700">
                    THIS ITEM HAS BEEN SOLD OUT
                  </div>
                )}

                <button
                  type="button"
                  onClick={() =>
                    handleShare(selectedItem.title_en, `${selectedItem.price} in ${selectedItem.area}, Kurnool`)
                  }
                  className="w-full py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>{t('Share Item', 'షేర్ చేయండి')}</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setReportTarget({
                      id: selectedItem.id,
                      title: selectedItem.title_en,
                      type: 'marketplace',
                    })
                  }
                  className="w-full flex items-center justify-center gap-1.5 text-xs font-bold text-red-600 hover:underline cursor-pointer"
                >
                  <Flag className="w-3.5 h-3.5" />
                  <span>Report issue with this listing</span>
                </button>

                <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 flex items-start gap-2.5 text-[11px] text-emerald-950 leading-relaxed">
                  <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                  <span>
                    <strong>Safety Disclaimer:</strong> Inspect the item in person before paying. Never send advance UPI payments to strangers. Kurnool One does not sell items or handle payments.
                  </span>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* ─── SELL AN ITEM MODAL (Up to 5 Photos + Condition) ─── */}
      {postModalOpen && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 sm:p-8 shadow-2xl relative space-y-5">
            <button
              type="button"
              onClick={() => setPostModalOpen(false)}
              className="absolute top-5 right-5 p-2 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-700 transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 uppercase">
                <ShoppingBag className="w-4 h-4" />
                <span>{t('Local Market', 'లోకల్ మార్కెట్')}</span>
              </div>
              <h3 className="text-2xl font-black text-slate-900">
                {t('Post an Item in Local Market', 'లోకల్ మార్కెట్‌లో పోస్ట్ చేయండి')}
              </h3>
              <p className="text-xs text-slate-500">
                {t(
                  'Sell mobiles, bikes, electronics, or furniture directly to buyers in Kurnool.',
                  'మీ వస్తువులను కర్నూలు ప్రజలకు నేరుగా అమ్మండి.'
                )}
              </p>
            </div>

            {postSuccess ? (
              <div className="p-8 text-center space-y-3 bg-emerald-50 rounded-2xl border border-emerald-200">
                <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
                <h4 className="font-extrabold text-emerald-900 text-base">
                  {t('Item Posted Successfully!', 'వస్తువు విజయవంతంగా లిస్ట్ చేయబడింది!')}
                </h4>
              </div>
            ) : (
              <form onSubmit={handlePostItem} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Item Title *</label>
                  <input
                    type="text"
                    required
                    maxLength={80}
                    value={postTitle}
                    onChange={(e) => setPostTitle(e.target.value)}
                    placeholder="e.g. Honda Activa 6G 2023 or iPhone 14"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:border-emerald-600"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Category *</label>
                    <select
                      value={postCategory}
                      onChange={(e) => setPostCategory(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white outline-none focus:border-emerald-600"
                    >
                      {POST_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Price (₹) *</label>
                    <input
                      type="text"
                      required
                      maxLength={20}
                      value={postPrice}
                      onChange={(e) => setPostPrice(e.target.value)}
                      placeholder="e.g. 15000"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:border-emerald-600"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Condition *</label>
                    <select
                      value={postCondition}
                      onChange={(e) => setPostCondition(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white outline-none focus:border-emerald-600"
                    >
                      {CONDITION_OPTIONS.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Locality / Area *</label>
                    <input
                      type="text"
                      required
                      maxLength={60}
                      value={postArea}
                      onChange={(e) => setPostArea(e.target.value)}
                      placeholder="e.g. B Camp, Kurnool"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:border-emerald-600"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Phone (10 digits) *</label>
                    <input
                      type="tel"
                      required
                      maxLength={10}
                      value={postPhone}
                      onChange={(e) => setPostPhone(e.target.value)}
                      placeholder="9848012345"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:border-emerald-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">WhatsApp (Optional)</label>
                    <input
                      type="tel"
                      maxLength={10}
                      value={postWhatsapp}
                      onChange={(e) => setPostWhatsapp(e.target.value)}
                      placeholder="Same as phone"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:border-emerald-600"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Item Photos ({postFiles.length} / 5)
                  </label>
                  {postFiles.length < 5 && (
                    <label className="flex items-center justify-center gap-2 w-full py-3 px-4 rounded-xl border-2 border-dashed border-emerald-200 bg-emerald-50/40 text-emerald-800 text-xs font-bold cursor-pointer hover:bg-emerald-50">
                      <Upload className="w-4 h-4" />
                      <span>Add Photos (up to 5)</span>
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={handleFilesChange}
                        className="hidden"
                      />
                    </label>
                  )}
                  {postPreviews.length > 0 && (
                    <div className="grid grid-cols-5 gap-2 mt-2">
                      {postPreviews.map((src, idx) => (
                        <div key={idx} className="relative h-16 rounded-xl overflow-hidden border border-slate-200">
                          <img src={src} alt={`Preview ${idx + 1}`} className="w-full h-full object-cover" />
                          <button
                            type="button"
                            onClick={() => handleRemovePhoto(idx)}
                            className="absolute top-0.5 right-0.5 bg-black/70 text-white rounded-full p-0.5 cursor-pointer"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Description</label>
                  <textarea
                    rows={3}
                    maxLength={400}
                    value={postDesc}
                    onChange={(e) => setPostDesc(e.target.value)}
                    placeholder="Mention condition, age, accessories included..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:border-emerald-600"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-sm shadow-md transition disabled:opacity-50 cursor-pointer"
                >
                  {submitting
                    ? 'Publishing...'
                    : t('Publish to Local Market', 'లోకల్ మార్కెట్‌లో పోస్ట్ చేయండి')}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* ─── REPORT MODAL ─── */}
      {reportTarget && (
        <div className="fixed inset-0 z-[60] bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                <Flag className="w-4 h-4 text-red-600" />
                <span>Report Listing</span>
              </h3>
              <button
                type="button"
                onClick={() => setReportTarget(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {reportDone ? (
              <div className="py-6 text-center space-y-2">
                <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto" />
                <p className="text-sm font-black text-slate-900">Report Submitted</p>
                <p className="text-xs text-slate-500">Our moderation team will review this within 24 hours.</p>
              </div>
            ) : (
              <form onSubmit={handleSubmitReport} className="space-y-3">
                <p className="text-xs font-semibold text-slate-600 truncate">{reportTarget.title}</p>
                <select
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold bg-slate-50"
                >
                  <option>Expired deal or refused offer discount</option>
                  <option>Fake profile or fraudulent listing</option>
                  <option>Wrong contact number or already sold</option>
                  <option>Inappropriate or offensive content</option>
                  <option>Other violation</option>
                </select>
                <textarea
                  rows={3}
                  maxLength={500}
                  value={reportDetails}
                  onChange={(e) => setReportDetails(e.target.value)}
                  placeholder="Optional details..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-slate-50"
                />
                <button
                  type="submit"
                  disabled={reporting}
                  className="w-full py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-black cursor-pointer disabled:opacity-50"
                >
                  {reporting ? 'Submitting...' : 'Submit Report'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
      <AppInstallModal
        isOpen={appInstallModal.open}
        onClose={() => setAppInstallModal({ open: false, action: '' })}
        actionName={appInstallModal.action}
        strict
      />
    </div>
  );
}
