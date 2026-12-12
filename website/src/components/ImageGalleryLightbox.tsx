'use client';

import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, X, Images } from 'lucide-react';

interface ImageGalleryLightboxProps {
  photos: string[];
  title: string;
}

export default function ImageGalleryLightbox({ photos, title }: ImageGalleryLightboxProps) {
  const uniquePhotos = Array.from(new Set(photos.filter((u) => typeof u === 'string' && u.trim().length > 0)));
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  if (uniquePhotos.length === 0) return null;

  const goPrev = () => {
    if (activeIndex === null) return;
    setActiveIndex((activeIndex - 1 + uniquePhotos.length) % uniquePhotos.length);
  };

  const goNext = () => {
    if (activeIndex === null) return;
    setActiveIndex((activeIndex + 1) % uniquePhotos.length);
  };

  return (
    <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-sm space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Images className="w-5 h-5 text-blue-600" />
          <h2 className="text-lg font-extrabold text-slate-900">Photo Gallery</h2>
        </div>
        <span className="text-xs font-bold text-slate-500">
          {uniquePhotos.length} {uniquePhotos.length === 1 ? 'Photo' : 'Photos'}
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
        {uniquePhotos.map((src, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => setActiveIndex(idx)}
            className="relative aspect-[4/3] rounded-2xl overflow-hidden bg-slate-100 border border-slate-200 hover:border-blue-400 hover:shadow-md transition group cursor-pointer"
          >
            <img
              src={src}
              alt={`${title} photo ${idx + 1}`}
              className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
              loading="lazy"
            />
          </button>
        ))}
      </div>

      {/* Fullscreen Lightbox */}
      {activeIndex !== null && (
        <div
          className="fixed inset-0 z-[70] bg-slate-950/95 backdrop-blur-sm flex flex-col items-center justify-center p-4"
          onClick={() => setActiveIndex(null)}
        >
          <div
            className="w-full max-w-4xl flex items-center justify-between text-white mb-4"
            onClick={(e) => e.stopPropagation()}
          >
            <span className="text-xs font-bold bg-white/10 px-3 py-1.5 rounded-full">
              {activeIndex + 1} / {uniquePhotos.length}
            </span>
            <button
              type="button"
              onClick={() => setActiveIndex(null)}
              className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition cursor-pointer"
              aria-label="Close gallery"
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
                onClick={goPrev}
                className="absolute left-2 sm:left-4 z-10 p-2.5 rounded-full bg-black/60 hover:bg-black/80 text-white transition cursor-pointer"
                aria-label="Previous photo"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>
            )}

            <img
              src={uniquePhotos[activeIndex]}
              alt={`${title} full photo ${activeIndex + 1}`}
              className="max-h-[75vh] max-w-full rounded-2xl object-contain shadow-2xl"
            />

            {uniquePhotos.length > 1 && (
              <button
                type="button"
                onClick={goNext}
                className="absolute right-2 sm:right-4 z-10 p-2.5 rounded-full bg-black/60 hover:bg-black/80 text-white transition cursor-pointer"
                aria-label="Next photo"
              >
                <ChevronRight className="w-6 h-6" />
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
