import React, { cache } from 'react';
import { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  MapPin,
  Phone,
  Globe,
  Star,
  Clock,
  CheckCircle2,
  ArrowLeft,
  Info,
  BadgeCheck,
} from 'lucide-react';
import { fetchBusinessById, MASTER_CATEGORIES } from '@/services/directoryService';
import BusinessActionButtons from '@/components/BusinessActionButtons';
import BusinessReviews from '@/components/BusinessReviews';
import ImageGalleryLightbox from '@/components/ImageGalleryLightbox';
import BusinessCoverHero from '@/components/BusinessCoverHero';
import OwnerManageBanner from '@/components/OwnerManageBanner';
import ReportListingButton from '@/components/ReportListingButton';
import {
  getTodayWorkingHours,
  getWeeklyScheduleRows,
  isListingActivePaid,
} from '@/utils/workingHoursHelper';

export const revalidate = 300;

const getCachedBusiness = cache(async (id: string) => fetchBusinessById(id));

interface PageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const business = await getCachedBusiness(id);

  if (!business) {
    return {
      title: 'Business Not Found | Kurnool One',
      description: 'The requested business listing was not found on Kurnool One.',
    };
  }

  const title = `${business.name_en} - Kurnool | Address, Phone & Reviews | Kurnool One`;
  const description = `${business.name_en} in Kurnool. ${(business.description_en || '').slice(0, 150)}... Contact: ${business.phone}. Address: ${business.address}.`;
  const coverPhoto = business.coverImage || business.bannerUrl || business.images?.[0];

  return {
    title,
    description,
    alternates: {
      canonical: `https://kurnoolone.com/business/${id}`,
    },
    openGraph: {
      title,
      description,
      url: `https://kurnoolone.com/business/${id}`,
      siteName: 'Kurnool One',
      images: coverPhoto ? [{ url: coverPhoto }] : [],
      locale: 'en_IN',
      type: 'article',
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: coverPhoto ? [coverPhoto] : [],
    },
  };
}

export default async function BusinessDetailPage({ params }: PageProps) {
  const { id } = await params;
  const business = await getCachedBusiness(id);

  if (!business) {
    notFound();
  }

  const isExpired = business.planExpiresAt
    ? new Date(business.planExpiresAt).getTime() < Date.now()
    : false;
  const isPaid = isListingActivePaid(business);
  const isFeatured = business.tier === 'featured' && !isExpired;
  const bizCategory = MASTER_CATEGORIES.find((c) => c.id === business.categoryId);

  const allPhotos = Array.from(
    new Set(
      [
        business.coverImage,
        business.bannerUrl,
        ...(business.images || []),
        ...((business as any).gallery || []),
        ...(business.galleryUrls || []),
      ].filter((u): u is string => typeof u === 'string' && u.trim().length > 0)
    )
  );

  const weeklyRows = getWeeklyScheduleRows(business.operatingHours as any);
  const todaySummary = getTodayWorkingHours(business.operatingHours as any, business.timing);

  // Schema.org LocalBusiness JSON-LD for Google Rich Snippets
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'LocalBusiness',
    name: business.name_en,
    alternateName: business.name_te,
    description: business.description_en,
    telephone: business.phone,
    address: {
      '@type': 'PostalAddress',
      streetAddress: business.address,
      addressLocality: 'Kurnool',
      addressRegion: 'Andhra Pradesh',
      addressCountry: 'IN',
    },
    ...(business.ratingCount && business.ratingCount > 0
      ? {
          aggregateRating: {
            '@type': 'AggregateRating',
            ratingValue: business.ratingAvg,
            reviewCount: business.ratingCount,
          },
        }
      : {}),
    url: business.website || `https://kurnoolone.com/business/${id}`,
    image: allPhotos[0] || undefined,
  };

  const rawMapsUrl =
    business.googleMapsUrl?.trim() ||
    business.googleMapsLocation?.trim() ||
    (business.latitude && business.longitude
      ? `https://www.google.com/maps/dir/?api=1&destination=${business.latitude},${business.longitude}`
      : '');
  const mapsUrl = /^https?:\/\//i.test(rawMapsUrl) ? rawMapsUrl : '';

  const ratingCount = business.ratingCount || 0;
  const ratingAvg = ratingCount > 0 ? Number(business.ratingAvg || 5.0) : 0;
  const filledStars = ratingCount > 0 ? Math.round(ratingAvg) : 0;

  return (
    <div className="min-h-screen bg-slate-100 py-8 sm:py-10">
      {/* Structured Data for Search Engines */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
      />

      <div className="max-w-5xl mx-auto px-4 sm:px-8 space-y-6">
        {/* Navigation Breadcrumb */}
        <div className="flex items-center justify-between">
          <Link
            href="/directory"
            className="inline-flex items-center gap-2 text-sm font-bold text-slate-600 hover:text-blue-600 transition"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Businesses</span>
          </Link>
          <span className="hidden sm:inline text-xs text-slate-500 font-semibold">Kurnool One Business Profile</span>
        </div>

        {/* Cover Photo & Header */}
        <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm">
          <BusinessCoverHero photos={allPhotos} title={business.name_en}>
            <div className="flex flex-wrap items-center gap-2 mb-2">
              {bizCategory && (
                <span className="bg-white/90 backdrop-blur-md text-blue-700 text-xs font-extrabold px-3 py-1 rounded-full shadow-xs">
                  {bizCategory.name_en}
                </span>
              )}
              {isFeatured && (
                <span className="bg-amber-500 text-slate-950 text-xs font-black px-3 py-1 rounded-full uppercase">
                  Featured
                </span>
              )}
              {business.priceRange && (
                <span className="bg-white/20 backdrop-blur-md text-white text-xs font-bold px-2.5 py-1 rounded-full">
                  {business.priceRange}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-2xl sm:text-4xl font-black text-white tracking-tight drop-shadow-md break-words">
                {business.name_en}
              </h1>
              {isPaid && (
                <BadgeCheck className="w-6 h-6 sm:w-7 sm:h-7 text-blue-400 fill-blue-500/30 shrink-0" />
              )}
            </div>
            {business.name_te && (
              <p className="text-base sm:text-lg text-slate-200 font-medium mt-1 drop-shadow-sm break-words max-w-full">
                {business.name_te}
              </p>
            )}
          </BusinessCoverHero>

          {/* Owner Manage Banner (Only visible to owner) */}
          <div className="px-6 pt-5 empty:hidden">
            <OwnerManageBanner
              type="business"
              ownerUid={business.ownerUid}
              ownerEmail={business.ownerEmail}
              ownerPhone={business.phone}
            />
          </div>

          {/* Action Bar */}
          <div className="p-6 border-b border-slate-100 bg-slate-50/70 flex flex-wrap items-center justify-between gap-4 overflow-hidden">
            {ratingCount > 0 ? (
              <div className="flex items-center gap-2 text-amber-500 flex-wrap">
                <div className="flex items-center gap-0.5">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <Star
                      key={s}
                      className={`w-5 h-5 ${
                        s <= filledStars
                          ? 'fill-amber-400 text-amber-400'
                          : 'text-slate-300 fill-slate-100'
                      }`}
                    />
                  ))}
                </div>
                <span className="text-xl font-black text-slate-900">
                  {ratingAvg.toFixed(1)}
                </span>
                <span className="text-sm text-slate-500">
                  ({ratingCount} {ratingCount === 1 ? 'review' : 'reviews'})
                </span>
              </div>
            ) : (
              <div className="text-xs font-semibold text-slate-500">No reviews yet</div>
            )}

            {/* Interactive & Tracked Action Buttons (matches App Free/Paid gating) */}
            <BusinessActionButtons
              businessId={business.id}
              phone={business.phone}
              whatsapp={business.whatsapp}
              mapsUrl={mapsUrl}
              website={business.website}
              name={business.name_en}
              ownerUid={business.ownerUid}
              isPaid={isPaid}
            />
          </div>

          {/* Details Content Body */}
          <div className="p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 overflow-hidden">
            {/* Left: About & Amenities & Photos */}
            <div className="lg:col-span-7 space-y-8 min-w-0">
              <div>
                <h2 className="text-xl font-black text-slate-900 mb-3">About</h2>
                <p className="text-slate-600 text-base leading-relaxed whitespace-pre-line break-words">
                  {business.description_en}
                </p>
                {business.description_te && (
                  <p className="text-slate-500 text-sm mt-3 pt-3 border-t border-slate-100 break-words">
                    {business.description_te}
                  </p>
                )}
              </div>

              {business.amenities && business.amenities.length > 0 && (
                <div>
                  <h3 className="text-base font-extrabold text-slate-900 mb-3">Amenities & Features</h3>
                  <div className="flex flex-wrap gap-2.5">
                    {business.amenities.map((item, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-800 text-xs font-bold border border-emerald-200/60 break-words"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span>{item}</span>
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Business Photo Gallery Lightbox */}
              {allPhotos.length > 1 && (
                <ImageGalleryLightbox photos={allPhotos} title={business.name_en} />
              )}
            </div>

            {/* Right: Business Info, Weekly Working Hours & Social */}
            <div className="lg:col-span-5 min-w-0">
              <div className="bg-slate-50 rounded-2xl p-6 border border-slate-200 space-y-5 overflow-hidden">
                <h3 className="text-base font-black text-slate-900">Business Info</h3>

                <div className="flex items-start gap-3">
                  <MapPin className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
                  <div className="text-sm min-w-0 flex-1">
                    <div className="font-bold text-slate-900">Address</div>
                    <div className="text-slate-600 leading-snug break-words">{business.address}</div>
                    {business.landmark && (
                      <div className="text-xs text-slate-500 mt-1 break-words">
                        Landmark: {business.landmark}
                      </div>
                    )}
                    {isPaid && mapsUrl && (
                      <a
                        href={mapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-bold text-blue-600 hover:text-blue-700 mt-2"
                      >
                        <span>Open in Google Maps ↗</span>
                      </a>
                    )}
                  </div>
                </div>

                {(weeklyRows.length > 0 || todaySummary) && (
                  <div className="flex items-start gap-3 pt-4 border-t border-slate-200/80">
                    <Clock className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
                    <div className="text-sm flex-1 min-w-0">
                      <div className="font-bold text-slate-900">Working Hours</div>
                      {todaySummary && (
                        <div
                          className={`text-xs font-extrabold mt-0.5 ${
                            todaySummary === 'Closed Today' ? 'text-red-600' : 'text-emerald-600'
                          }`}
                        >
                          {todaySummary}
                        </div>
                      )}
                      {weeklyRows.length > 0 && (
                        <div className="mt-2 bg-white rounded-xl p-3 border border-slate-200 space-y-1.5">
                          {weeklyRows.map((row) => (
                            <div
                              key={row.key}
                              className="flex items-center justify-between text-xs gap-2"
                            >
                              <span
                                className={
                                  row.isToday
                                    ? 'font-extrabold text-blue-700'
                                    : 'font-semibold text-slate-600'
                                }
                              >
                                {row.label}
                                {row.isToday ? ' (Today)' : ''}
                              </span>
                              <span
                                className={
                                  row.isClosed
                                    ? 'font-bold text-red-600'
                                    : row.isToday
                                    ? 'font-extrabold text-slate-900'
                                    : 'font-semibold text-slate-800'
                                }
                              >
                                {row.hoursText}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {isPaid && business.website && (
                  <div className="flex items-start gap-3 pt-4 border-t border-slate-200/80">
                    <Globe className="w-5 h-5 text-purple-600 shrink-0 mt-0.5" />
                    <div className="text-sm min-w-0 flex-1">
                      <div className="font-bold text-slate-900">Website</div>
                      <a
                        href={
                          business.website.startsWith('http')
                            ? business.website
                            : `https://${business.website}`
                        }
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-600 font-bold hover:underline break-all"
                      >
                        {business.website} ↗
                      </a>
                    </div>
                  </div>
                )}

                {business.socialLinks && Object.values(business.socialLinks).some(Boolean) && (
                  <div className="pt-4 border-t border-slate-200/80">
                    <div className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                      Social & Online Profiles
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {business.socialLinks.instagram && (
                        <a
                          href={
                            business.socialLinks.instagram.startsWith('http')
                              ? business.socialLinks.instagram
                              : `https://${business.socialLinks.instagram}`
                          }
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-2.5 py-1.5 rounded-lg bg-pink-50 border border-pink-200 text-pink-700 hover:bg-pink-100 text-xs font-bold transition"
                        >
                          Instagram ↗
                        </a>
                      )}
                      {business.socialLinks.facebook && (
                        <a
                          href={
                            business.socialLinks.facebook.startsWith('http')
                              ? business.socialLinks.facebook
                              : `https://${business.socialLinks.facebook}`
                          }
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-2.5 py-1.5 rounded-lg bg-blue-50 border border-blue-200 text-blue-700 hover:bg-blue-100 text-xs font-bold transition"
                        >
                          Facebook ↗
                        </a>
                      )}
                      {business.socialLinks.youtube && (
                        <a
                          href={
                            business.socialLinks.youtube.startsWith('http')
                              ? business.socialLinks.youtube
                              : `https://${business.socialLinks.youtube}`
                          }
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-2.5 py-1.5 rounded-lg bg-red-50 border border-red-200 text-red-700 hover:bg-red-100 text-xs font-bold transition"
                        >
                          YouTube ↗
                        </a>
                      )}
                      {business.socialLinks.twitter && (
                        <a
                          href={
                            business.socialLinks.twitter.startsWith('http')
                              ? business.socialLinks.twitter
                              : `https://${business.socialLinks.twitter}`
                          }
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-2.5 py-1.5 rounded-lg bg-slate-100 border border-slate-200 text-slate-800 hover:bg-slate-200 text-xs font-bold transition"
                        >
                          Twitter / X ↗
                        </a>
                      )}
                      {business.socialLinks.linkedin && (
                        <a
                          href={
                            business.socialLinks.linkedin.startsWith('http')
                              ? business.socialLinks.linkedin
                              : `https://${business.socialLinks.linkedin}`
                          }
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-2.5 py-1.5 rounded-lg bg-sky-50 border border-sky-200 text-sky-700 hover:bg-sky-100 text-xs font-bold transition"
                        >
                          LinkedIn ↗
                        </a>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Customer Ratings & Reviews */}
        <BusinessReviews
          businessId={business.id}
          businessName={business.name_en}
          initialRatingAvg={ratingAvg}
          initialRatingCount={ratingCount}
        />

        {/* Third-Party Listing Disclaimer (matches App) */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 flex items-start gap-3">
          <Info className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
          <p className="text-xs text-slate-600 leading-relaxed">
            <strong>Disclaimer:</strong> Information, services, and rates displayed are provided directly by this independent business. Kurnool One does not endorse, guarantee, or warranty any service quality. Users are advised to verify details independently.
          </p>
        </div>

        {/* Report Business Link & Modal (matches App) */}
        <ReportListingButton
          targetId={business.id}
          targetTitle={business.name_en}
          reportType="business"
        />
      </div>
    </div>
  );
}
