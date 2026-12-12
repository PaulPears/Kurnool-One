import React from 'react';

export default function ExploreLoading() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-8 py-6 sm:py-10 space-y-6 animate-pulse">
      <div className="rounded-3xl bg-slate-200 h-44 sm:h-52 w-full" />
      <div className="flex gap-3">
        <div className="h-10 w-40 rounded-xl bg-slate-200" />
        <div className="h-10 w-40 rounded-xl bg-slate-200" />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-8">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="rounded-3xl bg-white border border-slate-200 overflow-hidden">
            <div className="h-52 bg-slate-200" />
            <div className="p-5 space-y-3">
              <div className="h-5 w-2/3 rounded-lg bg-slate-200" />
              <div className="h-3 w-full rounded bg-slate-100" />
              <div className="h-3 w-4/5 rounded bg-slate-100" />
              <div className="h-10 w-full rounded-xl bg-slate-200 mt-4" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
