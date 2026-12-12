import React, { cache } from 'react';
import { Metadata } from 'next';
import Link from 'next/link';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import {
  MapPin,
  Star,
  ShieldCheck,
  CheckCircle2,
  ArrowLeft,
  Briefcase,
  Clock,
  Sparkles,
  ExternalLink,
  ChevronRight,
  Award,
  Info,
} from 'lucide-react';
import { fetchProfessionalById } from '@/services/directoryService';
import ProfessionalActionButtons from '@/components/ProfessionalActionButtons';
import ImageGalleryLightbox from '@/components/ImageGalleryLightbox';
import ProfessionalReviews from '@/components/ProfessionalReviews';
import OwnerManageBanner from '@/components/OwnerManageBanner';
import ReportListingButton from '@/components/ReportListingButton';
import {
  getTodayWorkingHours,
  getWeeklyScheduleRows,
  isListingActivePaid,
} from '@/utils/workingHoursHelper';

export const revalidate = 300;

const getCachedProfessional = cache(async (id: string) => fetchProfessionalById(id));

interface PageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const pro = await getCachedProfessional(id);

  if (!pro) {
    return {
      title: 'Professional Not Found | Kurnool One',
      description: 'The requested service professional was not found on Kurnool One.',
    };
  }

  const title = `${pro.fullName} - ${pro.category} in Kurnool | Kurnool One`;
  const description = `${pro.fullName} (${pro.category}) in Kurnool. Experience: ${pro.experienceYears ?? 2} Years. Charges: ${pro.visitingCharges || 'Affordable'}. Contact: ${pro.phone}. Serving: ${pro.serviceAreas?.join(', ') || 'Kurnool City'}.`;

  return {
    title,
    description,
    alternates: {
      canonical: `https://kurnoolone.com/professional/${id}`,
    },
    openGraph: {
      title,
      description,
      url: `https://kurnoolone.com/professional/${id}`,
      siteName: 'Kurnool One',
      images: pro.avatarUrl ? [{ url: pro.avatarUrl }] : [],
      locale: 'en_IN',
      type: 'profile',
    },
    twitter: {
      card: 'summary',
      title,
      description,
      images: pro.avatarUrl ? [pro.avatarUrl] : [],
    },
  };
}

const normalizeUrl = (url: string) =>
  url.startsWith('http://') || url.startsWith('https://') ? url : `https://${url}`;

export default async function ProfessionalDetailPage({ params }: PageProps) {
  const { id } = await params;
  const pro = await getCachedProfessional(id);

  if (!pro) {
    notFound();
  }

  const isPaid = isListingActivePaid(pro);
  const weeklyRows = getWeeklyScheduleRows(pro.operatingHours as any);
  const todaySummary = getTodayWorkingHours(pro.operatingHours as any, pro.timing);
  const ratingCount = pro.ratingCount || 0;
  const ratingAvg = ratingCount > 0 ? Number(pro.ratingAvg || 5.0) : 0;

  const serviceAreas =
    Array.isArray(pro.serviceAreas) && pro.serviceAreas.length > 0
      ? pro.serviceAreas
      : typeof (pro.serviceAreas as any) === 'string' && (pro.serviceAreas as any).trim()
      ? [(pro.serviceAreas as any).trim()]
      : ['Kurnool City & Surrounding Areas'];

  // Schema.org JSON-LD for Google Rich Results
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ProfessionalService',
    name: pro.fullName,
    description: pro.description || `${pro.category} services in Kurnool`,
    telephone: pro.phone,
    address: {
      '@type': 'PostalAddress',
      addressLocality: 'Kurnool',
      addressRegion: 'Andhra Pradesh',
      addressCountry: 'IN',
    },
    ...(ratingCount > 0
      ? {
          aggregateRating: {
            '@type': 'AggregateRating',
            ratingValue: ratingAvg,
            reviewCount: ratingCount,
          },
        }
      : {}),
    url: `https://kurnoolone.com/professional/${id}`,
    image: pro.avatarUrl || undefined,
  };

  return (
    <div className="min-h-screen bg-slate-100 py-8 sm:py-10">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
      />

      <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-6">
        {/* Breadcrumbs & Back Link */}
        <div className="flex items-center justify-between text-xs sm:text-sm text-slate-500">
          <Link
            href="/directory?tab=professionals"
            className="inline-flex items-center gap-1.5 font-bold text-slate-700 hover:text-blue-600 transition"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Professionals</span>
          </Link>

          <div className="hidden sm:flex items-center gap-1.5 text-xs">
            <Link href="/" className="hover:underline">Home</Link>
            <ChevronRight className="w-3 h-3 text-slate-400" />
            <Link href="/directory?tab=professionals" className="hover:underline">Directory</Link>
            <ChevronRight className="w-3 h-3 text-slate-400" />
            <span className="text-slate-900 font-semibold truncate max-w-[180px]">{pro.fullName}</span>
          </div>
        </div>

        {/* ─── 1. MAIN PROFILE CARD (Matches App centered round avatar style) ─── */}
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm p-6 sm:p-8 space-y-6">
          <div className="flex flex-col items-center text-center space-y-3">
            {/* Round Avatar Photo */}
            <div className="relative">
              {pro.avatarUrl ? (
                <div className="w-24 h-24 rounded-full overflow-hidden ring-4 ring-blue-100 shadow-md">
                  <Image
                    src={pro.avatarUrl}
                    alt={pro.fullName}
                    width={96}
                    height={96}
                    unoptimized
                    className="w-full h-full object-cover"
                  />
                </div>
              ) : (
                <div className="w-24 h-24 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center font-black text-4xl shadow-sm ring-4 ring-blue-100">
                  {pro.fullName.charAt(0)}
                </div>
              )}
            </div>

            {/* Name + Checkmark */}
            <div className="space-y-1">
              <div className="flex items-center justify-center gap-1.5 flex-wrap">
                <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                  {pro.fullName}
                </h1>
                {(pro.verifiedProfessional || isPaid) && (
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 fill-emerald-100 shrink-0" />
                )}
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2">
                <span className="inline-block text-blue-600 font-bold text-sm">
                  {pro.category}
                </span>
                {pro.categoryName_te && (
                  <span className="text-xs font-medium text-slate-500">
                    ({pro.categoryName_te})
                  </span>
                )}
              </div>
            </div>

            {/* Rating & Experience */}
            {(ratingCount > 0 || Number(pro.experienceYears || 0) > 0) && (
              <div className="flex flex-wrap items-center justify-center gap-2.5 text-xs sm:text-sm text-slate-600">
                {ratingCount > 0 && (
                  <div className="inline-flex items-center gap-1 font-bold text-amber-500 bg-amber-50 px-2.5 py-1 rounded-lg border border-amber-200">
                    <Star className="w-4 h-4 fill-amber-500 text-amber-500" />
                    <span className="text-slate-900">
                      {ratingAvg.toFixed(1)}
                    </span>
                    <span className="text-slate-500 font-medium">
                      ({ratingCount} {ratingCount === 1 ? 'rating' : 'ratings'})
                    </span>
                  </div>
                )}

                {ratingCount > 0 && Number(pro.experienceYears || 0) > 0 && (
                  <span className="text-slate-300">•</span>
                )}

                {Number(pro.experienceYears || 0) > 0 && (
                  <div className="inline-flex items-center gap-1.5 font-bold text-slate-700">
                    <Award className="w-4 h-4 text-blue-600" />
                    <span>{pro.experienceYears}+ Years Experience</span>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Owner Manage Banner (Visible only to logged-in owner) */}
          <OwnerManageBanner
            type="professional"
            ownerUid={pro.userId || pro.ownerUid}
            ownerEmail={pro.ownerEmail || pro.email}
            ownerPhone={pro.phone}
          />

          {/* Action CTAs (Direct Call + Paid-gated WhatsApp + Share) */}
          <div className="pt-2">
            <ProfessionalActionButtons
              proId={pro.id}
              phone={pro.phone}
              whatsapp={pro.whatsapp}
              fullName={pro.fullName}
              category={pro.category}
              targetOwnerUid={pro.userId || pro.ownerUid}
              isPaid={isPaid}
            />
          </div>
        </div>

        {/* ─── 2. SERVICE CHARGES & RATES ─── */}
        {(pro.visitingCharges || pro.hourlyRate) && (
          <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm p-6 sm:p-8 space-y-4">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-amber-500" />
              <span>Service Charges</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {pro.visitingCharges && (
                <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold text-slate-500">Visiting / Inspection Charges</p>
                    <p className="text-xs text-slate-400 mt-0.5">Payable upon arrival & diagnosis</p>
                  </div>
                  <span className="text-xl font-black text-emerald-700">
                    {pro.visitingCharges}
                  </span>
                </div>
              )}

              {pro.hourlyRate && (
                <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold text-slate-500">Standard Rate</p>
                    <p className="text-xs text-slate-400 mt-0.5">Base labor / hourly charge</p>
                  </div>
                  <span className="text-xl font-black text-blue-700">
                    {pro.hourlyRate}
                  </span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ─── 3. SERVICE LOCATIONS COVERED ─── */}
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm p-6 sm:p-8 space-y-4">
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <MapPin className="w-5 h-5 text-blue-600" />
            <span>Service Locations Covered</span>
          </h2>

          <div className="flex flex-wrap gap-2">
            {serviceAreas.map((area, idx) => (
              <div
                key={idx}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-50 border border-blue-100 text-blue-800 text-xs font-bold"
              >
                <MapPin className="w-3.5 h-3.5 text-blue-600" />
                <span>{area}</span>
              </div>
            ))}
          </div>
        </div>

        {/* ─── 4. ABOUT SERVICES ─── */}
        {pro.description && (
          <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm p-6 sm:p-8 space-y-3">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Briefcase className="w-5 h-5 text-teal-600" />
              <span>About Services</span>
            </h2>
            <p className="text-slate-700 text-sm sm:text-base leading-relaxed whitespace-pre-line">
              {pro.description}
            </p>
          </div>
        )}

        {/* ─── 5. WORKING HOURS / AVAILABILITY SCHEDULE (Matches App) ─── */}
        {(weeklyRows.length > 0 || todaySummary) && (
          <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm p-6 sm:p-8 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <Clock className="w-5 h-5 text-teal-600" />
                <span>Working Hours</span>
              </h2>
              {todaySummary && (
                <span
                  className={`text-xs font-extrabold px-3 py-1 rounded-full ${
                    todaySummary === 'Closed Today'
                      ? 'bg-red-50 text-red-700 border border-red-200'
                      : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  }`}
                >
                  {todaySummary}
                </span>
              )}
            </div>

            {weeklyRows.length > 0 && (
              <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200 space-y-2">
                {weeklyRows.map((row) => (
                  <div
                    key={row.key}
                    className="flex items-center justify-between text-xs sm:text-sm gap-2"
                  >
                    <span
                      className={
                        row.isToday
                          ? 'font-extrabold text-teal-700'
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
        )}

        {/* ─── 6. WORK & PORTFOLIO PHOTOS (Lightbox) ─── */}
        <ImageGalleryLightbox
          photos={[
            ...(pro.portfolioPhotos || []),
            ...((pro as any).images || []),
            ...((pro as any).gallery || []),
          ]}
          title={pro.fullName}
        />

        {/* ─── 7. SOCIAL & ONLINE PROFILES ─── */}
        {(pro.instagramUrl ||
          pro.youtubeUrl ||
          pro.linkedinUrl ||
          pro.twitterUrl ||
          pro.facebookUrl ||
          pro.websiteUrl) && (
          <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm p-6 sm:p-8 space-y-4">
            <h2 className="text-lg font-bold text-slate-900">Social & Online Profiles</h2>
            <div className="flex flex-wrap gap-2.5">
              {pro.instagramUrl && (
                <a
                  href={normalizeUrl(pro.instagramUrl)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-pink-50 border border-pink-200 text-pink-700 text-xs font-bold hover:bg-pink-100 transition"
                >
                  <span>Instagram</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
              {pro.youtubeUrl && (
                <a
                  href={normalizeUrl(pro.youtubeUrl)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold hover:bg-red-100 transition"
                >
                  <span>YouTube</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
              {pro.linkedinUrl && (
                <a
                  href={normalizeUrl(pro.linkedinUrl)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-50 border border-blue-200 text-blue-700 text-xs font-bold hover:bg-blue-100 transition"
                >
                  <span>LinkedIn</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
              {pro.twitterUrl && (
                <a
                  href={normalizeUrl(pro.twitterUrl)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 border border-slate-200 text-slate-800 text-xs font-bold hover:bg-slate-200 transition"
                >
                  <span>Twitter / X</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
              {pro.facebookUrl && (
                <a
                  href={normalizeUrl(pro.facebookUrl)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-700 text-xs font-bold hover:bg-indigo-100 transition"
                >
                  <span>Facebook</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
              {pro.websiteUrl && (
                <a
                  href={normalizeUrl(pro.websiteUrl)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold hover:bg-emerald-100 transition"
                >
                  <span>Website</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          </div>
        )}

        {/* ─── 8. CLIENT REVIEWS & RATINGS (Matches App) ─── */}
        <ProfessionalReviews
          professionalId={pro.id}
          professionalName={pro.fullName}
          ownerUid={pro.userId || pro.ownerUid}
          initialRatingAvg={ratingAvg}
          initialRatingCount={ratingCount}
        />

        {/* ─── 9. DIRECT CONNECT NOTICE ─── */}
        <div className="rounded-3xl bg-emerald-50 border border-emerald-200/80 p-5 flex items-start gap-3.5">
          <div className="w-9 h-9 rounded-xl bg-white text-emerald-600 flex items-center justify-center shrink-0 shadow-xs border border-emerald-100">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div className="space-y-0.5">
            <h3 className="text-sm font-extrabold text-emerald-950">Kurnool One Direct Connect</h3>
            <p className="text-xs text-emerald-800 leading-relaxed">
              Connect directly with local self-employed professionals with 0% middleman commission. We advise discussing service scope and pricing before work starts.
            </p>
          </div>
        </div>

        {/* ─── 10. THIRD-PARTY LEGAL DISCLAIMER (Matches App) ─── */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 flex items-start gap-3">
          <Info className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
          <p className="text-xs text-slate-600 leading-relaxed">
            <strong>Disclaimer:</strong> Rates, credentials, and services are offered directly by this independent professional. Kurnool One is a discovery platform and does not employ or guarantee individual service quality. Users should verify credentials independently.
          </p>
        </div>

        {/* ─── 11. REPORT PROFILE LINK & MODAL (Matches App) ─── */}
        <ReportListingButton
          targetId={pro.id}
          targetTitle={pro.fullName}
          reportType="professional"
        />
      </div>
    </div>
  );
}
