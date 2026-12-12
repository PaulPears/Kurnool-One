import React from 'react';

export default function DirectoryLoading() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-8 py-6 sm:py-10 space-y-6 animate-pulse">
      <div className="rounded-3xl bg-white border border-slate-200 p-6 sm:p-10 space-y-4">
        <div className="h-5 w-44 rounded-full bg-slate-200" />
        <div className="h-9 w-72 max-w-full rounded-xl bg-slate-200" />
        <div className="h-4 w-96 max-w-full rounded-lg bg-slate-100" />
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2">
          <div className="h-11 rounded-xl bg-slate-100 sm:col-span-2" />
          <div className="h-11 rounded-xl bg-blue-100" />
        </div>
      </div>

      <div className="flex gap-3">
        <div className="h-11 w-32 rounded-2xl bg-blue-100" />
        <div className="h-11 w-36 rounded-2xl bg-slate-200" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="rounded-3xl bg-white border border-slate-200 overflow-hidden">
            <div className="h-44 bg-slate-200" />
            <div className="p-5 space-y-3">
              <div className="h-5 w-3/4 rounded-lg bg-slate-200" />
              <div className="h-3 w-full rounded bg-slate-100" />
              <div className="h-3 w-2/3 rounded bg-slate-100" />
              <div className="h-10 w-full rounded-xl bg-slate-100 mt-4" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
