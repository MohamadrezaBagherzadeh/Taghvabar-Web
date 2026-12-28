'use client';

import React from 'react';
import { ToastItem } from '@/types';
import { CheckIcon, CloseIcon } from './Icons';

interface ToastContainerProps {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}

export const ToastContainer: React.FC<ToastContainerProps> = ({ toasts, onDismiss }) => {
  if (toasts.length === 0) return null;

  return (
    <div className="no-print fixed top-3.5 inset-x-3 sm:inset-x-auto sm:left-1/2 sm:-translate-x-1/2 z-[80] flex flex-col items-center gap-2 pointer-events-none">
      {toasts.map((toast) => {
        const style =
          toast.mode === 'success'
            ? 'bg-white text-slate-900 border-emerald-200'
            : toast.mode === 'warning'
              ? 'bg-white text-slate-900 border-amber-200'
              : 'bg-white text-slate-900 border-rose-200';

        const iconStyle =
          toast.mode === 'success'
            ? 'bg-emerald-50 text-emerald-600'
            : toast.mode === 'warning'
              ? 'bg-amber-50 text-amber-600'
              : 'bg-rose-50 text-rose-600';

        return (
          <div
            key={toast.id}
            role="status"
            onClick={() => onDismiss(toast.id)}
            className={`pointer-events-auto animate-modal-in cursor-pointer w-full max-w-md flex items-center gap-3 rounded-xl border px-3.5 py-2.5 text-sm font-bold shadow-lg transition-all duration-150 ${style}`}
          >
            <span className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${iconStyle}`}>
              {toast.mode === 'success' ? (
                <CheckIcon className="w-4 h-4" />
              ) : toast.mode === 'warning' ? (
                <span className="text-xs font-bold">!</span>
              ) : (
                <CloseIcon className="w-4 h-4" />
              )}
            </span>
            <span className="text-xs leading-relaxed text-[#0F172A]">{toast.message}</span>
          </div>
        );
      })}
    </div>
  );
};
