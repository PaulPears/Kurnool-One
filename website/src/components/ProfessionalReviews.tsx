'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Star, MessageSquarePlus, X, CheckCircle2, Loader2 } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import AppInstallModal from '@/components/AppInstallModal';
import {
  fetchProfessionalReviews,
  addProfessionalReview,
  ProfessionalReview,
} from '@/services/directoryService';

interface ProfessionalReviewsProps {
  professionalId: string;
  professionalName: string;
  ownerUid?: string;
  initialRatingAvg?: number;
  initialRatingCount?: number;
}

export default function ProfessionalReviews({
  professionalId,
  professionalName,
  ownerUid,
  initialRatingAvg = 0,
  initialRatingCount = 0,
}: ProfessionalReviewsProps) {
  const { user } = useAuth();
  const { t } = useLanguage();
  const [reviews, setReviews] = useState<ProfessionalReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isOwner = Boolean(user?.uid && ownerUid && user.uid === ownerUid);

  useEffect(() => {
    let isMounted = true;
    fetchProfessionalReviews(professionalId)
      .then((revs) => {
        if (isMounted) {
          setReviews(revs);
          setLoading(false);
        }
      })
      .catch(() => {
        if (isMounted) setLoading(false);
      });
    return () => {
      isMounted = false;
    };
  }, [professionalId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!comment.trim()) {
      setError('Please write a brief comment about your service experience.');
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      await addProfessionalReview(
        professionalId,
        user.uid,
        user.displayName || 'Kurnool Resident',
        user.photoURL || '',
        rating,
        comment.trim()
      );

      const newReview: ProfessionalReview = {
        id: `temp-${Date.now()}`,
        professionalId,
        userId: user.uid,
        userName: user.displayName || 'Kurnool Resident',
        userPhoto: user.photoURL || '',
        rating,
        comment: comment.trim(),
        createdAt: new Date().toISOString(),
      };

      setReviews((prev) => [newReview, ...prev]);
      setSubmitted(true);
      setTimeout(() => {
        setSubmitted(false);
        setModalOpen(false);
        setComment('');
        setRating(5);
      }, 1500);
    } catch (err: any) {
      setError(err?.message || 'Failed to submit review. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const displayCount = reviews.length > 0 ? reviews.length : initialRatingCount;
  const displayAvg =
    reviews.length > 0
      ? Number((reviews.reduce((sum, r) => sum + (r.rating || 5), 0) / reviews.length).toFixed(1))
      : initialRatingAvg;

  return (
    <div className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-8 shadow-sm space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-5">
        <div>
          <h2 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <span>{t('Client Reviews & Ratings', 'క్లయింట్ సమీక్షలు & రేటింగ్‌లు')}</span>
            <span className="text-xs font-bold text-slate-600 bg-slate-100 px-2.5 py-0.5 rounded-full">
              {displayCount}
            </span>
          </h2>
          {displayCount > 0 && (
            <div className="flex items-center gap-1.5 mt-1 text-xs text-slate-600">
              <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
              <span className="font-black text-slate-900">{displayAvg.toFixed(1)} / 5.0</span>
              <span>({displayCount} {displayCount === 1 ? 'rating' : 'ratings'})</span>
            </div>
          )}
        </div>

        {!isOwner && (
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-black shadow-md shadow-teal-600/20 transition active:scale-[0.98] cursor-pointer"
          >
            <MessageSquarePlus className="w-4 h-4" />
            <span>{t('+ Rate & Review', '+ రేటింగ్ & సమీక్ష')}</span>
          </button>
        )}
      </div>

      {loading ? (
        <div className="py-8 flex items-center justify-center text-slate-400 gap-2 text-sm">
          <Loader2 className="w-5 h-5 animate-spin text-teal-600" />
          <span>{t('Loading client reviews...', 'సమీక్షలను లోడ్ చేస్తోంది...')}</span>
        </div>
      ) : reviews.length === 0 ? (
        <div className="text-center py-8 bg-slate-50 rounded-2xl border border-dashed border-slate-200 p-6">
          <Star className="w-8 h-8 text-amber-400 mx-auto mb-2 opacity-50" />
          <p className="text-sm font-bold text-slate-700">
            {t('No reviews yet.', 'ఇంకా ఎలాంటి సమీక్షలు నమోదు కాలేదు.')}
          </p>
          <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
            {t(
              `Booked a service with ${professionalName}? Be the first client to share your feedback!`,
              `${professionalName} సేవలను ఉపయోగించారా? మొదటి సమీక్షను పంచుకోండి!`
            )}
          </p>
          {!isOwner && (
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="mt-4 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition cursor-pointer"
            >
              {t('Be the first to review', 'మొదటి సమీక్ష రాయండి')}
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {reviews.map((rev) => (
            <div
              key={rev.id}
              className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-full bg-teal-100 text-teal-800 flex items-center justify-center text-xs font-black">
                    {(rev.userName || 'R')[0].toUpperCase()}
                  </div>
                  <div>
                    <span className="block text-xs font-bold text-slate-900">{rev.userName}</span>
                    <span className="block text-[10px] text-slate-400">
                      {new Date(rev.createdAt).toLocaleDateString(undefined, {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric',
                      })}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-0.5">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <Star
                      key={s}
                      className={`w-3.5 h-3.5 ${
                        s <= rev.rating
                          ? 'text-amber-400 fill-amber-400'
                          : 'text-slate-200 fill-slate-100'
                      }`}
                    />
                  ))}
                </div>
              </div>
              <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-line">
                {rev.comment}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* Review Modal -> Redirect to App Install (Free Citizen Feature) */}
      <AppInstallModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        actionName="rate and review local professionals"
        strict
      />
      {false && modalOpen && (
        <div className="fixed inset-0 z-[70] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-md w-full p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-black text-slate-900">Rate & Review Professional</h3>
              <button
                type="button"
                aria-label="Close review modal"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {!user ? (
              <div className="py-6 text-center space-y-4">
                <p className="text-sm text-slate-600">
                  Please sign in to rate and review <strong className="text-slate-900">{professionalName}</strong>.
                </p>
                <Link
                  href={`/login?returnUrl=/professional/${professionalId}`}
                  className="inline-block px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-black transition"
                >
                  Sign In to Review
                </Link>
              </div>
            ) : submitted ? (
              <div className="py-8 text-center space-y-2">
                <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto" />
                <p className="text-base font-black text-slate-900">Review Submitted!</p>
                <p className="text-xs text-slate-600">
                  Thank you for rating this professional on Kurnool One.
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <p className="text-xs text-slate-600">
                  How was your service experience with <strong className="text-slate-900">{professionalName}</strong>?
                </p>

                <div className="flex items-center justify-center gap-2 py-2">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <button
                      key={s}
                      type="button"
                      aria-label={`Rate ${s} out of 5 stars`}
                      onClick={() => setRating(s)}
                      onMouseEnter={() => setHoverRating(s)}
                      onMouseLeave={() => setHoverRating(0)}
                      className="p-1 cursor-pointer transition-transform hover:scale-110"
                    >
                      <Star
                        className={`w-8 h-8 ${
                          s <= (hoverRating || rating)
                            ? 'text-amber-400 fill-amber-400'
                            : 'text-slate-300'
                        }`}
                      />
                    </button>
                  ))}
                </div>

                <textarea
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  rows={4}
                  maxLength={500}
                  placeholder="Share feedback on punctuality, pricing, and service quality..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500"
                />

                {error && <p className="text-xs font-semibold text-red-600">{error}</p>}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-black flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>Submit Review</span>
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
