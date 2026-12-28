'use client';

import React, { useEffect, useState } from 'react';
import { ToastMode, UserAccount, UserRole } from '@/types';
import { apiClient } from '@/lib/api/client';
import { CheckIcon, CloseIcon, EyeIcon, EyeOffIcon, UsersIcon } from '@/components/ui/Icons';

interface UserModalProps {
  isOpen: boolean;
  editUser: UserAccount | null;
  currentUserId: number;
  onClose: () => void;
  onSaved: (user: UserAccount, isEdit: boolean) => void;
  showToast: (msg: string, mode: ToastMode) => void;
}

const modalInputClass =
  'w-full h-9.5 rounded-xl border border-[#E5E7EB] bg-[#F7F8FA] px-3 text-sm font-medium text-[#111827] placeholder:text-slate-400 transition-colors focus:bg-white focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15 focus:outline-none disabled:opacity-60 disabled:cursor-not-allowed';
const modalLabelClass = 'block text-[11px] font-semibold text-slate-500 mb-1.5';

export const UserModal: React.FC<UserModalProps> = ({
  isOpen,
  editUser,
  currentUserId,
  onClose,
  onSaved,
  showToast,
}) => {
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [role, setRole] = useState<UserRole>('operator');
  const [isActive, setIsActive] = useState(true);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setShowPassword(false);
    setPassword('');
    setConfirmPassword('');
    if (editUser) {
      setFullName(editUser.fullName);
      setUsername(editUser.username);
      setRole(editUser.role);
      setIsActive(editUser.isActive);
    } else {
      setFullName('');
      setUsername('');
      setRole('operator');
      setIsActive(true);
    }
  }, [isOpen, editUser]);

  if (!isOpen) return null;

  const isEditingSelf = Boolean(editUser && editUser.id === currentUserId);

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (saving) return;

    const cleanName = fullName.trim();
    const cleanUser = username.trim().toLowerCase();

    if (cleanName.length < 2) {
      showToast('لطفاً نام و نام خانوادگی کاربر را وارد کنید', 'error');
      return;
    }

    if (!/^[a-zA-Z0-9._-]{3,32}$/.test(cleanUser)) {
      showToast('نام کاربری باید با حروف انگلیسی یا عدد و بین ۳ تا ۳۲ کاراکتر باشد', 'error');
      return;
    }

    if (!editUser) {
      if (password.length < 8) {
        showToast('رمز عبور باید حداقل ۸ کاراکتر باشد', 'error');
        return;
      }
      if (password !== confirmPassword) {
        showToast('رمز عبور و تکرار آن مطابقت ندارند', 'error');
        return;
      }
    } else if (password.length > 0) {
      if (password.length < 8) {
        showToast('رمز عبور جدید باید حداقل ۸ کاراکتر باشد', 'error');
        return;
      }
      if (password !== confirmPassword) {
        showToast('رمز عبور جدید و تکرار آن مطابقت ندارند', 'error');
        return;
      }
    }

    setSaving(true);
    try {
      if (editUser) {
        const updated = await apiClient.updateUser(editUser.id, {
          ...(cleanUser !== editUser.username ? { username: cleanUser } : {}),
          fullName: cleanName,
          role,
          isActive,
          ...(password.length > 0 ? { password } : {}),
        });
        showToast('مشخصات کاربر با موفقیت بروزرسانی شد', 'success');
        onSaved(updated, true);
        onClose();
      } else {
        const created = await apiClient.createUser({
          username: cleanUser,
          fullName: cleanName,
          password,
          role,
        });
        showToast('کاربر جدید با موفقیت ایجاد شد', 'success');
        onSaved(created, false);
        onClose();
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'خطا در ذخیره اطلاعات کاربر', 'error');
    } finally {
      setSaving(false);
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
    <div className="no-print fixed inset-0 z-40 flex items-center justify-center bg-slate-900/35 backdrop-blur-[2px] p-4">
      <form
        onSubmit={handleSubmit}
        onKeyDown={handleFormKeyDown}
        className="animate-modal-in w-full max-w-lg rounded-2xl bg-white shadow-xl border border-[#E5E7EB] overflow-hidden"
      >
        <div className="bg-white border-b border-slate-100 px-5 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-xl bg-[#EEF2FF] text-[#2563EB] flex items-center justify-center">
              <UsersIcon className="w-4 h-4" />
            </span>
            <h2 className="text-sm font-bold text-[#111827]">
              {editUser ? 'ویرایش کاربر سامانه' : 'افزودن کاربر جدید'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
            aria-label="بستن"
          >
            <CloseIcon className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-3.5 max-h-[75vh] overflow-y-auto">
          <div>
            <label className={modalLabelClass}>نام و نام خانوادگی</label>
            <input
              type="text"
              autoFocus
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="نام اپراتور یا مدیر"
              className={modalInputClass}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className={modalLabelClass}>نام کاربری</label>
              <input
                type="text"
                dir="ltr"
                autoComplete="off"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="operator1"
                className={`${modalInputClass} text-left`}
              />
            </div>

            <div>
              <label className={modalLabelClass}>نقش کاربری</label>
              <select
                value={role}
                disabled={isEditingSelf}
                onChange={(e) => setRole(e.target.value as UserRole)}
                className={modalInputClass}
              >
                <option value="operator">اپراتور</option>
                <option value="admin">مدیر سامانه</option>
              </select>
            </div>
          </div>

          {editUser && (
            <div className="flex items-center justify-between rounded-xl border border-[#E5E7EB] bg-[#F7F8FA] px-3.5 py-2.5">
              <div>
                <div className="text-xs font-bold text-[#111827]">وضعیت حساب کاربری</div>
                <div className="text-[11px] text-slate-500">
                  در صورت غیرفعال‌سازی، امکان ورود کاربر بسته می‌شود
                </div>
              </div>
              <button
                type="button"
                disabled={isEditingSelf}
                onClick={() => setIsActive((prev) => !prev)}
                className={`h-8 px-3 rounded-lg text-xs font-bold transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                  isActive
                    ? 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200'
                    : 'bg-rose-100 text-rose-700 hover:bg-rose-200'
                }`}
              >
                {isActive ? 'فعال' : 'غیرفعال'}
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className={modalLabelClass}>
                {editUser ? 'رمز عبور جدید (اختیاری)' : 'رمز عبور'}
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  dir="ltr"
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={editUser ? 'بدون تغییر' : 'حداقل ۸ کاراکتر'}
                  className={`${modalInputClass} text-left pl-9`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'مخفی کردن رمز' : 'نمایش رمز'}
                  className="absolute left-1.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 flex items-center justify-center transition-colors cursor-pointer"
                >
                  {showPassword ? <EyeOffIcon className="w-4 h-4" /> : <EyeIcon className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className={modalLabelClass}>
                {editUser ? 'تکرار رمز عبور جدید' : 'تکرار رمز عبور'}
              </label>
              <input
                type={showPassword ? 'text' : 'password'}
                dir="ltr"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
                className={`${modalInputClass} text-left`}
              />
            </div>
          </div>
        </div>

        <div className="bg-[#F7F8FA] border-t border-slate-100 px-5 py-3 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-[#E5E7EB] bg-white hover:bg-slate-50 px-4 py-2 text-xs font-bold text-slate-700 transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
          >
            انصراف
          </button>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-60 px-5 py-2 text-xs font-bold text-white transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
          >
            <CheckIcon className="w-4 h-4" />
            <span>{saving ? 'در حال ذخیره...' : editUser ? 'ذخیره تغییرات' : 'ایجاد کاربر'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};
