'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Home,
  Building2,
  MapPin,
  Phone,
  MessageCircle,
  IndianRupee,
  ShieldCheck,
  PlusCircle,
  Filter,
  Search,
  CheckCircle2,
  X,
  Droplet,
  Car,
  Users,
  Eye,
  ArrowLeft,
  Sparkles,
} from 'lucide-react';
import {
  fetchHouseRentals,
  createHouseRental,
  updateHouseRental,
  deleteHouseRental,
  uploadMediaFile,
  HouseRentalItem,
} from '@/services/directoryService';
import { useLanguage } from '@/context/LanguageContext';
import { useAuth } from '@/context/AuthContext';
import AppInstallModal from '@/components/AppInstallModal';

const BHK_FILTERS = ['All', '1 RK', '1 BHK', '2 BHK', '3 BHK', '4+ BHK', 'Commercial'];

export default function HouseRentPage() {
  const { language, t } = useLanguage();
  const { user } = useAuth();
  const [selectedBhk, setSelectedBhk] = useState('All');
  const [rentals, setRentals] = useState<HouseRentalItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  // Image Viewer Lightbox
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxImages, setLightboxImages] = useState<string[]>([]);
  const [lightboxIndex, setLightboxIndex] = useState(0);

  // Post Rental Modal State
  const [postModalOpen, setPostModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [bhk, setBhk] = useState<'1 RK' | '1 BHK' | '2 BHK' | '3 BHK' | '4+ BHK' | 'Commercial'>('2 BHK');
  const [propertyType, setPropertyType] = useState('Apartment / Flat');
  const [monthlyRent, setMonthlyRent] = useState('');
  const [deposit, setDeposit] = useState('');
  const [tenantPreference, setTenantPreference] = useState<'Family Only' | 'Bachelors' | 'Any / All'>('Family Only');
  const [furnishing, setFurnishing] = useState<'Unfurnished' | 'Semi-Furnished' | 'Fully Furnished'>('Semi-Furnished');
  const [area, setArea] = useState('');
  const [addressDetails, setAddressDetails] = useState('');
  const [waterFacility, setWaterFacility] = useState('');
  const [parking, setParking] = useState('');
  const [phone, setPhone] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [description, setDescription] = useState('');
  const [photoFiles, setPhotoFiles] = useState<File[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [postSuccess, setPostSuccess] = useState(false);
  const [appModalOpen, setAppModalOpen] = useState(false);
  const [appModalAction, setAppModalAction] = useState('Contact Landlord');

  useEffect(() => {
    loadRentals();
  }, [selectedBhk]);

  const loadRentals = async () => {
    setLoading(true);
    try {
      const data = await fetchHouseRentals(selectedBhk);
      setRentals(data || []);
    } catch (err) {
      console.error(err);
      setRentals([]);
    } finally {
      setLoading(false);
    }
  };

  const handlePostRental = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    if (!user) {
      window.location.href = '/login?returnUrl=/rent';
      return;
    }
    if (!title.trim() || !monthlyRent.trim() || !area.trim() || !phone.trim()) {
      alert(t('Please fill in Title, Rent, Area, and Phone number.', 'దయచేసి శీర్షిక, అద్దె, ప్రాంతం మరియు ఫోన్ నంబర్‌ను నమోదు చేయండి.'));
      return;
    }
    const numericRent = Number(monthlyRent);
    if (!Number.isFinite(numericRent) || numericRent <= 0) {
      alert(t('Please enter a valid positive monthly rent amount.', 'దయచేసి సరైన నెలవారీ అద్దె మొత్తాన్ని నమోదు చేయండి.'));
      return;
    }
    const cleanPhone = phone.replace(/\D/g, '').slice(-10);
    if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
      alert(t('Please enter a valid 10-digit Indian mobile number.', 'దయచేసి సరైన 10 అంకెల మొబైల్ నంబర్‌ను నమోదు చేయండి.'));
      return;
    }
    const cleanWhatsapp = whatsapp.trim() ? whatsapp.replace(/\D/g, '').slice(-10) : cleanPhone;

    setSubmitting(true);
    try {
      const images: string[] = [];
      for (const f of photoFiles.slice(0, 4)) {
        const uploaded = await uploadMediaFile(f, 'rentals');
        if (uploaded) images.push(uploaded);
      }

      await createHouseRental({
        ownerUid: user.uid,
        ownerName: user.displayName || 'Property Owner',
        ownerPhone: cleanPhone,
        ownerWhatsapp: cleanWhatsapp,
        title_en: title.trim(),
        bhk,
        propertyType,
        monthlyRent: numericRent,
        depositAmount: Math.max(0, Number(deposit) || 0),
        tenantPreference,
        furnishing,
        area: area.trim(),
        addressDetails: addressDetails.trim(),
        waterFacility: waterFacility.trim() || undefined,
        parking: parking.trim() || undefined,
        description: description.trim() || 'Rental property in Kurnool.',
        images,
        status: 'available',
        postedDate: 'Just now',
      });

      setPostSuccess(true);
      setTimeout(() => {
        setPostSuccess(false);
        setPostModalOpen(false);
        setTitle('');
        setMonthlyRent('');
        setDeposit('');
        setArea('');
        setAddressDetails('');
        setWaterFacility('');
        setParking('');
        setPhone('');
        setWhatsapp('');
        setDescription('');
        setPhotoFiles([]);
        loadRentals();
      }, 2000);
    } catch (err) {
      console.error(err);
      alert(t('Failed to submit listing. Please try again.', 'లిస్టింగ్ సమర్పణ విఫలమైంది. దయచేసి మళ్ళీ ప్రయత్నించండి.'));
    } finally {
      setSubmitting(false);
    }
  };

  const filteredRentals = rentals.filter((r) => {
    const matchesBhk = selectedBhk === 'All' || r.bhk === selectedBhk;
    const matchesQuery =
      !searchQuery ||
      (r.title_en || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (r.area || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (r.bhk || '').toLowerCase().includes(searchQuery.toLowerCase());
    return matchesBhk && matchesQuery;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-8 py-10 space-y-10">
      {/* Header Banner */}
      <div className="relative overflow-hidden bg-gradient-to-r from-teal-700 via-emerald-600 to-teal-900 text-white rounded-3xl p-8 sm:p-12 shadow-xl">
        <div className="relative z-10 max-w-3xl space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/20 backdrop-blur-md text-white text-xs font-bold uppercase tracking-wider">
            <Home className="w-4 h-4 text-emerald-200" />
            <span>{t('Kurnool City To-Let & Rentals', 'కర్నూలు టు-లెట్ & అద్దె ఇళ్ళు')}</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-black text-white leading-tight">
            {t('Find Your Next Home in Kurnool', 'కర్నూలులో మీకు సరిపడే అద్దె ఇల్లు పొందండి')}
          </h1>

          <p className="text-emerald-100 text-sm sm:text-base leading-relaxed">
            {t(
              'Free To-Let community board for 1 RK, 1 BHK, 2 BHK, 3 BHK flats, independent houses, and commercial spaces in Kurnool. Rent, deposit, and any terms are settled directly between landlord and tenant — Kurnool One does not collect rent, deposits, or brokerage.',
              'కర్నూలులో 1 RK, 1 BHK, 2 BHK, 3 BHK ఫ్లాట్లు మరియు ఇళ్ళ కోసం ఉచిత టూ-లెట్ బోర్డ్. అద్దె మరియు డిపాజిట్ నేరుగా యజమాని మరియు అద్దెదారు మధ్య జరుగుతాయి — కర్నూలు వన్ ఎటువంటి అద్దె లేదా బ్రోకరేజ్ వసూలు చేయదు.'
            )}
          </p>

          <div className="pt-2 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setAppModalAction('post a To-Let property for free with photos & map pin');
                setAppModalOpen(true);
              }}
              className="inline-flex items-center justify-center gap-2 px-4 sm:px-6 py-3 rounded-2xl bg-white text-teal-800 hover:bg-emerald-50 font-bold text-xs sm:text-sm shadow-lg transition cursor-pointer text-center"
            >
              <PlusCircle className="w-4 h-4 text-teal-700 shrink-0" />
              <span>{t('Post To-Let Property (Landlords)', 'ఇంటి యజమానులు: టు-లెట్ పోస్ట్ చేయండి')}</span>
            </button>

            <Link
              href="/"
              className="inline-flex items-center gap-1.5 px-4 py-3 rounded-2xl bg-white/10 hover:bg-white/20 text-white text-sm font-semibold transition"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>{t('Back to Home', 'హోమ్‌కు తిరిగి వెళ్లండి')}</span>
            </Link>
          </div>
        </div>
      </div>

      {/* BHK Filter Chips & Search Bar */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-slate-500" />
            <h2 className="font-extrabold text-slate-900 text-sm sm:text-base">
              {t('Filter by Property Size', 'ఇంటి పరిమాణం వారీగా ఫిల్టర్ చేయండి')}
            </h2>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              placeholder={t('Search area, e.g. Gayatri Estate...', 'ప్రాంతాన్ని శోధించండి, ఉదా: గాయత్రి ఎస్టేట్...')}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 text-base sm:text-sm rounded-xl border border-slate-200 focus:outline-hidden focus:border-teal-500"
            />
          </div>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-2 no-scrollbar">
          {BHK_FILTERS.map((bhkVal) => {
            const isActive = selectedBhk === bhkVal;
            return (
              <button
                type="button"
                key={bhkVal}
                onClick={() => setSelectedBhk(bhkVal)}
                className={`px-5 py-2 rounded-xl text-xs font-black transition whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'bg-teal-700 text-white shadow-md shadow-teal-200'
                    : 'bg-teal-50 hover:bg-teal-100 text-teal-900 border border-teal-100'
                }`}
              >
                {bhkVal}
              </button>
            );
          })}
        </div>
      </div>

      {/* Rentals Grid */}
      {loading ? (
        <div className="py-20 text-center space-y-3">
          <div className="w-8 h-8 border-3 border-teal-600 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs text-slate-500 font-medium">{t('Loading rental properties in Kurnool...', 'కర్నూలులో అద్దె ఇళ్ళ వివరాలు సేకరిస్తున్నాము...')}</p>
        </div>
      ) : filteredRentals.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center space-y-4">
          <Home className="w-12 h-12 text-slate-300 mx-auto" />
          <h3 className="font-extrabold text-slate-800 text-lg">
            {t('No rental properties found for this filter.', 'ఈ పరిమాణంలో అద్దె ఇళ్ళు కనుగొనబడలేదు.')}
          </h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            {t(
              'Are you a landlord in Kurnool? Post your rental flat or independent house for free.',
              'మీరు కర్నూలులో ఇంటి యజమానా? మీ ఇంటిని ఉచితంగా టు-లెట్ లిస్ట్ చేయండి.'
            )}
          </p>
          <button
            type="button"
            onClick={() => {
              setAppModalAction('post a To-Let property for free with photos & map pin');
              setAppModalOpen(true);
            }}
            className="px-6 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-bold text-xs transition cursor-pointer shadow-md shadow-teal-100 whitespace-nowrap"
          >
            {t('Post To-Let Property', 'టు-లెట్ పోస్ట్ చేయండి')}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredRentals.map((rental) => (
            <div
              key={rental.id}
              className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-xs hover:shadow-xl transition flex flex-col justify-between"
            >
              <div>
                {/* Photo Thumbnail */}
                <div
                  onClick={() => {
                    if (rental.images && rental.images.length > 0) {
                      setLightboxImages(rental.images);
                      setLightboxIndex(0);
                      setLightboxOpen(true);
                    }
                  }}
                  className={`relative h-48 bg-slate-100 overflow-hidden group ${rental.images && rental.images.length > 0 ? 'cursor-pointer' : ''}`}
                >
                  <img
                    src={rental.images?.[0] || 'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=800'}
                    alt={rental.title_en}
                    className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                  />
                  <div className="absolute top-3 left-3 bg-slate-900/80 backdrop-blur-md text-white text-[11px] font-black px-3 py-1 rounded-full uppercase">
                    {rental.bhk}
                  </div>
                  <div className="absolute top-3 right-3 bg-emerald-600 text-white text-[11px] font-bold px-2.5 py-1 rounded-full flex items-center gap-1 shadow-sm">
                    <IndianRupee className="w-3 h-3" />
                    <span>{Number(rental.monthlyRent || 0).toLocaleString('en-IN')}/mo</span>
                  </div>
                  {rental.images && rental.images.length > 0 && (
                    <div className="absolute bottom-2 right-2 bg-black/60 text-white text-[10px] px-2 py-0.5 rounded-md flex items-center gap-1">
                      <Eye className="w-3 h-3" />
                      <span>{rental.images.length > 1 ? `${rental.images.length} Photos` : t('View Photo', 'ఫోటో')}</span>
                    </div>
                  )}
                </div>

                <div className="p-6 space-y-3">
                  <div>
                    <h3 className="font-extrabold text-slate-900 text-base leading-snug line-clamp-2">
                      {rental.title_en}
                    </h3>
                    <div className="flex items-center gap-1.5 text-xs text-slate-500 mt-1">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="line-clamp-1">{rental.area}</span>
                    </div>
                  </div>

                  {/* Highlights Grid */}
                  <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-600 pt-2 border-t border-slate-100">
                    <div className="flex items-center gap-1.5 bg-slate-50 p-2 rounded-xl">
                      <Users className="w-3.5 h-3.5 text-teal-600 shrink-0" />
                      <span className="truncate">{rental.tenantPreference}</span>
                    </div>
                    <div className="flex items-center gap-1.5 bg-slate-50 p-2 rounded-xl">
                      <Building2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span className="truncate">{rental.furnishing}</span>
                    </div>
                    {rental.waterFacility && (
                      <div className="flex items-center gap-1.5 bg-slate-50 p-2 rounded-xl">
                        <span className="truncate">💧 {rental.waterFacility}</span>
                      </div>
                    )}
                    {rental.parking && (
                      <div className="flex items-center gap-1.5 bg-slate-50 p-2 rounded-xl">
                        <span className="truncate">🅿️ {rental.parking}</span>
                      </div>
                    )}
                  </div>

                  {Number(rental.depositAmount || 0) > 0 && (
                    <div className="text-[11px] text-slate-500 font-medium">
                      {t('Deposit / Advance:', 'అడ్వాన్స్:')} <span className="font-bold text-slate-800">₹{Number(rental.depositAmount).toLocaleString('en-IN')}</span>
                    </div>
                  )}

                  <p className="text-xs text-slate-600 line-clamp-3 leading-relaxed">
                    {rental.description}
                  </p>
                </div>
              </div>

              {/* Owner Controls (Mark Rented / Available / Delete) */}
              {user?.uid && rental.ownerUid === user.uid && (
                <div className="px-4 py-2.5 bg-amber-50/70 border-t border-amber-200 flex items-center justify-between gap-2 text-[11px]">
                  <button
                    type="button"
                    onClick={async () => {
                      const nextStatus = rental.status === 'rented' ? 'available' : 'rented';
                      await updateHouseRental(rental.id, { status: nextStatus });
                      loadRentals();
                    }}
                    className="px-3 py-1 rounded-lg bg-slate-900 text-white font-bold hover:bg-slate-700 transition cursor-pointer"
                  >
                    {rental.status === 'rented'
                      ? t('Mark Available', 'అందుబాటులో ఉంది')
                      : t('Mark as Rented', 'అద్దెకు ఇవ్వబడింది')}
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      if (!confirm(t('Delete this rental listing?', 'ఈ అద్దె పోస్ట్‌ను తొలగించాలా?'))) return;
                      await deleteHouseRental(rental.id);
                      loadRentals();
                    }}
                    className="px-3 py-1 rounded-lg bg-rose-100 text-rose-700 font-bold hover:bg-rose-200 transition cursor-pointer"
                  >
                    {t('Delete', 'తొలగించు')}
                  </button>
                </div>
              )}

              {/* Call & WhatsApp Actions (Hidden when Rented Out) */}
              {rental.status === 'rented' ? (
                <div className="p-4 bg-rose-50 border-t border-rose-100 text-center text-xs font-extrabold text-rose-700">
                  {t('Currently Rented Out', 'ఇప్పటికే అద్దెకు ఇవ్వబడింది')}
                </div>
              ) : (
                <div className="p-4 bg-slate-50 border-t border-slate-100 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setAppModalAction('call landlords directly on To-Let listings');
                      setAppModalOpen(true);
                    }}
                    className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-bold text-xs transition shadow-sm whitespace-nowrap cursor-pointer"
                  >
                    <Phone className="w-3.5 h-3.5 shrink-0" />
                    <span>{t('Call Owner', 'కాల్ చేయండి')}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setAppModalAction('chat with landlords on WhatsApp');
                      setAppModalOpen(true);
                    }}
                    className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition shadow-sm whitespace-nowrap cursor-pointer"
                  >
                    <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>WhatsApp</span>
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Lightbox Photo Viewer Modal */}
      {lightboxOpen && lightboxImages.length > 0 && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/85 backdrop-blur-xs">
          <div className="relative max-w-4xl w-full flex flex-col items-center">
            <div className="w-full flex items-center justify-between mb-3 text-white text-xs font-bold">
              <span>{lightboxImages.length > 1 ? `Photo ${lightboxIndex + 1} / ${lightboxImages.length}` : 'Property Photo'}</span>
              <button
                type="button"
                aria-label="Close photo viewer"
                onClick={() => setLightboxOpen(false)}
                className="p-2 text-white hover:text-slate-300 transition cursor-pointer"
              >
                <X className="w-6 h-6" />
              </button>
            </div>
            <img
              src={lightboxImages[lightboxIndex] || lightboxImages[0]}
              alt={`Rental House ${lightboxIndex + 1}`}
              className="w-full max-h-[75vh] object-contain rounded-2xl shadow-2xl"
            />
            {lightboxImages.length > 1 && (
              <div className="flex items-center gap-3 mt-4">
                <button
                  type="button"
                  disabled={lightboxIndex === 0}
                  onClick={() => setLightboxIndex((i) => Math.max(0, i - 1))}
                  className="px-4 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold disabled:opacity-30 cursor-pointer"
                >
                  ← Prev
                </button>
                <button
                  type="button"
                  disabled={lightboxIndex >= lightboxImages.length - 1}
                  onClick={() => setLightboxIndex((i) => Math.min(lightboxImages.length - 1, i + 1))}
                  className="px-4 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold disabled:opacity-30 cursor-pointer"
                >
                  Next →
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Post Rental Property Modal */}
      {postModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 sm:p-8 shadow-2xl relative space-y-6">
            <button
              type="button"
              aria-label="Close post rental modal"
              onClick={() => setPostModalOpen(false)}
              className="absolute top-5 right-5 p-2 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-700 transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-teal-700 uppercase">
                <Home className="w-4 h-4" />
                <span>{t('Landlord Portal', 'ఇంటి యజమానుల పోర్టల్')}</span>
              </div>
              <h3 className="text-2xl font-black text-slate-900">
                {t('Post To-Let / Rent Property', 'టూ-లెట్ / అద్దె ఇంటిని పోస్ట్ చేయండి')}
              </h3>
              <p className="text-xs text-slate-500">
                {t(
                  'Reach thousands of families and tenants searching for rental homes in Kurnool City.',
                  'కర్నూలు నగరంలో అద్దె ఇళ్ల కోసం వెతుకుతున్న వేలాది మందికి మీ ఇంటిని చూపించండి.'
                )}
              </p>
            </div>

            {postSuccess ? (
              <div className="p-8 text-center space-y-3 bg-emerald-50 rounded-2xl border border-emerald-200">
                <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
                <h4 className="font-extrabold text-emerald-900 text-base">
                  {t('Property Published Successfully!', 'మీ ఇల్లు విజయవంతంగా పబ్లిష్ అయింది!')}
                </h4>
                <p className="text-xs text-emerald-700">
                  {t('Tenants in Kurnool can now view your listing and call you directly.', 'కర్నూలు ప్రజలు ఇప్పుడు మీ ఇంటిని చూసి నేరుగా కాల్ చేయగలరు.')}
                </p>
              </div>
            ) : (
              <form onSubmit={handlePostRental} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {t('Property Title *', 'ఇంటి శీర్షిక *')}
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={100}
                    placeholder={t('e.g. 2 BHK Spacious East Facing Flat on 1st Floor', 'ఉదా: 2 BHK విశాలమైన తూర్పు ముఖం ఫ్లాట్')}
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-hidden focus:border-teal-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      {t('Size / BHK *', 'పరిమాణం / BHK *')}
                    </label>
                    <select
                      value={bhk}
                      onChange={(e) => setBhk(e.target.value as any)}
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-hidden focus:border-teal-500 bg-white"
                    >
                      {['1 RK', '1 BHK', '2 BHK', '3 BHK', '4+ BHK', 'Commercial'].map((b) => (
                        <option key={b} value={b}>{b}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      {t('Monthly Rent (₹) *', 'నెలవారీ అద్దె (₹) *')}
                    </label>
                    <input
                      type="number"
                      required
                      min={0}
                      max={1000000}
                      placeholder="e.g. 9500"
                      value={monthlyRent}
                      onChange={(e) => setMonthlyRent(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-hidden focus:border-teal-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      {t('Advance / Deposit (₹)', 'అడ్వాన్స్ / డిపాజిట్ (₹)')}
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={10000000}
                      placeholder="e.g. 25000"
                      value={deposit}
                      onChange={(e) => setDeposit(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-hidden focus:border-teal-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      {t('Tenant Preference', 'ఎవరికి ఇవ్వాలనుకుంటున్నారు?')}
                    </label>
                    <select
                      value={tenantPreference}
                      onChange={(e) => setTenantPreference(e.target.value as any)}
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-hidden focus:border-teal-500 bg-white"
                    >
                      <option value="Family Only">{t('Family Only', 'కుటుంబాలకు మాత్రమే')}</option>
                      <option value="Bachelors">{t('Bachelors', 'బ్యాచిలర్స్')}</option>
                      <option value="Any / All">{t('Any / All', 'ఎవరికైనా')}</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {t('Area / Locality in Kurnool *', 'కర్నూలులోని ప్రాంతం *')}
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={80}
                    placeholder={t('e.g. Gayatri Estate, B Camp, Nandyal Checkpost', 'ఉదా: గాయత్రి ఎస్టేట్, బి క్యాంప్, చెక్ పోస్ట్')}
                    value={area}
                    onChange={(e) => setArea(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-hidden focus:border-teal-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      {t('Contact Phone *', 'సంప్రదించాల్సిన ఫోన్ నంబర్ *')}
                    </label>
                    <input
                      type="tel"
                      required
                      maxLength={10}
                      placeholder="98480XXXXX"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-hidden focus:border-teal-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      {t('WhatsApp Number', 'వాట్సాప్ నంబర్')}
                    </label>
                    <input
                      type="tel"
                      maxLength={10}
                      placeholder="98480XXXXX"
                      value={whatsapp}
                      onChange={(e) => setWhatsapp(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-hidden focus:border-teal-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      {t('Furnishing', 'ఫర్నిషింగ్')}
                    </label>
                    <select
                      value={furnishing}
                      onChange={(e) => setFurnishing(e.target.value as any)}
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-hidden focus:border-teal-500 bg-white"
                    >
                      <option value="Unfurnished">{t('Unfurnished', 'అన్‌ఫర్నిష్డ్')}</option>
                      <option value="Semi-Furnished">{t('Semi-Furnished', 'సెమీ-ఫర్నిష్డ్')}</option>
                      <option value="Fully Furnished">{t('Fully Furnished', 'ఫుల్లీ ఫర్నిష్డ్')}</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      {t('Parking (Optional)', 'పార్కింగ్ (ఐచ్ఛికం)')}
                    </label>
                    <input
                      type="text"
                      maxLength={80}
                      placeholder={t('e.g. Bike & Car Parking', 'ఉదా: బైక్ & కార్ పార్కింగ్')}
                      value={parking}
                      onChange={(e) => setParking(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-hidden focus:border-teal-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {t('Water Facility (Optional)', 'నీటి సదుపాయం (ఐచ్ఛికం)')}
                  </label>
                  <input
                    type="text"
                    maxLength={80}
                    placeholder={t('e.g. Borewell + Municipal Water', 'ఉదా: బోరు + మున్సిపల్ నీరు')}
                    value={waterFacility}
                    onChange={(e) => setWaterFacility(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-hidden focus:border-teal-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {t('Property Photos (Optional, up to 4)', 'ఇంటి ఫోటోలు (ఐచ్ఛికం, గరిష్టంగా 4)')}
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={(e) => {
                      const files = Array.from(e.target.files || []).slice(0, 4);
                      setPhotoFiles(files);
                    }}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-slate-50 cursor-pointer"
                  />
                  {photoFiles.length > 0 && (
                    <p className="text-[11px] text-emerald-700 font-semibold mt-1">
                      {photoFiles.length} {photoFiles.length === 1 ? 'photo' : 'photos'} selected
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {t('Property Description & Amenities', 'ఇంటి వివరాలు & సదుపాయాలు')}
                  </label>
                  <textarea
                    rows={3}
                    maxLength={500}
                    placeholder={t('e.g. 24/7 water, bike parking, east facing, near temple, peaceful road', 'ఉదా: 24 గంటల నీటి సరఫరా, పార్కింగ్, శాంతియుత వాతావరణం')}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-hidden focus:border-teal-500"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3 rounded-2xl bg-teal-700 hover:bg-teal-800 text-white font-bold text-xs transition shadow-md shadow-teal-200 cursor-pointer disabled:opacity-50"
                >
                  {submitting ? t('Publishing Property...', 'పబ్లిష్ అవుతోంది...') : t('Publish To-Let Property', 'అద్దె ఇంటిని పబ్లిష్ చేయండి')}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* App Install Required Modal */}
      <AppInstallModal
        isOpen={appModalOpen}
        onClose={() => setAppModalOpen(false)}
        actionName={appModalAction}
      />
    </div>
  );
}

