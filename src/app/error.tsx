'use client';

import React, { useEffect } from 'react';

interface ErrorPageProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function ErrorPage({ error, reset }: ErrorPageProps) {
  useEffect(() => {
    console.error('App error boundary:', error);
  }, [error]);

  return (
    <div
      dir="rtl"
      className="min-h-dvh w-full flex items-center justify-center bg-[#F7F8FA] p-6"
    >
      <div className="w-full max-w-md rounded-2xl bg-white border border-[#E5E7EB] shadow-lg p-6 text-center space-y-4">
        <h2 className="text-base font-bold text-[#111827]">
          خطایی در نمایش صفحه رخ داد
        </h2>
        <p className="text-xs leading-6 text-slate-600">
          {error.message || 'لطفاً صفحه را مجدداً بارگذاری کنید.'}
        </p>
        <div className="flex items-center justify-center gap-2">
          <button
            type="button"
            onClick={reset}
            className="rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] px-4 py-2 text-xs font-bold text-white cursor-pointer transition-colors"
          >
            تلاش مجدد
          </button>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="rounded-xl border border-[#E5E7EB] bg-white hover:bg-slate-50 px-4 py-2 text-xs font-bold text-slate-700 cursor-pointer transition-colors"
          >
            بارگذاری مجدد صفحه
          </button>
        </div>
      </div>
    </div>
  );
}
