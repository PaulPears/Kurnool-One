'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Newspaper,
  Calendar,
  MapPin,
  Share2,
  PlusCircle,
  CheckCircle2,
  Filter,
  Search,
  X,
  User,
  ShieldCheck,
  ArrowLeft,
  Sparkles,
  ExternalLink,
  Clock,
} from 'lucide-react';
import {
  fetchNews,
  submitNewsStory,
  NewsItem,
} from '@/services/directoryService';
import { useLanguage } from '@/context/LanguageContext';
import AppInstallModal from '@/components/AppInstallModal';
import { useAuth } from '@/context/AuthContext';
import { getISTDateString } from '@/utils/workingHoursHelper';

const NEWS_CATEGORIES = ['All', 'Development', 'Civic', 'Traffic', 'Culture & Tourism', 'Energy', 'General'];

const extractYouTubeId = (url?: string): string | null => {
  if (!url) return null;
  const match = url.match(
    /(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/
  );
  return match ? match[1] : null;
};

export default function NewsClient({ initialNews = [] }: { initialNews?: NewsItem[] }) {
  const { language, t } = useLanguage();
  const { user } = useAuth();
  const [selectedCat, setSelectedCat] = useState('All');
  const [newsList, setNewsList] = useState<NewsItem[]>(initialNews);
  const [loading, setLoading] = useState(initialNews.length === 0);
  const [searchQuery, setSearchQuery] = useState('');

  // Story Reader Modal State
  const [readerModalOpen, setReaderModalOpen] = useState(false);
  const [activeStory, setActiveStory] = useState<NewsItem | null>(null);

  // Submit News Modal State (Citizen Journalism)
  const [submitModalOpen, setSubmitModalOpen] = useState(false);
  const [appModalOpen, setAppModalOpen] = useState(false);
  const [headlineEn, setHeadlineEn] = useState('');
  const [headlineTe, setHeadlineTe] = useState('');
  const [category, setCategory] = useState('Civic');
  const [area, setArea] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [contentEn, setContentEn] = useState('');
  const [contentTe, setContentTe] = useState('');
  const [reporterName, setReporterName] = useState('');
  const [reporterPhone, setReporterPhone] = useState('');
  const [truthConfirmed, setTruthConfirmed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);

  const loadNews = async () => {
    setLoading(true);
    try {
      const data = await fetchNews();
      setNewsList(data || []);
    } catch (err) {
      console.error(err);
      setNewsList([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialNews.length === 0) {
      loadNews();
    }
  }, [initialNews.length]);

  const handleSubmitNews = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    if (!user) {
      window.location.href = '/login?returnUrl=/news';
      return;
    }
    const cleanPhone = reporterPhone.replace(/\D/g, '').slice(-10);
    if (!headlineEn.trim() || !contentEn.trim() || !reporterName.trim() || cleanPhone.length !== 10) {
      alert(t('Please fill in Title, Details, Contributor Name, and a valid 10-digit Phone.', 'దయచేసి శీర్షిక, వివరాలు, మీ పేరు మరియు 10 అంకెల ఫోన్ నంబర్‌ను నమోదు చేయండి.'));
      return;
    }
    if (!truthConfirmed) {
      alert(t('Please confirm the accuracy of your city update.', 'దయచేసి మీ అప్‌డేట్ వివరాలు నిజమైనవని ధృవీకరించండి.'));
      return;
    }

    setSubmitting(true);
    try {
      await submitNewsStory({
        title_en: headlineEn.trim().slice(0, 140),
        title_te: (headlineTe.trim() || headlineEn.trim()).slice(0, 140),
        category,
        area: (area.trim() || 'Kurnool City').slice(0, 80),
        imageUrl: imageUrl.trim() || 'https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?w=800',
        content_en: contentEn.trim().slice(0, 2000),
        content_te: (contentTe.trim() || contentEn.trim()).slice(0, 2000),
        source: `${reporterName.trim().slice(0, 60)} (Community Contributor)`,
        authorName: reporterName.trim().slice(0, 60),
        authorPhone: cleanPhone,
        publishedAt: getISTDateString(),
        status: 'pending_approval',
      });

      setSubmitSuccess(true);
      setTimeout(() => {
        setSubmitSuccess(false);
        setSubmitModalOpen(false);
        setHeadlineEn('');
        setHeadlineTe('');
        setContentEn('');
        setContentTe('');
        setArea('');
        setImageUrl('');
        setReporterName('');
        setReporterPhone('');
        setTruthConfirmed(false);
      }, 2500);
    } catch (err) {
      console.error(err);
      alert(t('Failed to submit city update. Please try again.', 'అప్‌డేట్ సమర్పణ విఫలమైంది. దయచేసి మళ్ళీ ప్రయత్నించండి.'));
    } finally {
      setSubmitting(false);
    }
  };

  const filteredNews = newsList.filter((item) => {
    const matchesCat = selectedCat === 'All' || item.category === selectedCat;
    const q = searchQuery.toLowerCase();
    const matchesQuery =
      !searchQuery ||
      (item.title_en || '').toLowerCase().includes(q) ||
      (item.title_te && item.title_te.toLowerCase().includes(q)) ||
      (item.area && item.area.toLowerCase().includes(q));
    return matchesCat && matchesQuery;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-8 py-10 space-y-10">
      {/* Hero Header */}
      <div className="relative overflow-hidden bg-gradient-to-r from-blue-900 via-indigo-800 to-slate-900 text-white rounded-3xl p-8 sm:p-12 shadow-xl">
        <div className="relative z-10 max-w-3xl space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/20 backdrop-blur-md text-white text-xs font-bold uppercase tracking-wider">
            <Newspaper className="w-4 h-4 text-blue-200" />
            <span>{t('Kurnool City Updates & Announcements', 'కర్నూలు నగర విశేషాలు & ప్రకటనలు')}</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-black text-white leading-tight">
            {t('Local Kurnool City Updates', 'కర్నూలు స్థానిక విశేషాలు & తాజా అప్‌డేట్స్')}
          </h1>

          <p className="text-blue-100 text-sm sm:text-base leading-relaxed">
            {t(
              'Stay informed with city infrastructure updates, civic alerts, cultural events, and community notices from across Kurnool.',
              'కర్నూలు నగర అభివృద్ధి, మౌలిక వసతులు, పౌర విశేషాలు మరియు స్థానిక అప్‌డేట్లను ఎప్పటికప్పుడు తెలుసుకోండి.'
            )}
          </p>

          <div className="pt-2 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setAppModalOpen(true)}
              className="inline-flex items-center gap-2 px-5 sm:px-6 py-3 rounded-2xl bg-white text-blue-900 hover:bg-blue-50 font-bold text-xs sm:text-sm shadow-lg transition cursor-pointer"
            >
              <PlusCircle className="w-4 h-4 text-blue-700 shrink-0" />
              <span className="whitespace-nowrap">{t('Share a City Update', 'నగర అప్‌డేట్ షేర్ చేయండి')}</span>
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

      {/* Category Filter Pills (Clean like App — no unnecessary search bar) */}
      <div className="bg-white p-4 sm:p-5 rounded-3xl border border-slate-200 shadow-xs space-y-3">
        <div className="flex items-center gap-2">
          <Newspaper className="w-4 h-4 text-blue-600" />
          <h2 className="font-extrabold text-slate-900 text-sm sm:text-base">
            {t('Latest City Updates & Events', 'తాజా నగర విశేషాలు & అప్‌డేట్స్')}
          </h2>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pt-3 border-t border-slate-100">
          {NEWS_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCat(cat)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold shrink-0 transition cursor-pointer ${
                selectedCat === cat
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-slate-50 border border-slate-200 text-slate-700 hover:bg-slate-100'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* News Grid */}
      {loading ? (
        <div className="py-20 text-center space-y-3">
          <div className="w-8 h-8 border-3 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs text-slate-500 font-medium">{t('Loading city news...', 'తాజా వార్తలు సేకరిస్తున్నాము...')}</p>
        </div>
      ) : filteredNews.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center space-y-4">
          <Newspaper className="w-12 h-12 text-slate-300 mx-auto" />
          <h3 className="font-extrabold text-slate-800 text-lg">
            {t('No news stories found in this category.', 'ఈ విభాగంలో వార్తలు లేవు.')}
          </h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            {t(
              'Know something happening in Kurnool? Submit the first story.',
              'కర్నూలులో ఏదైనా విశేషం జరిగిందా? మొదటి వార్తను మీరే సమర్పించండి.'
            )}
          </p>
          <button
            type="button"
            onClick={() => setAppModalOpen(true)}
            className="px-6 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white font-bold text-xs transition cursor-pointer shadow-md shadow-blue-100"
          >
            {t('Share a City Update', 'నగర అప్‌డేట్ షేర్ చేయండి')}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredNews.map((item) => {
            const hasVideo = item.mediaType === 'video' || Boolean(item.videoUrl || item.youtubeUrl);
            const ytId = extractYouTubeId(item.youtubeUrl);
            const posterSrc = item.videoThumbnailUrl || item.imageUrl || (ytId ? `https://img.youtube.com/vi/${ytId}/hqdefault.jpg` : '');
            return (
            <div
              key={item.id}
              onClick={() => {
                setActiveStory(item);
                setReaderModalOpen(true);
              }}
              className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-xs hover:shadow-xl transition flex flex-col justify-between cursor-pointer group"
            >
              <div>
                {(posterSrc || hasVideo) && (
                  <div className="relative h-48 bg-slate-900 overflow-hidden">
                    {posterSrc ? (
                      <img
                        src={posterSrc}
                        alt={item.title_en}
                        className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-slate-900 to-blue-950 text-white">
                        <span className="text-xs font-black tracking-wider uppercase opacity-80">Video Update</span>
                      </div>
                    )}
                    {item.category && (
                      <div className="absolute top-3 left-3 bg-blue-700/90 backdrop-blur-md text-white text-[11px] font-black px-3 py-1 rounded-full uppercase">
                        {item.category}
                      </div>
                    )}
                    {hasVideo && (
                      <div className="absolute inset-0 bg-black/25 flex items-center justify-center">
                        <div className="w-12 h-12 rounded-full bg-white/95 text-blue-700 shadow-lg flex items-center justify-center font-black text-lg pl-0.5">
                          ▶
                        </div>
                        <span className="absolute bottom-3 right-3 bg-slate-950/85 text-white text-[10px] font-black px-2.5 py-1 rounded-full uppercase tracking-wider">
                          {item.videoAspectRatio === '9:16' ? 'REEL VIDEO' : 'VIDEO'}
                        </span>
                      </div>
                    )}
                  </div>
                )}

                <div className="p-6 space-y-3">
                  <div className="flex items-center justify-between text-[11px] text-slate-500 font-medium">
                    <div className="flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-slate-400" />
                      <span>{item.publishedAt}</span>
                    </div>

                    {item.area && (
                      <div className="flex items-center gap-1 text-slate-600 bg-slate-50 px-2.5 py-0.5 rounded-full border border-slate-100">
                        <MapPin className="w-3 h-3 text-slate-400" />
                        <span className="truncate max-w-[120px]">{item.area}</span>
                      </div>
                    )}
                  </div>

                  <h3 className="font-extrabold text-slate-900 text-base leading-snug group-hover:text-blue-700 transition line-clamp-2">
                    {language === 'te' && item.title_te ? item.title_te : item.title_en}
                  </h3>

                  <p className="text-xs text-slate-600 line-clamp-3 leading-relaxed">
                    {language === 'te' && item.content_te
                      ? item.content_te
                      : item.content_en || (item as any).summary_en || ''}
                  </p>
                </div>
              </div>

              <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-blue-700">
                <span>{item.source || t('Kurnool One Updates', 'కర్నూలు వన్ అప్‌డేట్స్')}</span>
                <span className="flex items-center gap-1 text-slate-500 group-hover:text-blue-700 transition">
                  {hasVideo ? t('Watch Update', 'వీడియో చూడండి') : t('Read Full Story', 'పూర్తి వివరాలు')} →
                </span>
              </div>
            </div>
            );
          })}
        </div>
      )}

      {/* Story Reader Full Modal */}
      {readerModalOpen && activeStory && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 sm:p-8 shadow-2xl relative space-y-6">
            <button
              onClick={() => setReaderModalOpen(false)}
              className="absolute top-5 right-5 p-2 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-700 transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            {(() => {
              const ytId = extractYouTubeId(activeStory.youtubeUrl);
              const isReel = activeStory.videoAspectRatio === '9:16';
              const isSquare = activeStory.videoAspectRatio === '1:1';
              if (activeStory.videoUrl) {
                return (
                  <div className={`rounded-2xl overflow-hidden bg-black flex items-center justify-center ${isReel ? 'max-w-[320px] mx-auto aspect-[9/16]' : isSquare ? 'max-w-md mx-auto aspect-square' : 'w-full aspect-video'}`}>
                    <video
                      src={activeStory.videoUrl}
                      poster={activeStory.videoThumbnailUrl || activeStory.imageUrl || undefined}
                      controls
                      playsInline
                      preload="metadata"
                      className="w-full h-full max-h-[70vh] object-contain"
                    />
                  </div>
                );
              }
              if (ytId) {
                return (
                  <div className={`rounded-2xl overflow-hidden bg-black ${isReel ? 'max-w-[320px] mx-auto aspect-[9/16]' : 'w-full aspect-video'}`}>
                    <iframe
                      src={`https://www.youtube.com/embed/${ytId}`}
                      title={activeStory.title_en}
                      className="w-full h-full border-0"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  </div>
                );
              }
              if (activeStory.imageUrl) {
                return (
                  <div className="h-64 rounded-2xl overflow-hidden bg-slate-100">
                    <img
                      src={activeStory.imageUrl}
                      alt={activeStory.title_en}
                      className="w-full h-full object-cover"
                    />
                  </div>
                );
              }
              return null;
            })()}

            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                {activeStory.category && (
                  <span className="px-3 py-1 rounded-full bg-blue-100 text-blue-800 font-bold uppercase tracking-wider">
                    {activeStory.category}
                  </span>
                )}
                {activeStory.area && (
                  <span className="px-3 py-1 rounded-full bg-slate-100 text-slate-700 font-medium flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-slate-400" />
                    <span>{activeStory.area}</span>
                  </span>
                )}
                <span className="text-slate-400">•</span>
                <span className="text-slate-500">{activeStory.publishedAt}</span>
              </div>

              <h2 className="text-2xl sm:text-3xl font-black text-slate-900 leading-tight">
                {language === 'te' && activeStory.title_te ? activeStory.title_te : activeStory.title_en}
              </h2>

              <div className="text-xs text-slate-500 font-semibold border-b border-slate-100 pb-3">
                {t('Shared by:', 'సమర్పించినవారు:')} <span className="text-slate-800 font-bold">{activeStory.source || 'Community Member'}</span>
              </div>

              <div className="text-slate-700 text-sm leading-relaxed space-y-4 whitespace-pre-line pt-2">
                {language === 'te' && activeStory.content_te
                  ? activeStory.content_te
                  : activeStory.content_en || (activeStory as any).summary_en || ''}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Citizen Journalism: Submit News Modal */}
      {submitModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 sm:p-8 shadow-2xl relative space-y-6">
            <button
              type="button"
              aria-label="Close modal"
              onClick={() => setSubmitModalOpen(false)}
              className="absolute top-5 right-5 p-2 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-700 transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-700 uppercase">
                <Newspaper className="w-4 h-4" />
                <span>{t('Community Updates Desk', 'నగర విశేషాల విభాగం')}</span>
              </div>
              <h3 className="text-2xl font-black text-slate-900">
                {t('Share a Local City Update', 'స్థానిక నగర అప్‌డేట్ షేర్ చేయండి')}
              </h3>
              <p className="text-xs text-slate-500">
                {t(
                  'Your update will be reviewed by our moderation team and published live across Kurnool One.',
                  'మీ అప్‌డేట్ మా బృందం పరిశీలించిన తర్వాత కర్నూలు వన్‌లో లైవ్ చేయబడుతుంది.'
                )}
              </p>
            </div>

            {submitSuccess ? (
              <div className="p-8 text-center space-y-3 bg-emerald-50 rounded-2xl border border-emerald-200">
                <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
                <h4 className="font-extrabold text-emerald-900 text-base">
                  {t('City Update Submitted for Review!', 'అప్‌డేట్ సమీక్ష కోసం సమర్పించబడింది!')}
                </h4>
                <p className="text-xs text-emerald-700 leading-relaxed">
                  {t(
                    'Thank you for sharing. Once approved by our moderation team, your update will appear live on the website and mobile app.',
                    'షేర్ చేసినందుకు ధన్యవాదాలు. నిర్ధారణ అనంతరం వెబ్‌సైట్ మరియు మొబైల్ యాప్‌లో లైవ్ అవుతుంది.'
                  )}
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmitNews} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {t('Update Title (English) *', 'శీర్షిక (ఇంగ్లీష్) *')}
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={140}
                    placeholder="e.g. Traffic Diverted at Raj Vihar Center for Road Repair"
                    value={headlineEn}
                    onChange={(e) => setHeadlineEn(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-hidden focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {t('Update Title (Telugu - Optional)', 'శీర్షిక (తెలుగు - ఐచ్ఛికం)')}
                  </label>
                  <input
                    type="text"
                    maxLength={140}
                    placeholder="ఉదా: రాజ్ విహార్ సెంటర్ వద్ద ట్రాఫిక్ మళ్లింపు"
                    value={headlineTe}
                    onChange={(e) => setHeadlineTe(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-hidden focus:border-blue-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      {t('Category *', 'వర్గం *')}
                    </label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-hidden focus:border-blue-500 bg-white"
                    >
                      {['Civic', 'Development', 'Traffic', 'Culture & Tourism', 'Energy', 'General'].map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      {t('Location / Area in Kurnool *', 'ప్రాంతం / కూడలి *')}
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={80}
                      placeholder="e.g. Raj Vihar, Collectorate, C-Camp"
                      value={area}
                      onChange={(e) => setArea(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-hidden focus:border-blue-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {t('Photo URL (Optional)', 'ఫోటో లింక్ (ఐచ్ఛికం)')}
                  </label>
                  <input
                    type="url"
                    maxLength={400}
                    placeholder="https://..."
                    value={imageUrl}
                    onChange={(e) => setImageUrl(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-hidden focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {t('Detailed Update (English) *', 'వివరాలు (ఇంగ్లీష్) *')}
                  </label>
                  <textarea
                    rows={4}
                    required
                    maxLength={2000}
                    placeholder="Provide clear factual details..."
                    value={contentEn}
                    onChange={(e) => setContentEn(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-hidden focus:border-blue-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      {t('Your Name *', 'మీ పేరు *')}
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={60}
                      placeholder="e.g. S. Srinivas"
                      value={reporterName}
                      onChange={(e) => setReporterName(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-hidden focus:border-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      {t('Contact Phone *', 'ఫోన్ నంబర్ *')}
                    </label>
                    <input
                      type="tel"
                      required
                      maxLength={14}
                      placeholder="98480XXXXX"
                      value={reporterPhone}
                      onChange={(e) => setReporterPhone(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-hidden focus:border-blue-500"
                    />
                  </div>
                </div>

                {/* Accuracy Declaration */}
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-2xl flex items-start gap-3">
                  <input
                    type="checkbox"
                    id="truth-confirm"
                    checked={truthConfirmed}
                    onChange={(e) => setTruthConfirmed(e.target.checked)}
                    className="mt-1 w-4 h-4 text-blue-600 rounded-sm cursor-pointer"
                  />
                  <label htmlFor="truth-confirm" className="text-[11px] text-slate-600 leading-relaxed cursor-pointer">
                    <span className="font-bold text-slate-800 block">
                      {t('Community Accuracy Declaration:', 'నిజాయితీ ప్రకటన:')}
                    </span>
                    {t(
                      'I declare that this city update is factual and accurate to the best of my knowledge. I understand misleading or abusive content will be rejected.',
                      'ఈ అప్‌డేట్ వాస్తవమైనదని మరియు నా పరిజ్ఞానం మేరకు నిజమైనదని ధృవీకరిస్తున్నాను.'
                    )}
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3 rounded-2xl bg-blue-700 hover:bg-blue-800 text-white font-bold text-xs transition shadow-md shadow-blue-200 cursor-pointer disabled:opacity-50"
                >
                  {submitting ? t('Submitting Update...', 'సమర్పించబడుతోంది...') : t('Submit Update for Moderation', 'పరిశీలన కోసం సమర్పించండి')}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
      {/* App Install Modal for Free Citizen City Update Submission */}
      <AppInstallModal
        isOpen={appModalOpen}
        onClose={() => setAppModalOpen(false)}
        actionName="submit a City Update with photo upload and get instant civic alerts"
        strict
      />
    </div>
  );
}

