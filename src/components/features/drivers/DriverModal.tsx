'use client';

import React, { useEffect, useState } from 'react';
import { DriverVehicleData, STATUS, ToastMode } from '@/types';
import { apiClient } from '@/lib/api/client';
import {
  combineIranianPlate,
  isIranianPlateComplete,
  isIranianPlateEmpty,
  parseIranianPlate,
  PlateParts,
} from '@/lib/utils/formatters';
import { IranianPlateInput } from '@/components/ui/IranianPlateInput';
import { CheckIcon, CloseIcon, DriversIcon } from '@/components/ui/Icons';

interface DriverModalProps {
  isOpen: boolean;
  editDriver: DriverVehicleData | null;
  onClose: () => void;
  onSaved: (driver: DriverVehicleData, isEdit: boolean) => void;
  showToast: (msg: string, mode: ToastMode) => void;
}

const EMPTY_DRIVER: Omit<DriverVehicleData, 'id'> = {
  name: '',
  license_number: '',
  driver_smart_number: '',
  codemeli: '',
  phone: '',
  vehicle_type: '',
  vehicle_usage: '',
  plate_number: '',
  vehicle_smart_number: '',
};

const modalInputClass =
  'w-full h-9.5 rounded-xl border border-[#E5E7EB] bg-[#F7F8FA] px-3 text-sm font-medium text-[#111827] placeholder:text-slate-400 transition-colors focus:bg-white focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15 focus:outline-none';
const modalLabelClass = 'block text-[11px] font-semibold text-slate-500 mb-1.5';

export const DriverModal: React.FC<DriverModalProps> = ({
  isOpen,
  editDriver,
  onClose,
  onSaved,
  showToast,
}) => {
  const [form, setForm] = useState<Omit<DriverVehicleData, 'id'>>(EMPTY_DRIVER);
  const [plateParts, setPlateParts] = useState<PlateParts>(() => parseIranianPlate(''));
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isOpen) {
      if (editDriver) {
        setForm({
          name: editDriver.name,
          license_number: editDriver.license_number,
          driver_smart_number: editDriver.driver_smart_number,
          codemeli: editDriver.codemeli,
          phone: editDriver.phone,
          vehicle_type: editDriver.vehicle_type,
          vehicle_usage: editDriver.vehicle_usage,
          plate_number: editDriver.plate_number,
          vehicle_smart_number: editDriver.vehicle_smart_number,
        });
        setPlateParts(parseIranianPlate(editDriver.plate_number));
      } else {
        setForm(EMPTY_DRIVER);
        setPlateParts(parseIranianPlate(''));
      }
    }
  }, [isOpen, editDriver]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.phone.trim()) {
      showToast('لطفا نام و تلفن را وارد کنید', 'error');
      return;
    }

    if (!isIranianPlateEmpty(plateParts) && !isIranianPlateComplete(plateParts)) {
      showToast('لطفا پلاک انتظامی را کامل وارد کنید (۲ رقم، حرف، ۳ رقم و کد ۲ رقمی ایران)', 'error');
      return;
    }

    const formattedForm: Omit<DriverVehicleData, 'id'> = {
      ...form,
      plate_number: combineIranianPlate(plateParts),
    };

    setSaving(true);
    try {
      if (editDriver) {
        const payload: DriverVehicleData = { id: editDriver.id, ...formattedForm };
        const res = await apiClient.updateDriver(payload);
        if (res.status === STATUS.UPDATE_DRIVER_SUCCESS) {
          showToast('با موفقیت ویرایش شد', 'success');
          onSaved({ ...payload, id: res.id ?? editDriver.id }, true);
          onClose();
        } else {
          showToast('خطا در ویرایش راننده', 'error');
        }
      } else {
        const res = await apiClient.addDriver(formattedForm);
        if (res.status === STATUS.ADD_DRIVER_SUCCESS && res.id) {
          showToast('راننده جدید با موفقیت ثبت شد', 'success');
          onSaved({ id: res.id, ...formattedForm }, false);
          onClose();
        } else {
          showToast('خطا در ثبت راننده', 'error');
        }
      }
    } catch {
      showToast('خطا در برقراری ارتباط با سرور', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="no-print fixed inset-0 z-40 flex items-center justify-center bg-slate-900/35 backdrop-blur-[2px] p-4">
      <form
        onSubmit={handleSubmit}
        className="animate-modal-in w-full max-w-lg rounded-2xl bg-white shadow-xl border border-[#E5E7EB] overflow-hidden"
      >
        <div className="bg-white border-b border-slate-100 px-5 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-xl bg-[#EEF2FF] text-[#2563EB] flex items-center justify-center">
              <DriversIcon className="w-4 h-4" />
            </span>
            <h2 className="text-sm font-bold text-[#111827]">
              {editDriver ? 'ویرایش اطلاعات راننده' : 'ثبت راننده جدید'}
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
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="نام کامل راننده"
              className={modalInputClass}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className={modalLabelClass}>کدملی</label>
              <input
                type="text"
                value={form.codemeli}
                onChange={(e) => setForm({ ...form, codemeli: e.target.value })}
                className={`${modalInputClass} font-num`}
              />
            </div>
            <div>
              <label className={modalLabelClass}>تلفن همراه</label>
              <input
                type="text"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className={`${modalInputClass} font-num`}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className={modalLabelClass}>شماره گواهینامه</label>
              <input
                type="text"
                value={form.license_number}
                onChange={(e) => setForm({ ...form, license_number: e.target.value })}
                className={`${modalInputClass} font-num`}
              />
            </div>
            <div>
              <label className={modalLabelClass}>شماره هوشمند راننده</label>
              <input
                type="text"
                value={form.driver_smart_number}
                onChange={(e) => setForm({ ...form, driver_smart_number: e.target.value })}
                className={`${modalInputClass} font-num`}
              />
            </div>
          </div>

          <div className="pt-1 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className={modalLabelClass}>نوع خودرو</label>
              <input
                type="text"
                value={form.vehicle_type}
                onChange={(e) => setForm({ ...form, vehicle_type: e.target.value })}
                placeholder="مثلاً کامیونت ایسوزو"
                className={modalInputClass}
              />
            </div>
            <div>
              <label className={modalLabelClass}>کاربری</label>
              <input
                type="text"
                value={form.vehicle_usage}
                onChange={(e) => setForm({ ...form, vehicle_usage: e.target.value })}
                placeholder="مثلاً مسقف فلزی"
                className={modalInputClass}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5">
            <div className="sm:col-span-7">
              <label className={modalLabelClass}>پلاک انتظامی استاندارد</label>
              <IranianPlateInput value={plateParts} onChange={setPlateParts} />
            </div>
            <div className="sm:col-span-5">
              <label className={modalLabelClass}>شماره هوشمند خودرو</label>
              <input
                type="text"
                value={form.vehicle_smart_number}
                onChange={(e) => setForm({ ...form, vehicle_smart_number: e.target.value })}
                className={`${modalInputClass} font-num`}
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
            <span>{saving ? 'در حال ذخیره...' : 'ذخیره نهایی'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};
