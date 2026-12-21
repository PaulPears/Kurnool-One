import React from 'react';
import { Metadata } from 'next';
import Link from 'next/link';
import {
  Compass,
  MapPin,
  Clock,
  Ticket,
  Sun,
  Sparkles,
  Landmark,
  ShieldAlert,
} from 'lucide-react';
import { fetchPlaces, fetchWorshipPlaces } from '@/services/directoryService';
import ExploreNavigateButton from '@/components/ExploreNavigateButton';

export const revalidate = 300;

export const metadata: Metadata = {
  title: 'Explore Kurnool City | Historic Places, Temples & Tourist Attractions',
  description:
    'Complete travel and spiritual heritage guide to Kurnool: Konda Reddy Buruju, Orvakal Rock Gardens, Belum Caves, Mahanandi, Ahobilam, Yaganti, and Mantralayam with timings and directions.',
  alternates: { canonical: 'https://kurnoolone.com/explore' },
};

interface PageProps {
  searchParams: Promise<{ tab?: string; type?: string }>;
}

export default async function ExplorePage({ searchParams }: PageProps) {
  const { tab = 'tourist', type = 'all' } = await searchParams;
  const isWorship = tab === 'worship';

  const rawPlaces = isWorship ? await fetchWorshipPlaces() : await fetchPlaces();

  const places =
    isWorship && type && type !== 'all'
      ? rawPlaces.filter((p) => (p.type || '').toLowerCase() === type.toLowerCase())
      : rawPlaces;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-8 py-6 sm:py-10 space-y-6 sm:space-y-8">
      {/* ─── Header Banner ─── */}
      <div className="bg-gradient-to-r from-emerald-950 via-teal-900 to-slate-900 text-white rounded-3xl p-6 sm:p-10 shadow-xl relative overflow-hidden">
        <div className="relative z-10 max-w-3xl space-y-3">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-emerald-300 text-xs font-bold uppercase tracking-wider">
            <Compass className="w-3.5 h-3.5" />
            <span>Kurnool Tourism & Spiritual Heritage</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-white">
            {isWorship ? 'Places of Worship in Kurnool' : 'Heritage & Tourism in Kurnool'}
          </h1>

          <p className="text-emerald-100 text-sm sm:text-base leading-relaxed">
            {isWorship
              ? 'Sacred temples, historic masjids, and peaceful churches across Kurnool, Nandyal, and the Rayalaseema region.'
              : 'The Gateway of Rayalaseema. Discover prehistoric quartz formations, monumental Vijayanagara forts, underground caves, and tranquil bird sanctuaries.'}
          </p>
        </div>
      </div>

      {/* ─── Segment Tab Switcher ─── */}
      <div className="flex items-center gap-2 sm:gap-3 p-1.5 bg-slate-100 rounded-2xl w-fit max-w-full overflow-x-auto no-scrollbar border border-slate-200">
        <Link
          href="/explore?tab=tourist"
          className={`inline-flex items-center gap-2 px-4 sm:px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition whitespace-nowrap ${
            !isWorship
              ? 'bg-white text-slate-900 shadow-sm border border-slate-200'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Landmark className={`w-4 h-4 ${!isWorship ? 'text-emerald-600' : 'text-slate-400'}`} />
          <span>Heritage &amp; Tourism</span>
        </Link>

        <Link
          href="/explore?tab=worship"
          className={`inline-flex items-center gap-2 px-4 sm:px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition whitespace-nowrap ${
            isWorship
              ? 'bg-white text-slate-900 shadow-sm border border-slate-200'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Sparkles className={`w-4 h-4 ${isWorship ? 'text-amber-500' : 'text-slate-400'}`} />
          <span>Places of Worship</span>
        </Link>
      </div>

      {/* Places of Worship Sub-Filters (Matches App: All / Temples / Masjids / Churches) */}
      {isWorship && (
        <div className="flex flex-wrap items-center gap-2 pb-1">
          {[
            { id: 'all', label: 'All Places' },
            { id: 'temple', label: '🛕 Temples' },
            { id: 'masjid', label: '🕌 Masjids' },
            { id: 'church', label: '⛪ Churches' },
          ].map((sub) => (
            <Link
              key={sub.id}
              href={`/explore?tab=worship&type=${sub.id}`}
              className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition ${
                type === sub.id
                  ? 'bg-amber-600 text-white shadow-sm'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-amber-50'
              }`}
            >
              {sub.label}
            </Link>
          ))}
        </div>
      )}

      {/* ─── Places Grid ─── */}
      {places.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center space-y-2">
          <Compass className="w-10 h-10 text-emerald-600 mx-auto" />
          <h3 className="text-lg font-black text-slate-900">No Places Found</h3>
          <p className="text-xs text-slate-500">Try another filter or explore all Kurnool landmarks.</p>
        </div>
      ) : (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-8">
        {places.map((place) => (
          <div
            key={place.id}
            className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-xs hover:shadow-xl transition flex flex-col justify-between group"
          >
            <div>
              <div className="relative h-56 bg-slate-100 overflow-hidden">
                {place.photos?.[0] ? (
                  <img
                    src={place.photos[0]}
                    alt={place.name_en}
                    className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-slate-300">
                    <Compass className="w-12 h-12" />
                  </div>
                )}
                <div className={`absolute top-4 right-4 backdrop-blur-md text-white text-[11px] font-bold px-3 py-1 rounded-full uppercase tracking-wider ${
                  (place.type || '').toLowerCase() === 'temple'
                    ? 'bg-amber-700/85'
                    : (place.type || '').toLowerCase() === 'masjid'
                      ? 'bg-emerald-700/85'
                      : (place.type || '').toLowerCase() === 'church'
                        ? 'bg-indigo-700/85'
                        : 'bg-black/60'
                }`}>
                  {place.type || 'place'}
                </div>
              </div>

              <div className="p-5 sm:p-6">
                <h3 className="font-extrabold text-slate-900 text-lg sm:text-xl mb-1 group-hover:text-emerald-700 transition">
                  {place.name_en}
                </h3>
                {place.name_te ? (
                  <p className="text-xs font-semibold text-emerald-700 mb-3">{place.name_te}</p>
                ) : null}
                <p className="text-xs text-slate-600 leading-relaxed mb-4 line-clamp-3">
                  {place.description_en}
                </p>

                <div className="space-y-2.5 text-xs text-slate-600 border-t border-slate-100 pt-4">
                  <div className="flex items-start gap-2">
                    <MapPin className="w-3.5 h-3.5 text-blue-600 shrink-0 mt-0.5" />
                    <span>{place.address}</span>
                  </div>

                  {place.timings?.trim() ? (
                    <div className="flex items-center gap-2">
                      <Clock className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                      <span className="font-semibold text-slate-700">{place.timings}</span>
                    </div>
                  ) : null}

                  {place.entryFee && (
                    <div className="flex items-center gap-2">
                      <Ticket className="w-3.5 h-3.5 text-purple-600 shrink-0" />
                      <span>{place.entryFee}</span>
                    </div>
                  )}

                  {place.bestTimeToVisit && (
                    <div className="flex items-center gap-2 text-slate-500">
                      <Sun className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                      <span>Best Season: {place.bestTimeToVisit}</span>
                    </div>
                  )}

                  {place.dressCodeRules && (
                    <div className="flex items-start gap-2 text-[11px] text-amber-800 bg-amber-50 p-2.5 rounded-xl border border-amber-200">
                      <ShieldAlert className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                      <span>{place.dressCodeRules}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-100">
              <ExploreNavigateButton placeName={place.name_en} />
            </div>
          </div>
        ))}
      </div>
      )}

      <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-500 text-center">
        Timings and entry fees listed above are indicative and provided for general visitor reference only. Kurnool One is an independent city directory and does not sell tickets or represent AP Tourism or religious authorities.
      </div>
    </div>
  );
}
