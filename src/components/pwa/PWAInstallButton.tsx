'use client';

import React, { useState } from 'react';
import { usePWAInstall } from './usePWAInstall';
import { CloseIcon, DownloadIcon } from '@/components/ui/Icons';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        title="نصب اپلیکیشن تقوابار"
        className={
          compact
            ? 'h-8 px-2.5 rounded-xl bg-[#EEF2FF] hover:bg-[#E0E7FF] text-[#1D4ED8] border border-[#2563EB]/25 text-[11px] font-bold inline-flex items-center gap-1 transition-colors cursor-pointer shrink-0'
            : 'w-full rounded-xl bg-[#EEF2FF] hover:bg-[#E0E7FF] border border-[#2563EB]/25 text-[#1D4ED8] px-3 py-2 text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer'
        }
      >
        <DownloadIcon className="w-3.5 h-3.5 shrink-0" />
        <span>{compact ? 'نصب' : 'نصب اپلیکیشن'}</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          title="راهنمای نصب در آیفون و آیپد"
          className={
            compact
              ? 'h-8 px-2.5 rounded-xl bg-[#EEF2FF] hover:bg-[#E0E7FF] text-[#1D4ED8] border border-[#2563EB]/25 text-[11px] font-bold inline-flex items-center gap-1 transition-colors cursor-pointer shrink-0'
              : 'w-full rounded-xl bg-[#EEF2FF] hover:bg-[#E0E7FF] border border-[#2563EB]/25 text-[#1D4ED8] px-3 py-2 text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer'
          }
        >
          <DownloadIcon className="w-3.5 h-3.5 shrink-0" />
          <span>{compact ? 'نصب' : 'نصب روی آیفون'}</span>
        </button>

        {showIOSGuide && (
          <div
            className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-[2px] p-4"
            onClick={() => setShowIOSGuide(false)}
          >
            <div
              className="w-full max-w-sm rounded-2xl bg-white border border-[#E5E7EB] p-5 shadow-2xl animate-modal-in space-y-3"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-[#111827]">نصب اپلیکیشن روی آیفون و آیپد</h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="w-7 h-7 rounded-lg hover:bg-slate-100 text-slate-400 flex items-center justify-center cursor-pointer"
                  aria-label="بستن"
                >
                  <CloseIcon className="w-4 h-4" />
                </button>
              </div>
              <p className="text-xs leading-6 text-slate-600">
                ۱. در نوار پایین مرورگر Safari دکمه <strong>اشتراک‌گذاری (Share)</strong> را لمس کنید.
                <br />
                ۲. صفحه را به پایین بکشید و گزینه <strong>Add to Home Screen</strong> را بزنید.
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full rounded-xl bg-[#111827] hover:bg-slate-800 py-2.5 text-xs font-bold text-white cursor-pointer"
              >
                متوجه شدم
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
