'use client';

import React, { useEffect, useState } from 'react';
import { ReciverData, STATUS, ToastMode } from '@/types';
import { apiClient } from '@/lib/api/client';
import { CheckIcon, CloseIcon, ReceiversIcon } from '@/components/ui/Icons';

interface ReciverModalProps {
  isOpen: boolean;
  editReciver: ReciverData | null;
  onClose: () => void;
  onSaved: (reciver: ReciverData, isEdit: boolean) => void;
  showToast: (msg: string, mode: ToastMode) => void;
}

const EMPTY_RECIVER: Omit<ReciverData, 'id'> = {
  name: '',
  codemeli: '',
  phone: '',
  postal_code: '',
  address: '',
};

const modalInputClass =
  'w-full h-9.5 rounded-xl border border-[#E5E7EB] bg-[#F7F8FA] px-3 text-sm font-medium text-[#111827] placeholder:text-slate-400 transition-colors focus:bg-white focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15 focus:outline-none';
const modalLabelClass = 'block text-[11px] font-semibold text-slate-500 mb-1.5';

export const ReciverModal: React.FC<ReciverModalProps> = ({
  isOpen,
  editReciver,
  onClose,
  onSaved,
  showToast,
}) => {
  const [form, setForm] = useState<Omit<ReciverData, 'id'>>(EMPTY_RECIVER);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isOpen) {
      if (editReciver) {
        setForm({
          name: editReciver.name,
          codemeli: editReciver.codemeli,
          phone: editReciver.phone,
          postal_code: editReciver.postal_code,
          address: editReciver.address,
        });
      } else {
        setForm(EMPTY_RECIVER);
      }
    }
  }, [isOpen, editReciver]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.phone.trim()) {
      showToast('لطفا نام و تلفن را وارد کنید', 'error');
      return;
    }

    setSaving(true);
    try {
      if (editReciver) {
        const payload: ReciverData = { id: editReciver.id, ...form };
        const res = await apiClient.updateReciver(payload);
        if (res.status === STATUS.UPDATE_RECIVER_SUCCESS) {
          showToast('با موفقیت ویرایش شد', 'success');
          onSaved({ ...payload, id: res.id ?? editReciver.id }, true);
          onClose();
        } else {
          showToast('خطا در ویرایش گیرنده', 'error');
        }
      } else {
        const res = await apiClient.addReciver(form);
        if (res.status === STATUS.ADD_RECIVER_SUCCESS && res.id) {
          showToast('گیرنده جدید با موفقیت ثبت شد', 'success');
          onSaved({ id: res.id, ...form }, false);
          onClose();
        } else {
          showToast('خطا در ثبت گیرنده', 'error');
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
              <ReceiversIcon className="w-4 h-4" />
            </span>
            <h2 className="text-sm font-bold text-[#111827]">
              {editReciver ? 'ویرایش اطلاعات گیرنده' : 'ثبت گیرنده جدید'}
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
            <label className={modalLabelClass}>نام گیرنده / شرکت</label>
            <input
              type="text"
              autoFocus
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="نام شخص یا شرکت گیرنده"
              className={modalInputClass}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className={modalLabelClass}>کدملی / شناسه ملی</label>
              <input
                type="text"
                value={form.codemeli}
                onChange={(e) => setForm({ ...form, codemeli: e.target.value })}
                className={`${modalInputClass} font-num`}
              />
            </div>
            <div>
              <label className={modalLabelClass}>تلفن تماس</label>
              <input
                type="text"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className={`${modalInputClass} font-num`}
              />
            </div>
          </div>

          <div>
            <label className={modalLabelClass}>کد پستی</label>
            <input
              type="text"
              value={form.postal_code}
              onChange={(e) => setForm({ ...form, postal_code: e.target.value })}
              className={`${modalInputClass} font-num`}
            />
          </div>

          <div>
            <label className={modalLabelClass}>آدرس دقیق مقصد</label>
            <input
              type="text"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              placeholder="استان، شهر، خیابان، پلاک"
              className={modalInputClass}
            />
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
