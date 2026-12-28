'use client';

import React, { useState } from 'react';
import { APP_VERSION, AuthUser } from '@/types';
import { apiClient, BootstrapPayload } from '@/lib/api/client';
import { EyeIcon, EyeOffIcon, LockIcon, TruckIcon } from '@/components/ui/Icons';

interface AuthDialogProps {
  needsSetup: boolean;
  externalError?: string;
  onAuthenticated: (user: AuthUser, bootstrap?: BootstrapPayload) => void;
}

const inputClass =
  'w-full h-10.5 rounded-xl border border-[#E5E7EB] bg-[#F7F8FA] px-3.5 text-sm font-medium text-[#111827] placeholder:text-slate-400 transition-colors focus:bg-white focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15 focus:outline-none';
const labelClass = 'block text-[11px] font-semibold text-slate-500 mb-1.5';

export const AuthDialog: React.FC<AuthDialogProps> = ({
  needsSetup,
  externalError,
  onAuthenticated,
}) => {
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const visibleError = error || externalError || '';

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (submitting) return;
    setError('');

    const cleanUser = username.trim();
    if (!cleanUser || !password) {
      setError('لطفاً نام کاربری و رمز عبور را وارد کنید');
      return;
    }

    if (needsSetup) {
      if (fullName.trim().length < 2) {
        setError('لطفاً نام و نام خانوادگی مدیر را وارد کنید');
        return;
      }
      if (!/^[a-zA-Z0-9._-]{3,32}$/.test(cleanUser)) {
        setError('نام کاربری باید با حروف انگلیسی یا عدد و بین ۳ تا ۳۲ کاراکتر باشد');
        return;
      }
      if (password.length < 8) {
        setError('رمز عبور باید حداقل ۸ کاراکتر باشد');
        return;
      }
      if (password !== confirmPassword) {
        setError('رمز عبور و تکرار آن مطابقت ندارند');
        return;
      }
    }

    setSubmitting(true);
    try {
      const result = needsSetup
        ? await apiClient.setupAdmin({
            username: cleanUser,
            fullName: fullName.trim(),
            password,
          })
        : await apiClient.login({
            username: cleanUser,
            password,
          });
      onAuthenticated(result.user, result.bootstrap);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'خطا در احراز هویت');
    } finally {
      setSubmitting(false);
    }
  };

  const handleFormKeyDown = (e: React.KeyboardEvent<HTMLFormElement>) => {
    if (
      (e.key === 'Enter' || e.key === 'NumpadEnter') &&
      !e.nativeEvent.isComposing &&
      (e.target as HTMLElement | null)?.tagName === 'INPUT'
    ) {
      e.preventDefault();
      void handleSubmit();
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-dialog-title"
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 backdrop-blur-sm p-4"
    >
      <div className="animate-modal-in w-full max-w-md rounded-2xl bg-white border border-[#E5E7EB] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-6 pt-6 pb-4 border-b border-slate-100 flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[#111827] text-white flex items-center justify-center shrink-0">
            <TruckIcon className="w-7" />
          </div>
          <div className="min-w-0">
            <h2 id="auth-dialog-title" className="text-base font-bold text-[#111827]">
              {needsSetup ? 'راه‌اندازی حساب مدیر سامانه' : 'ورود به سامانه تقوابار'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {needsSetup
                ? 'برای اولین استفاده، مشخصات مدیر کل را ثبت کنید'
                : 'برای دسترسی به پنل و عملیات بارنامه وارد شوید'}
            </p>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} onKeyDown={handleFormKeyDown} className="p-6 space-y-4">
          {visibleError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700 leading-relaxed">
              {visibleError}
            </div>
          )}

          {needsSetup && (
            <div>
              <label className={labelClass}>نام و نام خانوادگی مدیر</label>
              <input
                type="text"
                autoFocus
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="نام و نام خانوادگی"
                className={inputClass}
              />
            </div>
          )}

          <div>
            <label className={labelClass}>نام کاربری</label>
            <input
              type="text"
              dir="ltr"
              autoFocus={!needsSetup}
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="username"
              className={`${inputClass} text-left`}
            />
          </div>

          <div>
            <label className={labelClass}>رمز عبور</label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                dir="ltr"
                autoComplete={needsSetup ? 'new-password' : 'current-password'}
                enterKeyHint={needsSetup ? 'next' : 'go'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className={`${inputClass} text-left pl-10`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'مخفی کردن رمز' : 'نمایش رمز'}
                className="absolute left-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 flex items-center justify-center transition-colors cursor-pointer"
              >
                {showPassword ? <EyeOffIcon className="w-4 h-4" /> : <EyeIcon className="w-4 h-4" />}
              </button>
            </div>
            {needsSetup && (
              <p className="text-[11px] text-slate-400 mt-1">
                حداقل ۸ کاراکتر (ترکیب حروف و اعداد توصیه می‌شود)
              </p>
            )}
          </div>

          {needsSetup && (
            <div>
              <label className={labelClass}>تکرار رمز عبور</label>
              <input
                type={showPassword ? 'text' : 'password'}
                dir="ltr"
                autoComplete="new-password"
                enterKeyHint="go"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
                className={`${inputClass} text-left`}
              />
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-11 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-60 text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
          >
            <LockIcon className="w-4 h-4" />
            <span>
              {submitting
                ? 'در حال بررسی...'
                : needsSetup
                  ? 'ثبت حساب مدیر و ورود'
                  : 'ورود به سامانه'}
            </span>
          </button>
        </form>

        <div className="px-6 py-3 bg-[#F7F8FA] border-t border-[#EAECEF] flex items-center justify-between text-[11px] font-medium text-slate-400">
          <span>تقوابار ایرانیان</span>
          <span className="font-num font-semibold text-slate-500">
            نسخه <span dir="ltr">{APP_VERSION}</span>
          </span>
        </div>
      </div>
    </div>
  );
};
