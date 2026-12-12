import React from 'react';
import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="min-h-[65vh] flex items-center justify-center px-4 py-16">
      <div className="max-w-md w-full bg-white border border-slate-200 rounded-3xl p-8 text-center shadow-sm space-y-4">
        <div className="inline-flex px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-black uppercase tracking-wider">
          404 • Page Not Found
        </div>
        <h1 className="text-2xl sm:text-3xl font-black text-slate-900">
          This page doesn&apos;t exist
        </h1>
        <p className="text-sm text-slate-600 leading-relaxed">
          The listing or page you&apos;re looking for may have moved or been removed.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            href="/"
            className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold transition"
          >
            Back to Home
          </Link>
          <Link
            href="/directory"
            className="px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-sm font-bold transition"
          >
            Browse Directory
          </Link>
        </div>
      </div>
    </div>
  );
}
