'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface HorizontalAutoCarouselProps {
  children: React.ReactNode;
  itemCount: number;
  stepPx?: number;
  intervalMs?: number;
  ariaLabel: string;
}

/**
 * Lightweight, zero-dependency horizontal scroll carousel matching Mobile HomeScreen behavior.
 * Wraps SSR-rendered children so full SEO HTML stays intact with zero extra Firestore queries.
 */
export default function HorizontalAutoCarousel({
  children,
  itemCount,
  stepPx = 316,
  intervalMs = 3200,
  ariaLabel,
}: HorizontalAutoCarouselProps) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const pausedRef = useRef(false);
  const lastTouchAtRef = useRef(0);
  const resumeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const updateScrollButtons = () => {
    const el = trackRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 8);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 8);
  };

  useEffect(() => {
    updateScrollButtons();
    const el = trackRef.current;
    if (!el) return;
    const onResize = () => updateScrollButtons();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [itemCount]);

  useEffect(() => {
    if (itemCount <= 1) return;
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    const timer = setInterval(() => {
      const el = trackRef.current;
      if (!el || pausedRef.current) return;
      if (document.visibilityState !== 'visible') return;
      const maxScroll = el.scrollWidth - el.clientWidth;
      if (maxScroll <= 8) return;

      if (el.scrollLeft >= maxScroll - 12) {
        el.scrollTo({ left: 0, behavior: 'smooth' });
      } else {
        el.scrollBy({ left: stepPx, behavior: 'smooth' });
      }
    }, intervalMs);

    return () => clearInterval(timer);
  }, [itemCount, stepPx, intervalMs]);

  useEffect(() => {
    return () => {
      if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current);
    };
  }, []);

  const pauseTemporarily = (ms = 3500) => {
    pausedRef.current = true;
    if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current);
    resumeTimerRef.current = setTimeout(() => {
      pausedRef.current = false;
    }, ms);
  };

  const scrollByDirection = (direction: -1 | 1) => {
    const el = trackRef.current;
    if (!el) return;
    pauseTemporarily(4500);
    const maxScroll = el.scrollWidth - el.clientWidth;
    if (direction === 1 && el.scrollLeft >= maxScroll - 12) {
      el.scrollTo({ left: 0, behavior: 'smooth' });
    } else if (direction === -1 && el.scrollLeft <= 12) {
      el.scrollTo({ left: maxScroll, behavior: 'smooth' });
    } else {
      el.scrollBy({ left: direction * stepPx, behavior: 'smooth' });
    }
  };

  return (
    <div
      className="relative group"
      onMouseEnter={() => {
        if (Date.now() - lastTouchAtRef.current < 1000) return;
        pausedRef.current = true;
      }}
      onMouseLeave={() => {
        pausedRef.current = false;
      }}
      onFocusCapture={() => {
        pausedRef.current = true;
      }}
      onBlurCapture={() => {
        pausedRef.current = false;
      }}
    >
      {/* Desktop Prev / Next Arrow Controls (Only when content overflows) */}
      {(canScrollLeft || canScrollRight) && (
        <>
          <button
            type="button"
            onClick={() => scrollByDirection(-1)}
            aria-label={`Scroll ${ariaLabel} left`}
            className={`hidden sm:flex items-center justify-center absolute -left-3 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-white/95 border border-slate-200 shadow-lg text-slate-700 hover:bg-blue-600 hover:text-white hover:border-blue-600 transition cursor-pointer ${
              canScrollLeft ? 'opacity-100' : 'opacity-40 hover:opacity-100'
            }`}
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => scrollByDirection(1)}
            aria-label={`Scroll ${ariaLabel} right`}
            className={`hidden sm:flex items-center justify-center absolute -right-3 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-white/95 border border-slate-200 shadow-lg text-slate-700 hover:bg-blue-600 hover:text-white hover:border-blue-600 transition cursor-pointer ${
              canScrollRight ? 'opacity-100' : 'opacity-40 hover:opacity-100'
            }`}
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </>
      )}

      {/* Horizontal Scroll Track (Mobile + Desktop) */}
      <div
        ref={trackRef}
        role="region"
        aria-label={ariaLabel}
        onScroll={updateScrollButtons}
        onTouchStart={() => {
          lastTouchAtRef.current = Date.now();
          pausedRef.current = true;
        }}
        onTouchEnd={() => {
          lastTouchAtRef.current = Date.now();
          pauseTemporarily(3500);
        }}
        onTouchCancel={() => {
          lastTouchAtRef.current = Date.now();
          pauseTemporarily(2000);
        }}
        className="flex flex-nowrap overflow-x-auto snap-x snap-mandatory scroll-smooth no-scrollbar gap-4 sm:gap-5 pb-3 -mx-4 px-4 sm:mx-0 sm:px-1"
      >
        {children}
      </div>

      {/* Subtle Mobile Swipe Hint */}
      {itemCount > 1 && (
        <div className="flex sm:hidden items-center justify-end gap-1 text-[11px] font-bold text-slate-400 mt-1 pr-1">
          <span>Swipe for more</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </div>
      )}
    </div>
  );
}
