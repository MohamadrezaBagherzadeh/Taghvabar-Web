'use client';

import React, { useMemo, useState } from 'react';
import { BarnamehData, STATUS, ToastMode } from '@/types';
import { apiClient } from '@/lib/api/client';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import {
  ArchiveListIcon,
  EditIcon,
  EyeIcon,
  PlusIcon,
  RefreshIcon,
  SearchIcon,
  TrashIcon,
  TruckIcon,
} from '@/components/ui/Icons';

interface ListBarnamehPageProps {
  barnamehs: BarnamehData[];
  loading: boolean;
  onRefresh: (showToast?: boolean) => Promise<void>;
  onEdit: (barnameh: BarnamehData) => void;
  onPreview: (barnameh: BarnamehData) => void;
  onCreateNew: () => void;
  onDeleted: (id: number) => void;
  showToast: (msg: string, mode: ToastMode) => void;
}

export const ListBarnamehPage: React.FC<ListBarnamehPageProps> = ({
  barnamehs,
  loading,
  onRefresh,
  onEdit,
  onPreview,
  onCreateNew,
  onDeleted,
  showToast,
}) => {
  const [search, setSearch] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<BarnamehData | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim();
    if (!q) return barnamehs;
    return barnamehs.filter((b) => {
      return (
        b.base.waybill_number.includes(q) ||
        b.base.contract_number.includes(q) ||
        b.sender.name.includes(q) ||
        b.sender.address.includes(q) ||
        b.reciver.name.includes(q) ||
        b.reciver.address.includes(q) ||
        b.driver_vehicle.name.includes(q) ||
        b.driver_vehicle.plate_number.includes(q)
      );
    });
  }, [barnamehs, search]);

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const id = deleteTarget.id;
    setDeleteTarget(null);
    try {
      const res = await apiClient.deleteBarnameh(id);
      if (res.status === STATUS.DELETE_BARNAMEH_SUCCESS) {
        showToast('حذف بارنامه با موفقیت انجام شد', 'success');
        onDeleted(id);
      } else {
        showToast('خطا در حذف بارنامه', 'error');
      }
    } catch {
      showToast('خطا در برقراری ارتباط با سرور', 'error');
    }
  };

  return (
    <div className="h-full overflow-y-auto overscroll-y-none bg-[#F4F5F7] p-4 pb-36 md:p-1.5 md:pb-6">
      <div className="max-w-[1160px] mx-auto space-y-4">
        {/* Top Header Row */}
        <div className="md:bg-white md:border md:border-[#E5E7EB] md:rounded-2xl md:px-5 md:py-3.5 md:shadow-[0_2px_10px_rgba(17,24,39,0.03)] flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-lg sm:text-xl font-bold text-[#111827] tracking-tight">آرشیو بارنامه‌ها</h1>
            <p className="mt-0.5 text-xs text-slate-500">
              مدیریت، جستجو و چاپ مجدد بارنامه‌های ثبت‌شده ·{' '}
              <span className="font-num font-bold text-[#111827]">{filtered.length}</span> مورد از{' '}
              <span className="font-num">{barnamehs.length}</span>
            </p>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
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
              onClick={onCreateNew}
              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] px-4 py-2.5 sm:py-2 text-xs font-bold text-white shadow-2xs transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
            >
              <PlusIcon className="w-4 h-4" />
              <span>صدور بارنامه جدید</span>
            </button>
          </div>
        </div>

        {/* Clean White Search Strip */}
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

        {/* Content Area */}
        {loading && barnamehs.length === 0 ? (
          <div className="bg-white border border-[#E5E7EB] rounded-2xl p-4 space-y-2.5">
            {[0, 1, 2, 3].map((idx) => (
              <div key={idx} className="h-14 rounded-xl bg-slate-100 animate-pulse" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-white border border-[#E5E7EB] rounded-2xl py-14 px-4 text-center space-y-3">
            <div className="w-11 h-11 rounded-2xl bg-[#EEF2FF] text-[#2563EB] flex items-center justify-center mx-auto">
              <ArchiveListIcon className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-bold text-[#111827]">
                {search ? 'بارنامه‌ای مطابق جستجوی شما یافت نشد' : 'هنوز بارنامه‌ای ثبت نشده است'}
              </div>
              <p className="text-xs text-slate-500 mt-1">
                {search
                  ? 'عبارت جستجو را تغییر دهید.'
                  : 'برای شروع، اولین بارنامه خود را ثبت و صادر کنید.'}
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
                onClick={onCreateNew}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] px-4 py-2 text-xs font-bold text-white cursor-pointer"
              >
                <PlusIcon className="w-4 h-4" />
                <span>صدور بارنامه جدید</span>
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Desktop: Detailed Table View */}
            <div className="hidden md:block bg-white border border-[#E5E7EB] rounded-2xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-right border-collapse">
                  <thead>
                    <tr className="border-b border-[#E5E7EB] bg-[#F7F8FA] text-[11px] font-semibold text-slate-500">
                      <th className="py-2.5 px-4 whitespace-nowrap">شماره بارنامه</th>
                      <th className="py-2.5 px-4 whitespace-nowrap">تاریخ و ساعت</th>
                      <th className="py-2.5 px-4 whitespace-nowrap">فرستنده</th>
                      <th className="py-2.5 px-4 whitespace-nowrap">گیرنده</th>
                      <th className="py-2.5 px-4 whitespace-nowrap">راننده و خودرو</th>
                      <th className="py-2.5 px-4 whitespace-nowrap">کرایه کل (ریال)</th>
                      <th className="py-2.5 px-4 whitespace-nowrap text-left">عملیات</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {filtered.map((item) => {
                      const driverMeta = [
                        item.driver_vehicle.vehicle_type,
                        item.driver_vehicle.plate_number,
                      ]
                        .filter(Boolean)
                        .join(' · ');
                      const cargoMeta = [
                        item.cargo.cargo_type,
                        item.cargo.weight ? `${item.cargo.weight} کیلوگرم` : '',
                      ]
                        .filter(Boolean)
                        .join(' · ');

                      return (
                        <tr key={item.id} className="hover:bg-[#F7F8FA] transition-colors">
                          <td className="py-3 px-4 whitespace-nowrap align-top">
                            <div className="font-num font-bold text-[#2563EB]">
                              {item.base.waybill_number}
                            </div>
                            {cargoMeta && (
                              <div className="text-[11px] text-slate-400 truncate max-w-[150px] mt-0.5">
                                {cargoMeta}
                              </div>
                            )}
                          </td>

                          <td className="py-3 px-4 whitespace-nowrap align-top font-num">
                            <div className="text-slate-700 font-medium">{item.base.date}</div>
                            <div className="text-[11px] text-slate-400 mt-0.5">{item.base.time}</div>
                          </td>

                          <td className="py-3 px-4 max-w-[210px] align-top">
                            <div className="font-bold text-[#111827] truncate">
                              {item.sender.name || '---'}
                            </div>
                            {(item.sender.address || item.sender.phone) && (
                              <div className="text-[11px] text-slate-400 truncate mt-0.5">
                                {item.sender.address || item.sender.phone}
                              </div>
                            )}
                          </td>

                          <td className="py-3 px-4 max-w-[210px] align-top">
                            <div className="font-bold text-[#111827] truncate">
                              {item.reciver.name || '---'}
                            </div>
                            {(item.reciver.address || item.reciver.phone) && (
                              <div className="text-[11px] text-slate-400 truncate mt-0.5">
                                {item.reciver.address || item.reciver.phone}
                              </div>
                            )}
                          </td>

                          <td className="py-3 px-4 max-w-[210px] align-top">
                            <div className="font-bold text-[#111827] truncate">
                              {item.driver_vehicle.name || '---'}
                            </div>
                            {(driverMeta || item.driver_vehicle.phone) && (
                              <div className="text-[11px] text-slate-400 truncate mt-0.5">
                                {driverMeta || item.driver_vehicle.phone}
                              </div>
                            )}
                          </td>

                          <td className="py-3 px-4 whitespace-nowrap align-top font-num">
                            <div className="font-bold text-[#111827]">
                              {item.payment.total_payment || '0'}
                            </div>
                            {item.payment.advance_payment &&
                              item.payment.advance_payment !== '0' && (
                                <div className="text-[11px] text-slate-400 mt-0.5">
                                  پیش‌کرایه: {item.payment.advance_payment}
                                </div>
                              )}
                          </td>

                          <td className="py-3 px-4 whitespace-nowrap text-left align-top">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => onPreview(item)}
                                title="پیش‌نمایش"
                                aria-label="پیش‌نمایش"
                                className="w-7.5 h-7.5 rounded-lg text-slate-500 hover:bg-[#EEF2FF] hover:text-[#2563EB] inline-flex items-center justify-center transition-colors cursor-pointer"
                              >
                                <EyeIcon className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onEdit(item)}
                                title="ویرایش"
                                aria-label="ویرایش"
                                className="w-7.5 h-7.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-[#111827] inline-flex items-center justify-center transition-colors cursor-pointer"
                              >
                                <EditIcon className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteTarget(item)}
                                title="حذف"
                                aria-label="حذف"
                                className="w-7.5 h-7.5 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 inline-flex items-center justify-center transition-colors cursor-pointer"
                              >
                                <TrashIcon className="w-4 h-4" />
                              </button>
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
              {filtered.map((item) => (
                <article
                  key={item.id}
                  className="bg-white border border-[#E5E7EB] rounded-2xl p-4 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-9 h-9 rounded-xl bg-[#FFF7ED] border border-[#FED7AA]/70 flex items-center justify-center shrink-0">
                          <TruckIcon className="w-6" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-sm font-bold text-[#111827] truncate">
                            بارنامه{' '}
                            <span className="font-num text-[#2563EB]">
                              {item.base.waybill_number}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-500 truncate">
                            {item.driver_vehicle.name || 'راننده ثبت نشده'}
                            {item.driver_vehicle.plate_number
                              ? ` · ${item.driver_vehicle.plate_number}`
                              : ''}
                          </div>
                        </div>
                      </div>

                      <span className="font-num text-[11px] font-medium text-slate-400 whitespace-nowrap shrink-0">
                        {item.base.date} · {item.base.time}
                      </span>
                    </div>

                    <div className="text-xs font-bold text-[#111827] leading-relaxed">
                      <span>{item.sender.name || 'فرستنده نامشخص'}</span>
                      <span className="mx-2 text-[#2563EB]">←</span>
                      <span>{item.reciver.name || 'گیرنده نامشخص'}</span>
                    </div>

                    <div className="rounded-xl bg-[#F7F8FA] p-3 space-y-1.5 text-[11px] text-slate-600">
                      <div className="truncate">
                        <span className="font-semibold text-slate-500">مبدا: </span>
                        <span>{item.sender.address || '---'}</span>
                      </div>
                      <div className="truncate">
                        <span className="font-semibold text-slate-500">مقصد: </span>
                        <span>{item.reciver.address || '---'}</span>
                      </div>
                      {item.cargo.cargo_type && (
                        <div className="truncate pt-1 border-t border-slate-200/70">
                          <span className="font-semibold text-slate-500">محموله: </span>
                          <span>{item.cargo.cargo_type}</span>
                          {item.cargo.weight && (
                            <span className="font-num text-slate-500">
                              {' '}
                              · {item.cargo.weight} کیلوگرم
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2">
                    <div className="text-xs">
                      <span className="text-slate-400">کرایه کل: </span>
                      <span className="font-num font-bold text-[#111827]">
                        {item.payment.total_payment || '0'}
                      </span>{' '}
                      <span className="text-[10px] text-slate-400">ریال</span>
                    </div>

                    <div className="inline-flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => onPreview(item)}
                        title="پیش‌نمایش و چاپ"
                        aria-label="پیش‌نمایش و چاپ"
                        className="w-8 h-8 rounded-lg text-slate-500 hover:bg-[#EEF2FF] hover:text-[#2563EB] inline-flex items-center justify-center transition-colors cursor-pointer"
                      >
                        <EyeIcon className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onEdit(item)}
                        title="ویرایش"
                        aria-label="ویرایش"
                        className="w-8 h-8 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-[#111827] inline-flex items-center justify-center transition-colors cursor-pointer"
                      >
                        <EditIcon className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(item)}
                        title="حذف"
                        aria-label="حذف"
                        className="w-8 h-8 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 inline-flex items-center justify-center transition-colors cursor-pointer"
                      >
                        <TrashIcon className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </>
        )}
      </div>

      <ConfirmModal
        isOpen={deleteTarget !== null}
        title="حذف بارنامه"
        message={
          deleteTarget
            ? `آیا می‌خواهید بارنامه شماره "${deleteTarget.base.waybill_number}" را حذف کنید؟`
            : ''
        }
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
