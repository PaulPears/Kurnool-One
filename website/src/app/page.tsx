import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  alternates: {
    canonical: 'https://kurnoolone.com',
  },
};
import Image from 'next/image';
import { getTodayWorkingHours } from '@/utils/workingHoursHelper';
import {
  Search,
  MapPin,
  Star,
  Phone,
  MessageCircle,
  ExternalLink,
  ShieldCheck,
  ArrowRight,
  Sparkles,
  Utensils,
  HeartPulse,
  ShoppingBag,
  Wrench,
  GraduationCap,
  Car,
  Hotel,
  Shirt,
  Smartphone,
  Pill,
  Building2,
  Compass,
  Tag,
  Clock,
  UserCheck,
  Calendar,
  CheckCircle2,
  TrendingUp,
  Award,
  Zap,
  Briefcase,
  ChevronRight,
  Percent,
  Home,
  Newspaper,
} from 'lucide-react';
import {
  MASTER_CATEGORIES,
  fetchBusinesses,
  fetchProfessionals,
  fetchOffers,
  fetchMarketplaceItems,
} from '@/services/directoryService';
import AppDownloadBanner from '@/components/AppDownloadBanner';

export const revalidate = 300; // ISR cache for 5 minutes (5x lower Firebase cost)

export default async function HomePage() {
  const [businesses, professionals, offers, bazaarItems] = await Promise.all([
    fetchBusinesses(),
    fetchProfessionals(),
    fetchOffers(),
    fetchMarketplaceItems(),
  ]);

  // Priority visibility rules: Strictly active Featured/Premium businesses only (exclude Free, Standard & Expired)
  const nowMs = Date.now();
  const featuredBusinesses = businesses.filter((b) => {
    const isExpired = b.planExpiresAt ? new Date(b.planExpiresAt).getTime() < nowMs : false;
    if (isExpired) return false;
    const isStandard = b.tier === 'standard' || (b.planId as string) === 'biz_standard' || b.planId === 'monthly';
    if (isStandard) return false;
    return b.tier === 'featured' || b.tier === 'premium' || b.planId === 'premium' || b.planId === 'yearly' || (b.planId as string) === 'biz_premium';
  });
  const displayedBusinesses = featuredBusinesses.slice(0, 6);

  // Strictly active, non-expired Elite Pros ONLY (exclude Free, Standard Pro & Expired)
  const featuredPros = professionals.filter((p) => {
    const isExpired = p.planExpiresAt ? new Date(p.planExpiresAt).getTime() < nowMs : false;
    if (isExpired) return false;
    const isStandard = p.tier === 'standard' || p.planId === 'pro_standard' || p.planId === 'half_yearly' || p.planId === 'monthly';
    if (isStandard) return false;
    return (
      p.tier === 'featured' ||
      p.tier === 'premium' ||
      p.planId === 'pro_elite' ||
      p.planId === 'pro_premium' ||
      p.planId === 'yearly' ||
      p.planId === 'elite'
    );
  });
  const displayedPros = featuredPros.slice(0, 4);

  const categoryIcons: Record<string, React.ReactNode> = {
    restaurants_cafes: <Utensils className="w-5 h-5 text-amber-600" />,
    hotels_lodges: <Hotel className="w-5 h-5 text-indigo-600" />,
    supermarkets_groceries: <ShoppingBag className="w-5 h-5 text-emerald-600" />,
    clothing_fashion: <Shirt className="w-5 h-5 text-pink-600" />,
    electronics_mobiles: <Smartphone className="w-5 h-5 text-blue-600" />,
    hospitals_clinics: <HeartPulse className="w-5 h-5 text-rose-600" />,
    pharmacies_medical: <Pill className="w-5 h-5 text-red-600" />,
    educational_institutions: <GraduationCap className="w-5 h-5 text-cyan-600" />,
    automobile_dealers: <Car className="w-5 h-5 text-orange-600" />,
    automobile_service: <Wrench className="w-5 h-5 text-amber-600" />,
    real_estate: <Building2 className="w-5 h-5 text-teal-600" />,
    home_services_repairs: <Wrench className="w-5 h-5 text-sky-600" />,
  };

  return (
    <div>
      {/* ─── 1. AUTHENTIC HERO SECTION ────────────────────────────────────────── */}
      <section className="relative bg-gradient-to-b from-blue-900 via-blue-800 to-indigo-950 text-white pt-16 pb-24 px-4 sm:px-8">
        <div className="max-w-5xl mx-auto text-center space-y-6">

          {/* Civic Badge */}
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/20 text-blue-200 text-xs font-bold tracking-wide whitespace-nowrap">
            <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
            <span>Kurnool City Local Directory</span>
          </div>

          {/* Heading */}
          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-tight">
            Find Anything in Kurnool.{' '}
            <span className="text-amber-400">Fast &amp; Direct.</span>
          </h1>

          <p className="text-blue-100 text-sm sm:text-base max-w-2xl mx-auto font-normal leading-relaxed">
            Search local businesses, skilled professionals, rent houses, city updates, heritage spots, and local offers across Kurnool.
          </p>

          {/* Practical Search Box */}
          <div className="pt-2 max-w-3xl mx-auto">
            <form
              action="/directory"
              method="GET"
              className="flex flex-col sm:flex-row items-center gap-2 p-2 bg-white rounded-2xl shadow-xl border border-slate-200"
            >
              <div className="flex items-center gap-3 w-full px-3 py-2 sm:py-0">
                <Search className="w-5 h-5 text-slate-400 shrink-0" />
                <input
                  type="text"
                  name="q"
                  placeholder="Search Biryani, Sarees, Hospital, Electrician, Plumber..."
                  className="w-full text-slate-900 placeholder-slate-400 text-sm font-medium outline-none"
                />
              </div>

              <button
                type="submit"
                className="w-full sm:w-auto px-7 py-3 bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-black rounded-xl transition shadow-md shadow-blue-600/30 flex items-center justify-center gap-2 shrink-0 cursor-pointer whitespace-nowrap"
              >
                <span>Search</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>

        {/* Civic Trust Strip */}
        <div className="max-w-4xl mx-auto mt-12 grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { count: '36', label: 'Commercial Categories' },
            { count: '30+', label: 'Professional Skills' },
            { count: 'Direct', label: 'Call & WhatsApp' },
            { count: '₹0', label: 'Commission to Middlemen' },
          ].map((stat, idx) => (
            <div key={idx} className="bg-white/10 backdrop-blur-sm border border-white/15 rounded-xl p-3 text-center">
              <div className="text-xl sm:text-2xl font-black text-amber-400">{stat.count}</div>
              <div className="text-[11px] text-blue-200 font-semibold mt-0.5">{stat.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* ─── 2. QUICK CIVIC ROW & EXPLORE CATEGORIES (WHITE BAND) ──────────── */}
      <div className="bg-white border-b border-slate-200 py-10 sm:py-14 space-y-12">
        <section className="max-w-7xl mx-auto px-4 sm:px-8">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
            <Link
              href="/pricing"
              className="p-4 rounded-2xl bg-gradient-to-br from-amber-50 to-orange-100 border border-amber-200/80 hover:shadow-lg transition flex items-center gap-3.5 group"
            >
              <div className="w-10 h-10 rounded-xl bg-amber-600 text-white flex items-center justify-center shrink-0 shadow-sm group-hover:scale-105 transition">
                <Sparkles className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <span className="text-[11px] font-bold text-amber-700 uppercase tracking-wider block whitespace-nowrap">Grow Business</span>
                <span className="text-sm font-extrabold text-slate-900 block leading-tight whitespace-nowrap">Plans &amp; Pricing</span>
              </div>
            </Link>

            <Link
              href="/rent"
              className="p-4 rounded-2xl bg-gradient-to-br from-teal-50 to-emerald-100 border border-teal-200/80 hover:shadow-lg transition flex items-center gap-3.5 group"
            >
              <div className="w-10 h-10 rounded-xl bg-teal-700 text-white flex items-center justify-center shrink-0 shadow-sm group-hover:scale-105 transition">
                <Home className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <span className="text-[11px] font-bold text-teal-700 uppercase tracking-wider block whitespace-nowrap">No Brokerage</span>
                <span className="text-sm font-extrabold text-slate-900 block leading-tight whitespace-nowrap">Rent Houses</span>
              </div>
            </Link>

            <Link
              href="/news"
              className="p-4 rounded-2xl bg-gradient-to-br from-blue-50 to-indigo-100 border border-blue-200/80 hover:shadow-lg transition flex items-center gap-3.5 group"
            >
              <div className="w-10 h-10 rounded-xl bg-blue-700 text-white flex items-center justify-center shrink-0 shadow-sm group-hover:scale-105 transition">
                <Newspaper className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <span className="text-[11px] font-bold text-blue-700 uppercase tracking-wider block whitespace-nowrap">Featured</span>
                <span className="text-sm font-extrabold text-slate-900 block leading-tight whitespace-nowrap">City Updates</span>
              </div>
            </Link>

            <Link
              href="/offers"
              className="p-4 rounded-2xl bg-gradient-to-br from-amber-50 to-orange-100 border border-amber-200/80 hover:shadow-lg transition flex items-center gap-3.5 group"
            >
              <div className="w-10 h-10 rounded-xl bg-amber-600 text-white flex items-center justify-center shrink-0 shadow-sm group-hover:scale-105 transition">
                <Tag className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <span className="text-[11px] font-bold text-amber-700 uppercase tracking-wider block whitespace-nowrap">Offers</span>
                <span className="text-sm font-extrabold text-slate-900 block leading-tight whitespace-nowrap">Offers &amp; Bazaar</span>
              </div>
            </Link>
          </div>
        </section>

        {/* ─── 2. QUICK EXPLORE CATEGORIES ──────────────────────────────────── */}
        <section className="max-w-7xl mx-auto px-4 sm:px-8">
          <div className="flex items-center justify-between mb-8">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-black uppercase tracking-wider text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded-full border border-blue-100">
                  Local Businesses
                </span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight mt-1">
                Businesses & Local Services
              </h2>
              <p className="text-slate-500 text-xs sm:text-sm mt-0.5">
                Browse local stores, restaurants, hospitals and services in Kurnool.
              </p>
            </div>

            <Link
              href="/directory"
              className="hidden sm:flex items-center gap-1.5 text-xs font-bold text-blue-600 hover:text-blue-800 transition"
            >
              <span>View All 36 Categories</span>
              <ChevronRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3 sm:gap-4">
            {MASTER_CATEGORIES.slice(0, 12).map((cat) => (
              <Link
                key={cat.id}
                href={`/directory?category=${cat.id}`}
                className="bg-white border border-slate-200 rounded-2xl p-4 hover:border-blue-400 hover:shadow-md transition group text-center flex flex-col items-center justify-center gap-2"
              >
                <div
                  className="w-12 h-12 rounded-xl flex items-center justify-center transition group-hover:scale-105"
                  style={{ backgroundColor: `${cat.color || '#2563EB'}18` }}
                >
                  {categoryIcons[cat.id] || <Building2 className="w-5 h-5" style={{ color: cat.color || '#2563EB' }} />}
                </div>
                <div>
                  <h3 className="text-xs font-bold text-slate-900 group-hover:text-blue-600 transition line-clamp-1">
                    {cat.name_en}
                  </h3>
                  <p className="text-[10px] text-slate-400 font-medium mt-0.5 line-clamp-1">
                    {cat.name_te}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      </div>

      {/* ─── 3. FEATURED BUSINESSES SPOTLIGHT (SLATE BAND) ─────────────────── */}
      <div className="bg-slate-100 border-b border-slate-200 py-12 sm:py-16">
        <section className="max-w-7xl mx-auto px-4 sm:px-8">
          <div className="flex items-center justify-between mb-8 mt-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-black uppercase tracking-wider text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded-full border border-amber-200">
                  👑 Featured Listings
                </span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight mt-1">
                Featured Businesses in Kurnool
              </h2>
              <p className="text-slate-500 text-xs sm:text-sm mt-0.5">
                Popular local stores with real operating hours and direct contact numbers.
              </p>
            </div>

            <Link
              href="/directory"
              className="hidden sm:flex items-center gap-1.5 text-xs font-bold text-blue-600 hover:text-blue-800 transition"
            >
              <span>Explore All Businesses</span>
              <ChevronRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {displayedBusinesses.map((biz) => {
              const imgUrl = biz.coverImage || biz.bannerUrl || (biz as any).thumbnailUrl || (biz as any).logoUrl || (biz.images && biz.images[0]);
              return (
                <div
                  key={biz.id}
                  className="bg-[#FFFDF5] border-2 border-amber-400 rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition flex flex-col justify-between"
                >
                  <Link href={`/business/${biz.id}`} className="block group flex-1">
                    {/* Image / Banner */}
                    <div className="relative h-48 w-full bg-slate-100 overflow-hidden">
                      {imgUrl ? (
                        <Image
                          src={imgUrl}
                          alt={biz.name_en}
                          fill
                          unoptimized
                          className="object-cover group-hover:scale-105 transition duration-300"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-slate-300">
                          <Building2 className="w-12 h-12" />
                        </div>
                      )}

                      {/* Featured Pill */}
                      <div className="absolute top-3 left-3 bg-white/95 backdrop-blur-sm px-2.5 py-1 rounded-full text-[10px] font-bold text-amber-700 flex items-center gap-1 shadow-sm border border-amber-200">
                        <span>👑 Featured</span>
                      </div>

                      {/* Rating */}
                      <div className="absolute top-3 right-3 bg-white/95 backdrop-blur-sm px-2 py-1 rounded-lg text-[11px] font-bold text-slate-800 flex items-center gap-1 shadow-sm border border-slate-200">
                        <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                        <span>{biz.ratingCount && biz.ratingCount > 0 ? Number(biz.ratingAvg || 5).toFixed(1) : 'New'}</span>
                      </div>
                    </div>

                    {/* Content */}
                    <div className="p-5 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-blue-600 truncate">
                          {MASTER_CATEGORIES.find((c) => c.id === biz.categoryId)?.name_en ||
                            (biz.categoryId || 'General').replace(/_/g, ' ')}
                        </span>
                        <span className="text-[11px] font-semibold text-emerald-600 flex items-center gap-1 shrink-0">
                          <Clock className="w-3 h-3" />
                          {getTodayWorkingHours(biz.operatingHours as any, biz.timing) || 'Open Today'}
                        </span>
                      </div>

                      <h3 className="text-lg font-black text-slate-900 group-hover:text-blue-700 tracking-tight line-clamp-1 transition">
                        {biz.name_en}
                      </h3>

                      <p className="text-xs text-slate-500 font-medium flex items-center gap-1 line-clamp-1">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>{biz.address}</span>
                      </p>

                      <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed pt-1">
                        {biz.description_en}
                      </p>
                    </div>
                  </Link>

                  {/* Action Buttons */}
                  <div className="p-4 pt-3 border-t border-slate-100 flex items-center gap-2">
                    <a
                      href={`tel:${biz.phone}`}
                      className="py-2.5 px-3 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold flex items-center justify-center gap-1.5 transition whitespace-nowrap"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      <span>Call</span>
                    </a>

                    {biz.whatsapp && (
                      <a
                        href={`https://wa.me/${(() => { const d = (biz.whatsapp || '').replace(/[^0-9]/g, ''); return d.startsWith('91') && d.length > 10 ? d : `91${d.slice(-10)}`; })()}`}
                        target="_blank"
                        rel="noreferrer"
                        className="py-2.5 px-3 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-bold flex items-center justify-center gap-1.5 transition whitespace-nowrap"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>WhatsApp</span>
                      </a>
                    )}

                    <Link
                      href={`/business/${biz.id}`}
                      className="flex-1 py-2.5 px-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center justify-center gap-1 transition whitespace-nowrap"
                    >
                      <span>View Profile →</span>
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* ─── 4. SKILLED PROFESSIONALS & CREATORS (TEAL BAND) ──────────────── */}
      <div className="bg-teal-50/70 border-b border-teal-200/70 py-12 sm:py-16">
        <section className="max-w-7xl mx-auto px-4 sm:px-8">
          <div className="text-slate-900">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-8">
              <div>
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-100 text-teal-800 text-xs font-bold tracking-wide mb-2 border border-teal-200">
                  <Briefcase className="w-3.5 h-3.5 text-teal-700" />
                  <span>Professionals</span>
                </div>
                <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                  Connect with Kurnool&apos;s Top Professionals
                </h2>
                <p className="text-slate-600 text-xs sm:text-sm mt-1 max-w-xl">
                  Doctors, Lawyers, IT Developers, Influencers, Teachers, and Technicians serving Kurnool.
                </p>
              </div>

              <Link
                href="/directory?tab=professionals"
                className="py-2.5 px-5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-black shadow-md transition shrink-0 whitespace-nowrap"
              >
                Browse All 28+ Pro Categories →
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {displayedPros.map((pro) => (
                <div
                  key={pro.id}
                  className="bg-[#FFFDF5] text-slate-900 rounded-2xl p-5 shadow-sm border-2 border-amber-400 hover:shadow-md transition space-y-3 flex flex-col justify-between"
                >
                  <Link href={`/professional/${pro.id}`} className="block group">
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="inline-flex items-center gap-1 bg-amber-100 text-amber-800 text-[10px] font-black px-2 py-0.5 rounded-full border border-amber-300">
                        👑 ELITE PRO
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      {pro.avatarUrl ? (
                        <img
                          src={pro.avatarUrl}
                          alt={pro.fullName}
                          className="w-12 h-12 rounded-xl object-cover shrink-0 border border-teal-200"
                        />
                      ) : (
                        <div className="w-12 h-12 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center font-black text-lg shrink-0">
                          {pro.fullName.charAt(0)}
                        </div>
                      )}
                      <div>
                        <h4 className="font-bold text-sm text-slate-900 group-hover:text-teal-700 line-clamp-1 transition">{pro.fullName}</h4>
                        <p className="text-[11px] text-teal-700 font-semibold line-clamp-1">{pro.category}</p>
                      </div>
                    </div>

                    <div className="pt-3 space-y-1.5 text-xs text-slate-600">
                      <div className="flex items-center justify-between">
                        <span className="text-slate-400 font-medium">Starting Fee:</span>
                        <span className="font-bold text-slate-900">{pro.visitingCharges || '₹150'}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-400 font-medium">Experience:</span>
                        <span className="font-bold text-slate-900">{pro.experienceYears || 3}+ Years</span>
                      </div>
                    </div>
                  </Link>

                  <div className="pt-2 border-t border-slate-100 space-y-2">
                    <Link
                      href={`/professional/${pro.id}`}
                      className="w-full py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold text-center transition block whitespace-nowrap"
                    >
                      View Profile →
                    </Link>
                    <div className="flex items-center gap-2">
                      <a
                        href={`tel:${pro.phone}`}
                        className="flex-1 py-2 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-800 text-xs font-bold text-center transition flex items-center justify-center gap-1 whitespace-nowrap"
                      >
                        <Phone className="w-3.5 h-3.5" />
                        <span>Call</span>
                      </a>
                      {pro.whatsapp && (
                        <a
                          href={`https://wa.me/${(() => { const d = (pro.whatsapp || '').replace(/[^0-9]/g, ''); return d.startsWith('91') && d.length > 10 ? d : `91${d.slice(-10)}`; })()}`}
                          target="_blank"
                          rel="noreferrer"
                          className="flex-1 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-bold text-center transition flex items-center justify-center gap-1 whitespace-nowrap"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          <span>WhatsApp</span>
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>

      {/* ─── 5. EXCLUSIVE CITY DEALS & OFFERS (WARM AMBER BAND) ───────────── */}
      <div className="bg-amber-50/60 border-b border-amber-200/70 py-12 sm:py-16">
        <section className="max-w-7xl mx-auto px-4 sm:px-8">
          <div className="flex items-center justify-between mb-8">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-black uppercase tracking-wider text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded-full border border-amber-200">
                  Special Discounts
                </span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight mt-1">
                Active Offers & Savings in Kurnool
              </h2>
              <p className="text-slate-500 text-xs sm:text-sm mt-0.5">
                Local offers and discounts from Kurnool businesses & professionals.
              </p>
            </div>

            <Link
              href="/offers"
              className="hidden sm:flex items-center gap-1.5 text-xs font-bold text-amber-600 hover:text-amber-800 transition"
            >
              <span>View All Deals</span>
              <ChevronRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {offers.slice(0, 3).map((offer) => (
              <div
                key={offer.id}
                className="bg-white border border-amber-200/80 rounded-2xl p-5 shadow-sm space-y-3 relative overflow-hidden"
              >
                <div className="flex items-center justify-between">
                  <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-900 text-xs font-black">
                    {offer.discountText}
                  </span>
                  <span className="text-[11px] font-semibold text-slate-400">
                    {offer.validUntil}
                  </span>
                </div>

                <div>
                  <h3 className="font-black text-slate-900 text-base">{offer.title_en}</h3>
                  <p className="text-xs font-bold text-blue-600 mt-0.5">{offer.businessName}</p>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">{offer.description_en}</p>
                </div>

                <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                  <span className="text-slate-400 font-medium">Show offer at store</span>
                  <Link
                    href={
                      offer.businessId
                        ? (offer.description_en || '').toLowerCase().includes('service offer by')
                          ? `/professional/${offer.businessId}`
                          : `/business/${offer.businessId}`
                        : '/offers'
                    }
                    className="font-bold text-blue-600 hover:underline"
                  >
                    {offer.businessId ? 'View Profile →' : 'View Offer →'}
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* ─── 6. KURNOOL BAZAAR • BUY & SELL (WHITE BAND) ─────────────────── */}
      {bazaarItems.length > 0 && (
        <div className="bg-white border-b border-slate-200 py-12 sm:py-16">
          <section className="max-w-7xl mx-auto px-4 sm:px-8">
            <div className="flex items-center justify-between mb-8">
              <div>
                <span className="text-xs font-black uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                  Kurnool Bazaar
                </span>
                <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight mt-1">
                  Kurnool Bazaar • Buy &amp; Sell
                </h2>
                <p className="text-slate-500 text-xs sm:text-sm mt-0.5">
                  Fresh local products, electronics, vehicles &amp; services from Kurnool sellers.
                </p>
              </div>
              <Link
                href="/offers?tab=bazaar"
                className="hidden sm:flex items-center gap-1.5 text-xs font-bold text-emerald-700 hover:text-emerald-900 transition whitespace-nowrap"
              >
                <span>Explore Kurnool Bazaar</span>
                <ChevronRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {bazaarItems.slice(0, 8).map((item) => {
                const photo = item.imageUrl || (item.images && item.images[0]);
                return (
                  <Link
                    key={item.id}
                    href="/offers?tab=bazaar"
                    className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs hover:shadow-md hover:border-emerald-400 transition group flex flex-col"
                  >
                    <div className="relative h-36 sm:h-40 w-full bg-slate-100 overflow-hidden">
                      {photo ? (
                        <img
                          src={photo}
                          alt={item.title_en}
                          className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                          loading="lazy"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-slate-300">
                          <ShoppingBag className="w-8 h-8" />
                        </div>
                      )}
                      <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded-lg bg-emerald-600 text-white text-xs font-black shadow-sm">
                        {item.price}
                      </span>
                    </div>
                    <div className="p-3.5 space-y-1">
                      <h3 className="text-xs sm:text-sm font-bold text-slate-900 line-clamp-1 group-hover:text-emerald-700 transition">
                        {item.title_en}
                      </h3>
                      <p className="text-[11px] text-slate-500 line-clamp-1">
                        {item.area || 'Kurnool'} • {item.category}
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* ─── 7. KURNOOL ONE PARTNER PROGRAM BANNER ───────────────────────── */}
      <div className="bg-amber-50/70 border-b border-amber-200/70 py-10">
        <section className="max-w-7xl mx-auto px-4 sm:px-8">
          <div className="bg-white rounded-3xl border border-amber-200 shadow-sm p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="space-y-1.5 max-w-2xl">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-amber-800 bg-amber-100 px-3 py-1 rounded-full border border-amber-200">
                🤝 Kurnool One Partner Program
              </span>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                Earn ₹50 – ₹250 Commission Per Paid Listing in Kurnool
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Refer local businesses and professionals to Kurnool One with your unique Partner Code and receive monthly UPI payouts on new listings &amp; renewals.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Link
                href="/partner"
                className="px-5 py-3 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-black shadow-md transition whitespace-nowrap"
              >
                Open Partner Dashboard →
              </Link>
              <Link
                href="/partner-terms"
                className="px-4 py-3 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 text-xs font-bold transition whitespace-nowrap"
              >
                View Commission Tiers
              </Link>
            </div>
          </div>
        </section>
      </div>

      {/* ─── 8. APP DOWNLOAD BANNER ───────────────────────────────────────── */}
      <div className="bg-slate-100 py-8">
        <section className="max-w-7xl mx-auto px-4 sm:px-8">
          <AppDownloadBanner />
        </section>
      </div>
    </div>
  );
}
