'use client';

import React, { useState } from 'react';
import { Building2, ChevronLeft, ChevronRight, X, ZoomIn } from 'lucide-react';

interface BusinessCoverHeroProps {
  photos: string[];
  title: string;
  children: React.ReactNode;
}

export default function BusinessCoverHero({ photos, title, children }: BusinessCoverHeroProps) {
  const uniquePhotos = Array.from(
    new Set(photos.filter((u) => typeof u === 'string' && u.trim().length > 0))
  );
  const [currentIdx, setCurrentIdx] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const prev = (e: React.MouseEvent) => {
    e.stopPropagation();
    setCurrentIdx((i) => (i - 1 + uniquePhotos.length) % uniquePhotos.length);
  };

  const next = (e: React.MouseEvent) => {
    e.stopPropagation();
    setCurrentIdx((i) => (i + 1) % uniquePhotos.length);
  };

  return (
    <>
      <div
        className={`relative h-64 sm:h-96 w-full bg-slate-100 overflow-hidden ${
          uniquePhotos.length > 0 ? 'cursor-pointer group' : ''
        }`}
        onClick={() => uniquePhotos.length > 0 && setLightboxOpen(true)}
      >
        {uniquePhotos.length > 0 ? (
          <img
            src={uniquePhotos[currentIdx]}
            alt={title}
            className="w-full h-full object-cover transition duration-300 group-hover:scale-[1.01]"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-blue-50 text-blue-600">
            <Building2 className="w-20 h-20" />
          </div>
        )}

        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent pointer-events-none" />

        {/* Photo counter & Zoom pill */}
        {uniquePhotos.length > 0 && (
          <div className="absolute top-4 right-4 z-10 inline-flex items-center gap-1.5 bg-black/65 backdrop-blur-xs text-white text-xs font-bold px-3 py-1.5 rounded-full">
            <ZoomIn className="w-3.5 h-3.5" />
            <span>
              {currentIdx + 1} / {uniquePhotos.length} • Tap to zoom
            </span>
          </div>
        )}

        {/* Carousel Prev / Next Arrows */}
        {uniquePhotos.length > 1 && (
          <>
            <button
              type="button"
              onClick={prev}
              aria-label="Previous photo"
              className="absolute left-3 top-1/2 -translate-y-1/2 z-10 p-2 rounded-full bg-black/50 hover:bg-black/75 text-white transition cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={next}
              aria-label="Next photo"
              className="absolute right-3 top-1/2 -translate-y-1/2 z-10 p-2 rounded-full bg-black/50 hover:bg-black/75 text-white transition cursor-pointer"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </>
        )}

        {/* Bottom Title Overlay */}
        <div
          className="absolute bottom-6 left-6 right-6 text-white"
          onClick={(e) => e.stopPropagation()}
        >
          {children}
        </div>
      </div>

      {/* Fullscreen Lightbox */}
      {lightboxOpen && uniquePhotos.length > 0 && (
        <div
          className="fixed inset-0 z-[70] bg-slate-950/95 backdrop-blur-sm flex flex-col items-center justify-center p-4"
          onClick={() => setLightboxOpen(false)}
        >
          <div
            className="w-full max-w-4xl flex items-center justify-between text-white mb-4"
            onClick={(e) => e.stopPropagation()}
          >
            <span className="text-xs font-bold bg-white/10 px-3 py-1.5 rounded-full">
              {currentIdx + 1} / {uniquePhotos.length} — {title}
            </span>
            <button
              type="button"
              onClick={() => setLightboxOpen(false)}
              className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition cursor-pointer"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div
            className="relative w-full max-w-4xl flex items-center justify-center"
            onClick={(e) => e.stopPropagation()}
          >
            {uniquePhotos.length > 1 && (
              <button
                type="button"
                onClick={prev}
                className="absolute left-2 sm:left-4 z-10 p-2.5 rounded-full bg-black/60 hover:bg-black/80 text-white transition cursor-pointer"
                aria-label="Previous photo"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>
            )}

            <img
              src={uniquePhotos[currentIdx]}
              alt={`${title} photo ${currentIdx + 1}`}
              className="max-h-[78vh] max-w-full rounded-2xl object-contain shadow-2xl"
            />

            {uniquePhotos.length > 1 && (
              <button
                type="button"
                onClick={next}
                className="absolute right-2 sm:right-4 z-10 p-2.5 rounded-full bg-black/60 hover:bg-black/80 text-white transition cursor-pointer"
                aria-label="Next photo"
              >
                <ChevronRight className="w-6 h-6" />
              </button>
            )}
          </div>
        </div>
      )}
    </>
  );
}
