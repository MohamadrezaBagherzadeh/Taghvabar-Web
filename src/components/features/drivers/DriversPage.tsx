'use client';

import React, { useMemo, useState } from 'react';
import { DriverVehicleData, STATUS, ToastMode } from '@/types';
import { apiClient } from '@/lib/api/client';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { DriverModal } from './DriverModal';
import {
  DriversIcon,
  EditIcon,
  PlusIcon,
  RefreshIcon,
  SearchIcon,
  TrashIcon,
} from '@/components/ui/Icons';

interface DriversPageProps {
  drivers: DriverVehicleData[];
  loading: boolean;
  onRefresh: (showToast?: boolean) => Promise<void>;
  onDriverSaved: (driver: DriverVehicleData, isEdit: boolean) => void;
  onDriverDeleted: (id: number) => void;
  showToast: (msg: string, mode: ToastMode) => void;
}

export const DriversPage: React.FC<DriversPageProps> = ({
  drivers,
  loading,
  onRefresh,
  onDriverSaved,
  onDriverDeleted,
  showToast,
}) => {
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingDriver, setEditingDriver] = useState<DriverVehicleData | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<DriverVehicleData | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim();
    if (!q) return drivers;
    return drivers.filter((d) => {
      return (
        d.name.includes(q) ||
        d.phone.includes(q) ||
        d.codemeli.includes(q) ||
        d.vehicle_type.includes(q) ||
        d.plate_number.includes(q)
      );
    });
  }, [drivers, search]);

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const id = deleteTarget.id;
    setDeleteTarget(null);
    try {
      const res = await apiClient.deleteDriver(id);
      if (res.status === STATUS.DELETE_DRIVER_SUCCESS) {
        showToast('حذف راننده با موفقیت انجام شد', 'success');
        onDriverDeleted(id);
      } else {
        showToast('خطا در حذف راننده', 'error');
      }
    } catch {
      showToast('خطا در برقراری ارتباط با سرور', 'error');
    }
  };

  const openAddModal = () => {
    setEditingDriver(null);
    setModalOpen(true);
  };

  return (
    <div className="h-full overflow-y-auto overscroll-y-none bg-[#F4F5F7] p-4 pb-36 md:p-1.5 md:pb-6">
      <div className="max-w-[1160px] mx-auto space-y-4">
        {/* Top Header */}
        <div className="md:bg-white md:border md:border-[#E5E7EB] md:rounded-2xl md:px-5 md:py-3.5 md:shadow-[0_2px_10px_rgba(17,24,39,0.03)] flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-lg sm:text-xl font-bold text-[#111827] tracking-tight">رانندگان</h1>
            <p className="mt-0.5 text-xs text-slate-500">
              بانک اطلاعات رانندگان و ناوگان حمل‌ونقل ·{' '}
              <span className="font-num font-bold text-[#111827]">{filtered.length}</span> مورد از{' '}
              <span className="font-num">{drivers.length}</span>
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
              onClick={openAddModal}
              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] px-4 py-2.5 sm:py-2 text-xs font-bold text-white transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
            >
              <PlusIcon className="w-4 h-4" />
              <span>افزودن راننده</span>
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
        {loading && drivers.length === 0 ? (
          <div className="bg-white border border-[#E5E7EB] rounded-2xl p-4 space-y-2.5">
            {[0, 1, 2, 3].map((row) => (
              <div key={row} className="h-11 rounded-xl bg-slate-100 animate-pulse" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-white border border-[#E5E7EB] rounded-2xl py-14 px-4 text-center space-y-3">
            <div className="w-11 h-11 rounded-2xl bg-[#EEF2FF] text-[#2563EB] flex items-center justify-center mx-auto">
              <DriversIcon className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-bold text-[#111827]">
                {search ? 'راننده‌ای مطابق جستجو یافت نشد' : 'هنوز راننده‌ای ثبت نشده است'}
              </div>
              <p className="text-xs text-slate-500 mt-1">
                {search
                  ? 'عبارت جستجو را تغییر دهید.'
                  : 'با ثبت مشخصات رانندگان، صدور بارنامه بسیار سریع‌تر خواهد شد.'}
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
                <span>افزودن راننده</span>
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
                      <th className="py-2.5 px-4 whitespace-nowrap">نام راننده</th>
                      <th className="py-2.5 px-4 whitespace-nowrap">تلفن همراه</th>
                      <th className="py-2.5 px-4 whitespace-nowrap">خودرو و کاربری</th>
                      <th className="py-2.5 px-4 whitespace-nowrap">پلاک انتظامی</th>
                      <th className="py-2.5 px-4 whitespace-nowrap">هوشمند راننده / گواهینامه</th>
                      <th className="py-2.5 px-4 whitespace-nowrap text-left">عملیات</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {filtered.map((driver) => (
                      <tr key={driver.id} className="hover:bg-[#F7F8FA] transition-colors">
                        <td className="py-2.5 px-4 whitespace-nowrap">
                          <div className="font-bold text-[#111827]">{driver.name}</div>
                          {driver.codemeli && (
                            <div className="font-num text-[11px] text-slate-400 mt-0.5">
                              کدملی: {driver.codemeli}
                            </div>
                          )}
                        </td>
                        <td className="py-2.5 px-4 font-num text-slate-700 whitespace-nowrap">
                          {driver.phone || '---'}
                        </td>
                        <td className="py-2.5 px-4">
                          <div className="font-medium text-[#111827]">
                            {driver.vehicle_type || '---'}
                          </div>
                          {driver.vehicle_usage && (
                            <div className="text-[11px] text-slate-400 mt-0.5">
                              کاربری: {driver.vehicle_usage}
                            </div>
                          )}
                        </td>
                        <td className="py-2.5 px-4 whitespace-nowrap">
                          <div className="font-medium text-[#111827]">
                            {driver.plate_number || '---'}
                          </div>
                          {driver.vehicle_smart_number && (
                            <div className="font-num text-[11px] text-slate-400 mt-0.5">
                              هوشمند خودرو: {driver.vehicle_smart_number}
                            </div>
                          )}
                        </td>
                        <td className="py-2.5 px-4 whitespace-nowrap font-num">
                          <div className="text-slate-700">
                            {driver.driver_smart_number || '---'}
                          </div>
                          {driver.license_number && (
                            <div className="text-[11px] text-slate-400 mt-0.5">
                              گواهینامه: {driver.license_number}
                            </div>
                          )}
                        </td>
                        <td className="py-2.5 px-4 whitespace-nowrap text-left">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingDriver(driver);
                                setModalOpen(true);
                              }}
                              title="ویرایش"
                              aria-label="ویرایش"
                              className="w-7.5 h-7.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-[#111827] inline-flex items-center justify-center transition-colors cursor-pointer"
                            >
                              <EditIcon className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(driver)}
                              title="حذف"
                              aria-label="حذف"
                              className="w-7.5 h-7.5 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 inline-flex items-center justify-center transition-colors cursor-pointer"
                            >
                              <TrashIcon className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Mobile: Card View */}
            <div className="md:hidden grid grid-cols-1 gap-3">
              {filtered.map((driver) => (
                <article
                  key={driver.id}
                  className="bg-white border border-[#E5E7EB] rounded-2xl p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-[#EEF2FF] text-[#2563EB] flex items-center justify-center shrink-0">
                        <DriversIcon className="w-4.5 h-4.5" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-[#111827] truncate">{driver.name}</div>
                        <div className="font-num text-[11px] text-slate-500">
                          {driver.phone || '---'}
                        </div>
                      </div>
                    </div>
                    <div className="inline-flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingDriver(driver);
                          setModalOpen(true);
                        }}
                        aria-label="ویرایش"
                        className="w-8 h-8 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-[#111827] inline-flex items-center justify-center cursor-pointer"
                      >
                        <EditIcon className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(driver)}
                        aria-label="حذف"
                        className="w-8 h-8 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 inline-flex items-center justify-center cursor-pointer"
                      >
                        <TrashIcon className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="rounded-xl bg-[#F7F8FA] p-3 grid grid-cols-2 gap-2 text-[11px]">
                    <div>
                      <span className="text-slate-400 block">خودرو</span>
                      <span className="font-bold text-[#111827]">
                        {driver.vehicle_type || '---'}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block">پلاک انتظامی</span>
                      <span className="font-bold text-[#111827]">
                        {driver.plate_number || '---'}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block">کدملی</span>
                      <span className="font-num font-semibold text-slate-700">
                        {driver.codemeli || '---'}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block">هوشمند راننده</span>
                      <span className="font-num font-semibold text-slate-700">
                        {driver.driver_smart_number || '---'}
                      </span>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </>
        )}
      </div>

      <DriverModal
        isOpen={modalOpen}
        editDriver={editingDriver}
        onClose={() => setModalOpen(false)}
        onSaved={onDriverSaved}
        showToast={showToast}
      />

      <ConfirmModal
        isOpen={deleteTarget !== null}
        title="حذف راننده"
        message={
          deleteTarget ? `آیا می‌خواهید راننده "${deleteTarget.name}" را حذف کنید؟` : ''
        }
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
