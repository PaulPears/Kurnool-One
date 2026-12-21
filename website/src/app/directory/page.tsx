import React from 'react';
import Link from 'next/link';
import {
  Search,
  MapPin,
  Star,
  Phone,
  MessageCircle,
  Globe,
  ShieldCheck,
  Building2,
  Clock,
  ArrowRight,
  UserCheck,
  ExternalLink,
  Sparkles,
  Share2,
} from 'lucide-react';
import {
  MASTER_CATEGORIES,
  PROFESSIONAL_CATEGORIES,
  fetchBusinesses,
  fetchProfessionals,
  BusinessItem,
  ProfessionalItem,
} from '@/services/directoryService';
import { getTodayWorkingHours } from '@/utils/workingHoursHelper';

const InstagramIcon = ({ className }: { className?: string }) => (
  <svg className={className || "w-3 h-3"} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
    <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
  </svg>
);

const YoutubeIcon = ({ className }: { className?: string }) => (
  <svg className={className || "w-3 h-3"} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17" />
    <polygon points="10 15 15 12 10 9 10 15" />
  </svg>
);

const LinkedinIcon = ({ className }: { className?: string }) => (
  <svg className={className || "w-3 h-3"} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
    <rect x="2" y="9" width="4" height="12" />
    <circle cx="4" cy="4" r="2" />
  </svg>
);

interface DirectoryPageProps {
  searchParams: Promise<{
    category?: string;
    q?: string;
    tab?: string;
  }>;
}

export default async function DirectoryPage({
  searchParams,
}: DirectoryPageProps) {
  const { category = 'all', q = '', tab = 'businesses' } = await searchParams;

  const isProsTab = tab === 'professionals';
  const [businesses, professionals] = await Promise.all([
    isProsTab ? Promise.resolve([]) : fetchBusinesses(category, q),
    isProsTab ? fetchProfessionals() : Promise.resolve([]),
  ]);

  const selectedBusinessCat = MASTER_CATEGORIES.find((c) => c.id === category);
  const selectedProCat = PROFESSIONAL_CATEGORIES.find((c) => c.id === category);

  // Filter professionals client-side by search query and category
  const filteredPros = professionals.filter((p) => {
    const matchesCategory =
      category === 'all' ||
      p.category?.toLowerCase() === selectedProCat?.name_en?.toLowerCase() ||
      p.category?.toLowerCase() === category.toLowerCase();

    const matchesQuery =
      !q ||
      (p.fullName || '').toLowerCase().includes(q.toLowerCase()) ||
      (p.category || '').toLowerCase().includes(q.toLowerCase()) ||
      (p.description && p.description.toLowerCase().includes(q.toLowerCase())) ||
      (p.serviceAreas && p.serviceAreas.some((a) => (a || '').toLowerCase().includes(q.toLowerCase())));

    return matchesCategory && matchesQuery;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-8 py-10 space-y-8">
      {/* Page Header - Clean Professional Corporate Style */}
      <div className="relative overflow-hidden rounded-3xl bg-white border border-slate-200 text-slate-900 p-5 sm:p-12 shadow-sm">
        <div className="relative z-10 max-w-3xl space-y-3">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-50 border border-blue-100 text-blue-800 text-xs font-bold uppercase tracking-wider">
            {tab === 'professionals' ? (
              <>
                <UserCheck className="w-3.5 h-3.5 text-blue-600" />
                <span>Kurnool Personal Profiles & Creator Network</span>
              </>
            ) : (
              <>
                <Building2 className="w-3.5 h-3.5 text-blue-600" />
                <span>Kurnool Commercial Businesses</span>
              </>
            )}
          </div>

          <h1 className="text-3xl sm:text-5xl font-black text-slate-900 tracking-tight">
            {tab === 'professionals'
              ? selectedProCat
                ? selectedProCat.name_en
                : 'Professionals'
              : selectedBusinessCat
                ? selectedBusinessCat.name_en
                : 'Explore All Businesses'}
          </h1>

          <p className="text-slate-600 text-sm sm:text-base leading-relaxed font-normal">
            {tab === 'professionals'
              ? 'Doctors, influencers, IT professionals, painters, electricians, tutors, and advocates with transparent rates and direct WhatsApp connect.'
              : 'Local shops, showrooms, hospitals, hotels, and companies across Kurnool with working hours, direct phone, and Google Maps location.'}
          </p>

          {/* Search & Category Filter Box */}
          <form method="GET" action="/directory" className="pt-2 flex flex-col sm:flex-row gap-2 max-w-3xl">
            <input type="hidden" name="tab" value={tab} />
            <div className="relative flex-1 min-w-0">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                name="q"
                defaultValue={q}
                placeholder={
                  tab === 'professionals'
                    ? 'Search by name, skill (e.g. Doctor, Electrician, Painter)...'
                    : 'Search by business name, keyword, or area...'
                }
                className="w-full pl-10 pr-4 py-3 rounded-xl text-slate-900 bg-slate-50 border border-slate-200 text-sm font-medium outline-none focus:border-blue-600 focus:bg-white transition placeholder-slate-400"
              />
            </div>
            <select
              name="category"
              defaultValue={category}
              aria-label="Filter by category"
              className="sm:w-64 px-3.5 py-3 rounded-xl text-slate-800 bg-slate-50 border border-slate-200 text-xs sm:text-sm font-bold outline-none focus:border-blue-600 focus:bg-white transition cursor-pointer"
            >
              <option value="all">
                {tab === 'professionals' ? 'All Pro Categories' : 'All Business Categories'}
              </option>
              {(tab === 'professionals' ? PROFESSIONAL_CATEGORIES : MASTER_CATEGORIES).map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name_en}
                </option>
              ))}
            </select>
            <button
              type="submit"
              className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-6 py-3 rounded-xl transition text-xs sm:text-sm shadow-sm cursor-pointer whitespace-nowrap shrink-0"
            >
              Filter
            </button>
          </form>
        </div>
      </div>

      {/* Switcher: Businesses vs Personal Profiles */}
      <div className="flex items-center gap-2 sm:gap-3 border-b border-slate-200 pb-4 overflow-x-auto no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0">
        <Link
          href={`/directory?tab=businesses${q ? `&q=${encodeURIComponent(q)}` : ''}`}
          className={`flex items-center gap-2 px-4 sm:px-5 py-2.5 sm:py-3 rounded-2xl text-xs sm:text-sm font-bold transition shrink-0 whitespace-nowrap ${tab !== 'professionals'
              ? 'bg-blue-600 text-white shadow-md'
              : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
        >
          <Building2 className="w-4 h-4 shrink-0" />
          <span>Businesses</span>
        </Link>

        <Link
          href={`/directory?tab=professionals${q ? `&q=${encodeURIComponent(q)}` : ''}`}
          className={`flex items-center gap-2 px-4 sm:px-5 py-2.5 sm:py-3 rounded-2xl text-xs sm:text-sm font-bold transition shrink-0 whitespace-nowrap ${tab === 'professionals'
              ? 'bg-blue-600 text-white shadow-md'
              : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
        >
          <UserCheck className="w-4 h-4 shrink-0" />
          <span>Professionals</span>
        </Link>
      </div>

      {/* Category Filter Pills */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-2 -mx-4 px-4 sm:mx-0 sm:px-0">
        <Link
          href={`/directory?tab=${tab}${q ? `&q=${encodeURIComponent(q)}` : ''}`}
          className={`px-4 py-2 rounded-xl text-xs font-bold shrink-0 whitespace-nowrap transition ${category === 'all'
              ? 'bg-blue-600 text-white shadow-sm'
              : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
        >
          All Categories
        </Link>

        {tab === 'professionals'
          ? PROFESSIONAL_CATEGORIES.map((cat) => (
            <Link
              key={cat.id}
              href={`/directory?tab=professionals&category=${cat.id}${q ? `&q=${encodeURIComponent(q)}` : ''}`}
              className={`px-4 py-2 rounded-xl text-xs font-bold shrink-0 whitespace-nowrap transition ${category === cat.id
                  ? 'bg-teal-700 text-white shadow-sm'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
            >
              {cat.name_en}
            </Link>
          ))
          : MASTER_CATEGORIES.map((cat) => (
            <Link
              key={cat.id}
              href={`/directory?tab=businesses&category=${cat.id}${q ? `&q=${encodeURIComponent(q)}` : ''}`}
              className={`px-4 py-2 rounded-xl text-xs font-bold shrink-0 whitespace-nowrap transition ${category === cat.id
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
            >
              {cat.name_en}
            </Link>
          ))}
      </div>

      {/* Results Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3 border-b border-slate-200 pb-4">
        <div className="text-xs sm:text-sm font-semibold text-slate-500">
          Showing <span className="text-slate-900 font-bold">{tab === 'professionals' ? filteredPros.length : businesses.length}</span> listings
          {q && <span> for &ldquo;{q}&rdquo;</span>}
        </div>
        <Link
          href={tab === 'professionals' ? '/register-professional' : '/register-business'}
          className="text-xs font-bold text-blue-700 hover:text-blue-900 flex items-center gap-1 transition whitespace-nowrap shrink-0"
        >
          <span>{tab === 'professionals' ? '+ Add Professional' : '+ Add your business here'}</span>
          <ArrowRight className="w-3.5 h-3.5 shrink-0" />
        </Link>
      </div>

      {/* Content: Personal Profiles vs Businesses */}
      {tab === 'professionals' ? (
        /* PERSONAL PROFILES GRID */
        filteredPros.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-3xl border border-slate-200 p-8 shadow-xs">
            <UserCheck className="w-12 h-12 text-slate-400 mx-auto mb-3" />
            <h3 className="text-lg font-bold text-slate-900 mb-1">No personal profiles found</h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto mb-6">
              We couldn&apos;t find any professional matching your search. Try another category like &ldquo;Influencers & Content Creators&rdquo;, &ldquo;Artists & Creators&rdquo;, or &ldquo;Doctors & Healthcare&rdquo;.
            </p>
            <Link
              href="/directory?tab=professionals"
              className="bg-teal-700 text-white text-xs font-bold px-5 py-2.5 rounded-xl shadow-sm hover:bg-teal-800 transition"
            >
              Clear Search
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredPros.map((pro) => {
              const isProExpCard = pro.planExpiresAt ? new Date(pro.planExpiresAt).getTime() < Date.now() : false;
              const isEliteCard = !isProExpCard && (pro.tier === 'featured' || pro.tier === 'premium' || pro.planId === 'pro_elite' || pro.planId === 'pro_premium' || pro.planId === 'yearly');
              const isStdProCard = !isProExpCard && !isEliteCard && (pro.tier === 'standard' || pro.planId === 'pro_standard' || pro.paymentStatus === 'paid' || pro.verifiedProfessional);
              return (
              <div
                key={pro.id}
                className={`rounded-3xl p-6 shadow-xs hover:shadow-md transition duration-300 flex flex-col justify-between ${
                  isEliteCard
                    ? 'bg-[#FFFDF5] border-2 border-amber-400'
                    : isStdProCard
                    ? 'bg-white border-2 border-blue-400'
                    : 'bg-white border border-slate-200 hover:border-teal-400'
                }`}
              >
                <div className="space-y-4">
                  {/* Top Avatar & Name */}
                  <Link href={`/professional/${pro.id}`} className="group/pro flex items-start gap-4">
                    {pro.avatarUrl ? (
                      <div className="w-14 h-14 rounded-2xl overflow-hidden shadow-xs shrink-0 border border-slate-200 group-hover/pro:ring-2 ring-teal-500 transition">
                        <img src={pro.avatarUrl} alt={pro.fullName} className="w-full h-full object-cover" />
                      </div>
                    ) : (
                      <div className="w-14 h-14 rounded-2xl bg-teal-600 group-hover/pro:bg-teal-700 text-white flex items-center justify-center font-black text-2xl shadow-xs shrink-0 transition">
                        {(pro.fullName || 'P').charAt(0)}
                      </div>
                    )}

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5">
                        <h2 className="text-base sm:text-lg font-bold text-slate-900 group-hover/pro:text-teal-700 truncate transition">
                          {pro.fullName}
                        </h2>
                        {(() => {
                          const isProExp = pro.planExpiresAt ? new Date(pro.planExpiresAt).getTime() < Date.now() : false;
                          if (isProExp) return null;
                          if (pro.tier === 'featured' || pro.tier === 'premium' || pro.planId === 'pro_elite' || pro.planId === 'pro_premium' || pro.planId === 'yearly') {
                            return (
                              <span className="inline-flex items-center gap-0.5 bg-amber-100 text-amber-800 text-[10px] font-black px-2 py-0.5 rounded-full border border-amber-300 shrink-0">
                                👑 ELITE
                              </span>
                            );
                          }
                          if (pro.tier === 'standard' || pro.planId === 'pro_standard' || pro.paymentStatus === 'paid' || pro.verifiedProfessional) {
                            return (
                              <span title="Standard Pro" className="text-blue-600 shrink-0 font-black text-sm">
                                ☑️
                              </span>
                            );
                          }
                          return null;
                        })()}
                      </div>
                      <div className="inline-block bg-teal-50 text-teal-800 font-bold text-[11px] px-2.5 py-0.5 rounded-full mt-1 border border-teal-100">
                        {pro.category}
                      </div>
                      {pro.categoryName_te && (
                        <span className="text-xs text-slate-500 ml-2 font-medium">
                          ({pro.categoryName_te})
                        </span>
                      )}
                    </div>
                  </Link>

                  {/* Ratings & Experience */}
                  {((pro.reviewCount || pro.ratingCount || 0) > 0 || Number(pro.experienceYears || 0) > 0) && (
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      {(pro.reviewCount || pro.ratingCount || 0) > 0 && (
                        <div className="flex items-center gap-1 text-amber-500 font-bold">
                          <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                          <span className="text-slate-900">
                            {Number(pro.ratingAvg || 5.0).toFixed(1)}
                          </span>
                          <span className="text-slate-500 font-medium">
                            ({pro.reviewCount || pro.ratingCount} reviews)
                          </span>
                        </div>
                      )}
                      {(pro.reviewCount || pro.ratingCount || 0) > 0 && Number(pro.experienceYears || 0) > 0 && (
                        <span className="text-slate-300">•</span>
                      )}
                      {Number(pro.experienceYears || 0) > 0 && (
                        <span className="text-slate-700 font-semibold">{pro.experienceYears} Yrs Exp</span>
                      )}
                    </div>
                  )}

                  {/* Description */}
                  <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                    {pro.description}
                  </p>

                  {/* Visiting Charges */}
                  {pro.visitingCharges && (
                    <div className="bg-slate-50 rounded-xl p-2.5 border border-slate-200 flex items-center justify-between text-xs">
                      <span className="text-slate-500 font-semibold">Charges / Fee:</span>
                      <span className="text-emerald-700 font-black">{pro.visitingCharges}</span>
                    </div>
                  )}

                  {/* Service Areas */}
                  {pro.serviceAreas && pro.serviceAreas.length > 0 && (
                    <div className="flex items-start gap-1.5 text-xs text-slate-500 pt-1">
                      <MapPin className="w-3.5 h-3.5 text-teal-600 shrink-0 mt-0.5" />
                      <span className="line-clamp-1">
                        Areas: {pro.serviceAreas.join(', ')}
                      </span>
                    </div>
                  )}

                  {/* Optional Social Accounts */}
                  {(pro.instagramUrl || pro.youtubeUrl || pro.linkedinUrl || pro.websiteUrl) && (
                    <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100">
                      {pro.instagramUrl && (
                        <a
                          href={pro.instagramUrl.startsWith('http') ? pro.instagramUrl : `https://${pro.instagramUrl}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] font-bold text-pink-700 bg-pink-50 border border-pink-200 hover:bg-pink-100 px-2.5 py-1 rounded-lg transition"
                        >
                          <InstagramIcon className="w-3 h-3 text-pink-600" />
                          <span>Instagram ↗</span>
                        </a>
                      )}
                      {pro.youtubeUrl && (
                        <a
                          href={pro.youtubeUrl.startsWith('http') ? pro.youtubeUrl : `https://${pro.youtubeUrl}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] font-bold text-red-700 bg-red-50 border border-red-200 hover:bg-red-100 px-2.5 py-1 rounded-lg transition"
                        >
                          <YoutubeIcon className="w-3 h-3 text-red-600" />
                          <span>YouTube ↗</span>
                        </a>
                      )}
                      {pro.linkedinUrl && (
                        <a
                          href={pro.linkedinUrl.startsWith('http') ? pro.linkedinUrl : `https://${pro.linkedinUrl}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-700 bg-blue-50 border border-blue-200 hover:bg-blue-100 px-2.5 py-1 rounded-lg transition"
                        >
                          <LinkedinIcon className="w-3 h-3 text-blue-600" />
                          <span>LinkedIn ↗</span>
                        </a>
                      )}
                      {pro.websiteUrl && (
                        <a
                          href={pro.websiteUrl.startsWith('http') ? pro.websiteUrl : `https://${pro.websiteUrl}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-700 bg-slate-100 border border-slate-200 hover:bg-slate-200 px-2.5 py-1 rounded-lg transition"
                        >
                          <Globe className="w-3 h-3 text-slate-600" />
                          <span>Portfolio ↗</span>
                        </a>
                      )}
                    </div>
                  )}
                </div>

                {/* Direct Action Buttons (Free = Call-Only, matching Mobile App) */}
                {(() => {
                  const isProExp = pro.planExpiresAt ? new Date(pro.planExpiresAt).getTime() < Date.now() : false;
                  const isProPaidActive = !isProExp && (
                    pro.paymentStatus === 'paid' ||
                    pro.tier === 'featured' ||
                    pro.tier === 'premium' ||
                    pro.tier === 'standard' ||
                    pro.planId === 'pro_elite' ||
                    pro.planId === 'pro_premium' ||
                    pro.planId === 'pro_standard' ||
                    pro.planId === 'yearly'
                  );
                  const rawDigits = (pro.whatsapp || pro.phone || '').replace(/[^0-9]/g, '');
                  const waNum = rawDigits.startsWith('91') && rawDigits.length > 10 ? rawDigits : `91${rawDigits.slice(-10)}`;
                  return (
                    <div className="pt-4 border-t border-slate-100 space-y-2 mt-4">
                      <div className={`grid ${isProPaidActive ? 'grid-cols-2' : 'grid-cols-1'} gap-2`}>
                        <a
                          href={`tel:${pro.phone}`}
                          className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-xs transition"
                        >
                          <Phone className="w-3.5 h-3.5" />
                          <span>Call</span>
                        </a>

                        {isProPaidActive && (
                          <a
                            href={`https://wa.me/${waNum}?text=${encodeURIComponent(`Hello ${pro.fullName}, I found your profile on Kurnool One and need your service.\n\nDownload Kurnool One App: https://play.google.com/store/apps/details?id=com.kurnoolone`)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs transition"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            <span>WhatsApp</span>
                          </a>
                        )}
                      </div>

                      <Link
                        href={`/professional/${pro.id}`}
                        className="flex items-center justify-center gap-1.5 py-2 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 font-bold text-xs transition"
                      >
                        <span>View Full Profile</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  );
                })()}
              </div>
              );
            })}
          </div>
        )
      ) : (
        /* BUSINESSES GRID */
        businesses.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-3xl border border-slate-200 p-8 shadow-xs">
            <Building2 className="w-12 h-12 text-slate-400 mx-auto mb-3" />
            <h3 className="text-lg font-bold text-slate-900 mb-1">No businesses found</h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto mb-6">
              We couldn&apos;t find any businesses matching your search criteria. Try a different keyword or category.
            </p>
            <Link
              href="/directory?tab=businesses"
              className="bg-blue-600 text-white text-xs font-bold px-5 py-2.5 rounded-xl shadow-xs hover:bg-blue-700 transition"
            >
              Clear Filters
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {businesses.map((b) => {
              const isBizExpCard = b.planExpiresAt ? new Date(b.planExpiresAt).getTime() < Date.now() : false;
              const isFeaturedCard = !isBizExpCard && (b.tier === 'featured' || b.tier === 'premium' || b.planId === 'yearly' || b.planId === 'premium' || (b.planId as string) === 'biz_premium');
              const isStdCard = !isBizExpCard && !isFeaturedCard && (b.tier === 'standard' || b.paymentStatus === 'paid' || b.verificationBadge === 'verified_business');
              return (
              <div
                key={b.id}
                className={`rounded-3xl overflow-hidden shadow-xs hover:shadow-md transition duration-300 flex flex-col justify-between group ${
                  isFeaturedCard
                    ? 'bg-[#FFFDF5] border-2 border-amber-400'
                    : isStdCard
                    ? 'bg-white border-2 border-blue-400'
                    : 'bg-white border border-slate-200 hover:border-blue-400'
                }`}
              >
                <Link href={`/business/${b.id}`} className="block flex-1">
                  {/* Photo & Badge */}
                  <div className="relative h-44 sm:h-48 bg-slate-100 overflow-hidden">
                    {b.coverImage || b.bannerUrl || b.thumbnailUrl || b.logoUrl || b.images?.[0] ? (
                      <img
                        src={b.coverImage || b.bannerUrl || b.thumbnailUrl || b.logoUrl || b.images?.[0]}
                        alt={b.name_en}
                        className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-slate-400 bg-slate-100">
                        <Building2 className="w-12 h-12 text-blue-500" />
                      </div>
                    )}
                    {!(b.planExpiresAt && new Date(b.planExpiresAt).getTime() < Date.now()) &&
                      (b.tier === 'featured' || b.tier === 'premium' || b.planId === 'yearly' || b.planId === 'premium' || (b.planId as string) === 'biz_premium') && (
                        <span className="absolute top-3 left-3 bg-gradient-to-r from-amber-500 to-yellow-500 text-white text-[10px] font-black px-2.5 py-1 rounded-full uppercase shadow-sm flex items-center gap-1">
                          <span>👑</span>
                          <span>FEATURED</span>
                        </span>
                      )}
                  </div>

                  {/* Body Info */}
                  <div className="p-5 space-y-3">
                    <div>
                      <div className="flex items-center gap-1.5">
                        <h2 className="text-base sm:text-lg font-bold text-slate-900 group-hover:text-blue-600 transition truncate">
                          {b.name_en}
                        </h2>
                        {(() => {
                          const isBizExp = b.planExpiresAt ? new Date(b.planExpiresAt).getTime() < Date.now() : false;
                          if (isBizExp) return null;
                          if (b.tier === 'featured' || b.tier === 'premium' || b.planId === 'yearly' || b.planId === 'premium' || (b.planId as string) === 'biz_premium') {
                            return <span title="Featured Business" className="text-amber-500 text-sm shrink-0">👑</span>;
                          }
                          if (b.tier === 'standard' || b.paymentStatus === 'paid' || b.verificationBadge === 'verified_business') {
                            return <span title="Standard Business" className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-blue-600 text-white text-[10px] font-bold shrink-0">✓</span>;
                          }
                          return null;
                        })()}
                      </div>
                      {b.name_te && (
                        <p className="text-xs text-slate-500 font-medium truncate">{b.name_te}</p>
                      )}
                    </div>

                    {((b.ratingCount || 0) > 0 || b.priceRange) && (
                      <div className="flex items-center gap-2 text-xs font-bold">
                        {(b.ratingCount || 0) > 0 && (
                          <>
                            <div className="flex items-center gap-1 text-amber-500">
                              <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                              <span className="text-slate-900">{Number(b.ratingAvg || 5.0).toFixed(1)}</span>
                            </div>
                            <span className="text-slate-500 font-medium">({b.ratingCount} reviews)</span>
                            {b.priceRange && <span className="text-slate-300">•</span>}
                          </>
                        )}
                        {b.priceRange && (
                          <span className="text-slate-700 font-extrabold">{b.priceRange}</span>
                        )}
                      </div>
                    )}

                    <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                      {b.description_en}
                    </p>

                    <div className="space-y-1.5 pt-1 text-xs text-slate-500">
                      <div className="flex items-start gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-blue-600 shrink-0 mt-0.5" />
                        <span className="line-clamp-1">{b.address}</span>
                      </div>

                      {(() => {
                        const todayHours = getTodayWorkingHours(b.operatingHours as any, b.timing);
                        if (!todayHours) return null;
                        return (
                          <div className="flex items-center gap-1.5 text-slate-500">
                            <Clock className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                            <span className={todayHours === 'Closed Today' ? 'text-red-600 font-semibold' : ''}>
                              {todayHours}
                            </span>
                          </div>
                        );
                      })()}
                    </div>
                  </div>
                </Link>

                {/* Direct Action Buttons (Free = Call-Only, matching Mobile App) */}
                {(() => {
                  const isBizExp = b.planExpiresAt ? new Date(b.planExpiresAt).getTime() < Date.now() : false;
                  const isBizPaidActive = !isBizExp && (
                    b.paymentStatus === 'paid' ||
                    b.tier === 'featured' ||
                    b.tier === 'premium' ||
                    b.tier === 'standard' ||
                    b.planId === 'yearly' ||
                    b.planId === 'premium' ||
                    (b.planId as string) === 'biz_premium' ||
                    (b.planId as string) === 'biz_standard'
                  );
                  const rawDigits = (b.whatsapp || b.phone || '').replace(/[^0-9]/g, '');
                  const waNum = rawDigits.startsWith('91') && rawDigits.length > 10 ? rawDigits : `91${rawDigits.slice(-10)}`;
                  return (
                    <div className="p-5 pt-0 space-y-2">
                      <div className={`pt-4 border-t border-slate-100 grid ${isBizPaidActive ? 'grid-cols-2' : 'grid-cols-1'} gap-2`}>
                        <a
                          href={`tel:${b.phone}`}
                          className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white transition text-xs font-bold shadow-xs"
                        >
                          <Phone className="w-3.5 h-3.5" />
                          <span>Call</span>
                        </a>

                        {isBizPaidActive && (
                          <a
                            href={`https://wa.me/${waNum}?text=${encodeURIComponent(`Hello ${b.name_en}, I found your listing on Kurnool One.\n\nDownload Kurnool One App: https://play.google.com/store/apps/details?id=com.kurnoolone`)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white transition text-xs font-bold shadow-xs whitespace-nowrap"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            <span>WhatsApp</span>
                          </a>
                        )}
                      </div>

                      <Link
                        href={`/business/${b.id}`}
                        className="flex items-center justify-center gap-1.5 py-2 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-800 transition text-xs font-bold border border-slate-200 whitespace-nowrap"
                      >
                        <span>View Profile</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  );
                })()}
              </div>
              );
            })}
          </div>
        )
      )}
    </div>
  );
}
