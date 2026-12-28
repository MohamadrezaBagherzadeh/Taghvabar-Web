'use client';

import React, { useMemo, useState } from 'react';
import { ToastMode, UserAccount, UserRole } from '@/types';
import { apiClient } from '@/lib/api/client';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { UserModal } from './UserModal';
import {
  EditIcon,
  PlusIcon,
  RefreshIcon,
  SearchIcon,
  TrashIcon,
  UsersIcon,
} from '@/components/ui/Icons';

interface UsersPageProps {
  users: UserAccount[];
  currentUserId: number;
  loading: boolean;
  onRefresh: (showToast?: boolean) => Promise<void>;
  onUserSaved: (user: UserAccount, isEdit: boolean) => void;
  onUserDeleted: (id: number) => void;
  showToast: (msg: string, mode: ToastMode) => void;
}

function roleLabel(role: UserRole): string {
  if (role === 'admin') return 'مدیر سامانه';
  if (role === 'viewer') return 'بازدیدکننده';
  return 'اپراتور';
}

export const UsersPage: React.FC<UsersPageProps> = ({
  users,
  currentUserId,
  loading,
  onRefresh,
  onUserSaved,
  onUserDeleted,
  showToast,
}) => {
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<UserAccount | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<UserAccount | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return users;
    return users.filter((u) => {
      return (
        u.fullName.toLowerCase().includes(q) ||
        u.username.toLowerCase().includes(q) ||
        roleLabel(u.role).includes(q)
      );
    });
  }, [users, search]);

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const id = deleteTarget.id;
    setDeleteTarget(null);
    try {
      await apiClient.deleteUser(id);
      showToast('کاربر با موفقیت حذف شد', 'success');
      onUserDeleted(id);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'خطا در حذف کاربر', 'error');
    }
  };

  const openAddModal = () => {
    setEditingUser(null);
    setModalOpen(true);
  };

  return (
    <div className="h-full overflow-y-auto overscroll-y-none bg-[#F4F5F7] p-4 pb-36 md:p-1.5 md:pb-6">
      <div className="max-w-[1160px] mx-auto space-y-4">
        {/* Top Header */}
        <div className="md:bg-white md:border md:border-[#E5E7EB] md:rounded-2xl md:px-5 md:py-3.5 md:shadow-[0_2px_10px_rgba(17,24,39,0.03)] flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-lg sm:text-xl font-bold text-[#111827] tracking-tight">کاربران و اپراتورها</h1>
            <p className="mt-0.5 text-xs text-slate-500">
              مدیریت حساب‌های ورود و تعریف اپراتور جدید توسط مدیر ·{' '}
              <span className="font-num font-bold text-[#111827]">{filtered.length}</span> کاربر از{' '}
              <span className="font-num">{users.length}</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            <button
              type="button"
              onClick={() => onRefresh(true)}
              disabled={loading}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#E5E7EB] bg-[#F8FAFC] hover:bg-slate-100 disabled:opacity-60 px-3.5 py-2.5 sm:py-2 text-xs font-bold text-slate-700 transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
            >
              <RefreshIcon className={`w-3.5 h-3.5 text-slate-500 ${loading ? 'animate-spin' : ''}`} />
              <span>بروزرسانی</span>
            </button>
            <button
              type="button"
              onClick={openAddModal}
              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] px-4 py-2.5 sm:py-2 text-xs font-bold text-white transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
            >
              <PlusIcon className="w-4 h-4" />
              <span>افزودن کاربر</span>
            </button>
          </div>
        </div>

        {/* Search Strip */}
        <div className="bg-white border border-[#E5E7EB] rounded-2xl px-3.5 py-2 flex items-center gap-2.5">
          <SearchIcon className="w-4 h-4 text-slate-400 shrink-0" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="جستجو"
            className="flex-1 bg-transparent py-1.5 text-xs md:text-sm font-medium text-[#111827] placeholder:text-slate-400 focus:outline-none"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="text-[11px] font-bold text-slate-400 hover:text-[#111827] px-2 cursor-pointer"
            >
              پاک کردن
            </button>
          )}
        </div>

        {/* Content */}
        {loading && users.length === 0 ? (
          <div className="bg-white border border-[#E5E7EB] rounded-2xl p-4 space-y-2.5">
            {[0, 1, 2].map((row) => (
              <div key={row} className="h-11 rounded-xl bg-slate-100 animate-pulse" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-white border border-[#E5E7EB] rounded-2xl py-14 px-4 text-center space-y-3">
            <div className="w-11 h-11 rounded-2xl bg-[#EEF2FF] text-[#2563EB] flex items-center justify-center mx-auto">
              <UsersIcon className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-bold text-[#111827]">
                {search ? 'کاربری مطابق جستجو یافت نشد' : 'هنوز کاربری اضافه نشده است'}
              </div>
              <p className="text-xs text-slate-500 mt-1">
                {search
                  ? 'عبارت جستجو را تغییر دهید.'
                  : 'برای ورود اپراتورها با نام کاربری اختصاصی، کاربر جدید ایجاد کنید.'}
              </p>
            </div>
            {search ? (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="inline-flex items-center rounded-xl border border-[#E5E7EB] bg-white hover:bg-slate-50 px-4 py-2 text-xs font-bold text-slate-700 cursor-pointer"
              >
                پاک کردن جستجو
              </button>
            ) : (
              <button
                type="button"
                onClick={openAddModal}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] px-4 py-2 text-xs font-bold text-white cursor-pointer"
              >
                <PlusIcon className="w-4 h-4" />
                <span>افزودن کاربر</span>
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Desktop: Table View */}
            <div className="hidden md:block bg-white border border-[#E5E7EB] rounded-2xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-right border-collapse">
                  <thead>
                    <tr className="border-b border-[#E5E7EB] bg-[#F7F8FA] text-[11px] font-semibold text-slate-500">
                      <th className="py-2.5 px-4 whitespace-nowrap">نام و نام خانوادگی</th>
                      <th className="py-2.5 px-4 whitespace-nowrap">نام کاربری</th>
                      <th className="py-2.5 px-4 whitespace-nowrap">نقش</th>
                      <th className="py-2.5 px-4 whitespace-nowrap">وضعیت</th>
                      <th className="py-2.5 px-4 whitespace-nowrap text-left">عملیات</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {filtered.map((user) => {
                      const isSelf = user.id === currentUserId;
                      return (
                        <tr key={user.id} className="hover:bg-[#F7F8FA] transition-colors">
                          <td className="py-2.5 px-4">
                            <div className="font-bold text-[#111827] flex items-center gap-2">
                              <span>{user.fullName}</span>
                              {isSelf && (
                                <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[#EEF2FF] text-[#2563EB]">
                                  حساب شما
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-2.5 px-4 font-medium text-slate-700 whitespace-nowrap" dir="ltr">
                            <span className="inline-block text-right">@{user.username}</span>
                          </td>
                          <td className="py-2.5 px-4 whitespace-nowrap">
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-bold ${
                                user.role === 'admin'
                                  ? 'bg-slate-900 text-white'
                                  : 'bg-slate-100 text-slate-700'
                              }`}
                            >
                              {roleLabel(user.role)}
                            </span>
                          </td>
                          <td className="py-2.5 px-4 whitespace-nowrap">
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-bold ${
                                user.isActive
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : 'bg-rose-50 text-rose-700'
                              }`}
                            >
                              {user.isActive ? 'فعال' : 'غیرفعال'}
                            </span>
                          </td>
                          <td className="py-2.5 px-4 whitespace-nowrap text-left">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingUser(user);
                                  setModalOpen(true);
                                }}
                                title="ویرایش"
                                aria-label="ویرایش"
                                className="w-7.5 h-7.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-[#111827] inline-flex items-center justify-center transition-colors cursor-pointer"
                              >
                                <EditIcon className="w-4 h-4" />
                              </button>
                              {!isSelf && (
                                <button
                                  type="button"
                                  onClick={() => setDeleteTarget(user)}
                                  title="حذف"
                                  aria-label="حذف"
                                  className="w-7.5 h-7.5 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 inline-flex items-center justify-center transition-colors cursor-pointer"
                                >
                                  <TrashIcon className="w-4 h-4" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Mobile: Card View */}
            <div className="md:hidden grid grid-cols-1 gap-3">
              {filtered.map((user) => {
                const isSelf = user.id === currentUserId;
                return (
                  <article
                    key={user.id}
                    className="bg-white border border-[#E5E7EB] rounded-2xl p-4 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-9 h-9 rounded-xl bg-[#EEF2FF] text-[#2563EB] flex items-center justify-center shrink-0">
                          <UsersIcon className="w-4.5 h-4.5" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-sm font-bold text-[#111827] truncate flex items-center gap-1.5">
                            <span className="truncate">{user.fullName}</span>
                            {isSelf && (
                              <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[#EEF2FF] text-[#2563EB] shrink-0">
                                شما
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-500" dir="ltr">
                            @{user.username}
                          </div>
                        </div>
                      </div>

                      <div className="inline-flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingUser(user);
                            setModalOpen(true);
                          }}
                          aria-label="ویرایش"
                          className="w-8 h-8 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-[#111827] inline-flex items-center justify-center cursor-pointer"
                        >
                          <EditIcon className="w-4 h-4" />
                        </button>
                        {!isSelf && (
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(user)}
                            aria-label="حذف"
                            className="w-8 h-8 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 inline-flex items-center justify-center cursor-pointer"
                          >
                            <TrashIcon className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="rounded-xl bg-[#F7F8FA] p-2.5 flex items-center justify-between text-[11px]">
                      <span
                        className={`px-2 py-0.5 rounded-md font-bold ${
                          user.role === 'admin'
                            ? 'bg-slate-900 text-white'
                            : 'bg-white border border-[#E5E7EB] text-slate-700'
                        }`}
                      >
                        {roleLabel(user.role)}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-md font-bold ${
                          user.isActive
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-rose-50 text-rose-700'
                        }`}
                      >
                        {user.isActive ? 'حساب فعال' : 'غیرفعال'}
                      </span>
                    </div>
                  </article>
                );
              })}
            </div>
          </>
        )}
      </div>

      <UserModal
        isOpen={modalOpen}
        editUser={editingUser}
        currentUserId={currentUserId}
        onClose={() => setModalOpen(false)}
        onSaved={onUserSaved}
        showToast={showToast}
      />

      <ConfirmModal
        isOpen={deleteTarget !== null}
        title="حذف کاربر"
        message={
          deleteTarget
            ? `آیا می‌خواهید حساب کاربری "${deleteTarget.fullName}" (@${deleteTarget.username}) را حذف کنید؟`
            : ''
        }
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
