'use client';

import React, { useEffect, useState } from 'react';
import { RefreshIcon, WifiOffIcon } from '@/components/ui/Icons';

interface OfflineScreenProps {
  visible: boolean;
  isDeviceOffline: boolean;
  onRetry: () => Promise<boolean> | boolean;
}

export const OfflineScreen: React.FC<OfflineScreenProps> = ({
  visible,
  isDeviceOffline,
  onRetry,
}) => {
  const [retrying, setRetrying] = useState(false);
  const [retryFailed, setRetryFailed] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
    if (!window.isSecureContext) return;

    navigator.serviceWorker.register('/sw.js').catch(() => {
      // ignore service worker registration errors in unsupported contexts
    });
  }, []);

  useEffect(() => {
    if (!visible) {
      setRetryFailed(false);
    }
  }, [visible]);

  if (!visible) return null;

  const handleRetryClick = async () => {
    if (retrying) return;
    setRetrying(true);
    setRetryFailed(false);
    try {
      const ok = await onRetry();
      if (!ok) {
        setRetryFailed(true);
      }
    } finally {
      setRetrying(false);
    }
  };

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="connection-error-title"
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-[#F7F8FA]/95 backdrop-blur-sm p-5"
    >
      <div className="w-full max-w-md rounded-3xl bg-white border border-[#E5E7EB] shadow-[0_20px_55px_rgba(17,24,39,0.12)] p-7 text-center animate-modal-in">
        <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center">
          <WifiOffIcon className="w-8 h-8" />
        </div>

        <h2 id="connection-error-title" className="text-lg font-extrabold text-[#111827]">
          {isDeviceOffline ? 'اتصال اینترنت قطع است' : 'خطا در برقراری ارتباط با سرور'}
        </h2>

        <p className="mt-2.5 text-xs sm:text-[13px] leading-6 text-slate-600">
          {isDeviceOffline
            ? 'دستگاه شما در حال حاضر به اینترنت یا شبکه متصل نیست. لطفاً اتصال وای‌فای یا دیتای موبایل خود را بررسی کنید.'
            : 'ارتباط با سرور سامانه تقوابار ایرانیان برقرار نشد. ممکن است سرور موقتاً در دسترس نباشد یا شبکه قطع شده باشد.'}
        </p>

        <div className="mt-4 rounded-2xl bg-[#F8FAFC] border border-[#E5E7EB] px-4 py-3 text-right text-[11.5px] leading-6 text-slate-600">
          • از روشن بودن اینترنت یا اتصال به شبکه داخلی اطمینان حاصل کنید.
          <br />
          • نشست کاربری شما حفظ شده است و پس از برقراری ارتباط نیازی به ورود مجدد نخواهید داشت.
        </div>

        {retryFailed && (
          <p className="mt-3 text-xs font-bold text-rose-600">
            هنوز ارتباط برقرار نشد؛ لطفاً اتصال خود را بررسی کرده و دوباره تلاش کنید.
          </p>
        )}

        <button
          type="button"
          onClick={handleRetryClick}
          disabled={retrying}
          className="mt-5 w-full rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-65 px-4 py-3 text-xs sm:text-sm font-bold text-white inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          <RefreshIcon className={`w-4 h-4 ${retrying ? 'animate-spin' : ''}`} />
          <span>{retrying ? 'در حال بررسی ارتباط...' : 'تلاش مجدد برای اتصال'}</span>
        </button>

        <p className="mt-4 text-[11px] font-medium text-slate-400">
          موسسه حمل و نقل تقوابار ایرانیان
        </p>
      </div>
    </div>
  );
};
