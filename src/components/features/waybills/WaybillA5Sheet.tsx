'use client';

import React from 'react';
import { BarnamehData, DEFAULT_COMPANY_SUBTITLE, DEFAULT_COMPANY_TITLE } from '@/types';
import { formatInsuranceLabel } from '@/lib/utils/formatters';

export interface WaybillA5SheetProps {
  data: BarnamehData;
  mohrSrc: string;
  truckSrc: string;
  showStamp: boolean;
  isPrintTarget?: boolean;
}

export const WaybillA5Sheet: React.FC<WaybillA5SheetProps> = ({
  data,
  mohrSrc,
  truckSrc,
  showStamp,
  isPrintTarget = false,
}) => {
  const phones = [data.base.phone_1, data.base.phone_2, data.base.phone_3].filter(
    (p) => p && p.trim().length > 0
  );
  const companyTitle = data.base.company_title?.trim() || DEFAULT_COMPANY_TITLE;
  const companySubtitle =
    data.base.company_subtitle !== undefined
      ? data.base.company_subtitle.trim()
      : DEFAULT_COMPANY_SUBTITLE;

  return (
    <div
      dir="rtl"
      className={`relative flex flex-col justify-between overflow-hidden box-border bg-[#FFFFFF] text-[#111827] ${
        isPrintTarget
          ? 'a5-sheet-print w-[794px] h-[559px] p-[14px] border border-[#111827] rounded-[6px] shadow-[0_6px_28px_rgba(15,23,42,0.08)]'
          : 'w-[794px] h-[559px] p-[14px]'
      }`}
      style={{
        fontFamily: '"Vazirmatn", system-ui, -apple-system, sans-serif',
      }}
    >
      {/* Background Semi-Truck Watermark */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none absolute inset-x-0 top-[72px] bottom-[62px] flex items-center justify-center z-0"
      >
        <img
          src={truckSrc}
          alt=""
          className="w-[490px] h-auto object-contain opacity-[0.76] mix-blend-multiply"
        />
      </div>

      {/* Foreground Content */}
      <div className="relative z-10 flex flex-col justify-between gap-[5px] h-full min-h-0">
        {/* Top Header Row */}
        <div className="flex items-center justify-between gap-3 pb-[6px] border-b-[1.5px] border-[#000000] shrink-0">
          {/* Date & Time (Right in RTL) */}
          <div className="w-[114px] shrink-0 text-center rounded-[6px] border border-[#334155] bg-[#F8FAFC] px-2 py-1">
            <div className="text-[9px] font-bold text-[#1F2937]">تاریخ صدور</div>
            <div className="font-num text-[11px] font-extrabold text-[#111827] leading-tight">
              {data.base.date || '---'}
            </div>
            <div className="mt-0.5 pt-0.5 border-t border-[#94A3B8] flex items-center justify-center gap-1.5 text-[9.5px]">
              <span className="text-[#1F2937] font-semibold">ساعت:</span>
              <span className="font-num font-bold text-[#111827]">
                {data.base.time || '---'}
              </span>
            </div>
          </div>

          {/* Center Brand & Phones */}
          <div className="flex-1 min-w-0 text-center">
            <h1 className="text-[16px] font-extrabold text-[#000000] leading-tight tracking-tight">
              {companyTitle}
            </h1>
            {companySubtitle && (
              <p className="text-[9.5px] font-bold text-[#111827] mt-0.5">
                {companySubtitle}
              </p>
            )}
            {phones.length > 0 && (
              <div className="flex items-center justify-center gap-2 mt-1 flex-wrap">
                {phones.map((phone, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1 rounded-[4px] border border-[#334155] bg-[#F1F5F9] px-2 py-[1px] text-[9.5px] font-bold text-[#111827] font-num"
                  >
                    <span>تلفن:</span>
                    <span dir="ltr">{phone}</span>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Waybill Number Box (Left in RTL) */}
          <div className="w-[126px] shrink-0 rounded-[6px] border border-[#334155] bg-[#E2E8F0] px-2.5 py-1.5 text-center">
            <div className="text-[10px] font-bold text-[#111827]">شماره بارنامه</div>
            <div className="font-num text-[15px] font-extrabold text-[#000000] mt-0.5 leading-tight">
              {data.base.waybill_number || '---'}
            </div>
          </div>
        </div>

        {/* Sender & Receiver Row */}
        <div className="grid grid-cols-2 gap-2.5 shrink-0">
          {/* Sender */}
          <div className="border border-[#334155] rounded-[6px] overflow-hidden bg-transparent flex flex-col">
            <div className="bg-[#E2E8F0]/80 border-b border-[#334155] px-2.5 py-[3px] text-[10.5px] font-bold text-[#111827]">
              مشخصات فرستنده
            </div>
            <div className="px-2.5 py-1.5 space-y-1 text-[10px] leading-[1.45]">
              <div className="truncate leading-[1.5]">
                <span className="text-[#1F2937] font-medium">نام و نام خانوادگی: </span>
                <span className="font-bold text-[#111827]">{data.sender.name || '---'}</span>
              </div>
              <div className="grid grid-cols-3 gap-2 pt-1 border-t border-[#94A3B8] leading-tight">
                <div className="truncate">
                  <span className="text-[#1F2937] font-medium block text-[8.5px]">کدملی</span>
                  <span className="font-num font-bold text-[#111827] text-[9.5px]">
                    {data.sender.codemeli || '---'}
                  </span>
                </div>
                <div className="truncate">
                  <span className="text-[#1F2937] font-medium block text-[8.5px]">تلفن</span>
                  <span className="font-num font-bold text-[#111827] text-[9.5px] inline-block" dir="ltr">
                    {data.sender.phone || '---'}
                  </span>
                </div>
                <div className="truncate">
                  <span className="text-[#1F2937] font-medium block text-[8.5px]">کدپستی</span>
                  <span className="font-num font-bold text-[#111827] text-[9.5px]">
                    {data.sender.postal_code || '---'}
                  </span>
                </div>
              </div>
              <div className="pt-1 pb-[3px] border-t border-[#94A3B8] min-h-[34px]">
                <p className="text-[10px] leading-[1.5] line-clamp-2 m-0">
                  <span className="text-[#1F2937] font-medium">آدرس: </span>
                  <span className="font-bold text-[#111827]">
                    {data.sender.address || '---'}
                  </span>
                </p>
              </div>
            </div>
          </div>

          {/* Receiver */}
          <div className="border border-[#334155] rounded-[6px] overflow-hidden bg-transparent flex flex-col">
            <div className="bg-[#E2E8F0]/80 border-b border-[#334155] px-2.5 py-[3px] text-[10.5px] font-bold text-[#111827]">
              مشخصات گیرنده
            </div>
            <div className="px-2.5 py-1.5 space-y-1 text-[10px] leading-[1.45]">
              <div className="truncate leading-[1.5]">
                <span className="text-[#1F2937] font-medium">نام و نام خانوادگی: </span>
                <span className="font-bold text-[#111827]">{data.reciver.name || '---'}</span>
              </div>
              <div className="grid grid-cols-3 gap-2 pt-1 border-t border-[#94A3B8] leading-tight">
                <div className="truncate">
                  <span className="text-[#1F2937] font-medium block text-[8.5px]">کدملی</span>
                  <span className="font-num font-bold text-[#111827] text-[9.5px]">
                    {data.reciver.codemeli || '---'}
                  </span>
                </div>
                <div className="truncate">
                  <span className="text-[#1F2937] font-medium block text-[8.5px]">تلفن</span>
                  <span className="font-num font-bold text-[#111827] text-[9.5px] inline-block" dir="ltr">
                    {data.reciver.phone || '---'}
                  </span>
                </div>
                <div className="truncate">
                  <span className="text-[#1F2937] font-medium block text-[8.5px]">کدپستی</span>
                  <span className="font-num font-bold text-[#111827] text-[9.5px]">
                    {data.reciver.postal_code || '---'}
                  </span>
                </div>
              </div>
              <div className="pt-1 pb-[3px] border-t border-[#94A3B8] min-h-[34px]">
                <p className="text-[10px] leading-[1.5] line-clamp-2 m-0">
                  <span className="text-[#1F2937] font-medium">آدرس: </span>
                  <span className="font-bold text-[#111827]">
                    {data.reciver.address || '---'}
                  </span>
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Driver & Vehicle Row */}
        <div className="border border-[#334155] rounded-[6px] overflow-hidden bg-transparent shrink-0">
          <div className="bg-[#E2E8F0]/80 border-b border-[#334155] px-2.5 py-[3px] text-[10.5px] font-bold text-[#111827]">
            اطلاعات راننده و ناوگان
          </div>
          <div className="px-2.5 py-1 grid grid-cols-5 gap-2 text-[10px] leading-tight">
            <div className="truncate">
              <span className="text-[#1F2937] font-medium block text-[9px]">نام راننده</span>
              <span className="font-bold text-[#111827]">
                {data.driver_vehicle.name || '---'}
              </span>
            </div>
            <div className="truncate">
              <span className="text-[#1F2937] font-medium block text-[9px]">تلفن</span>
              <span className="font-num font-bold text-[#111827]">
                {data.driver_vehicle.phone || '---'}
              </span>
            </div>
            <div className="truncate">
              <span className="text-[#1F2937] font-medium block text-[9px]">کدملی</span>
              <span className="font-num font-bold text-[#111827]">
                {data.driver_vehicle.codemeli || '---'}
              </span>
            </div>
            <div className="truncate">
              <span className="text-[#1F2937] font-medium block text-[9px]">شماره گواهینامه</span>
              <span className="font-num font-bold text-[#111827]">
                {data.driver_vehicle.license_number || '---'}
              </span>
            </div>
            <div className="truncate">
              <span className="text-[#1F2937] font-medium block text-[9px]">شماره هوشمند راننده</span>
              <span className="font-num font-bold text-[#111827]">
                {data.driver_vehicle.driver_smart_number || '---'}
              </span>
            </div>
          </div>
          <div className="px-2.5 py-1 border-t border-[#94A3B8] grid grid-cols-4 gap-2 text-[10px] leading-tight">
            <div className="truncate">
              <span className="text-[#1F2937] font-medium block text-[9px]">نوع خودرو</span>
              <span className="font-bold text-[#111827]">
                {data.driver_vehicle.vehicle_type || '---'}
              </span>
            </div>
            <div className="truncate">
              <span className="text-[#1F2937] font-medium block text-[9px]">نوع کاربری</span>
              <span className="font-bold text-[#111827]">
                {data.driver_vehicle.vehicle_usage || '---'}
              </span>
            </div>
            <div className="truncate">
              <span className="text-[#1F2937] font-medium block text-[9px]">پلاک انتظامی</span>
              <span className="font-num font-bold text-[#111827]">
                {data.driver_vehicle.plate_number || '---'}
              </span>
            </div>
            <div className="truncate">
              <span className="text-[#1F2937] font-medium block text-[9px]">شماره هوشمند خودرو</span>
              <span className="font-num font-bold text-[#111827]">
                {data.driver_vehicle.vehicle_smart_number || '---'}
              </span>
            </div>
          </div>
        </div>

        {/* Cargo & Financial Row */}
        <div className="grid grid-cols-2 gap-2.5 flex-1 min-h-0">
          {/* Cargo */}
          <div className="border border-[#334155] rounded-[6px] overflow-hidden bg-transparent flex flex-col min-h-0">
            <div className="bg-[#E2E8F0]/80 border-b border-[#334155] px-2.5 py-[3px] text-[10.5px] font-bold text-[#111827] shrink-0">
              مشخصات کالا
            </div>
            <div className="px-2.5 py-1.5 grid grid-cols-2 gap-x-2 gap-y-1.5 text-[10px] leading-tight">
              <div className="truncate">
                <span className="text-[#1F2937] font-medium block text-[9px]">نوع کالا</span>
                <span className="font-bold text-[#111827]">{data.cargo.cargo_type || '---'}</span>
              </div>
              <div className="truncate">
                <span className="text-[#1F2937] font-medium block text-[9px]">بسته‌بندی</span>
                <span className="font-bold text-[#111827]">
                  {data.cargo.packaging_type || '---'}
                </span>
              </div>
              <div className="pt-1 border-t border-[#94A3B8] truncate">
                <span className="text-[#1F2937] font-medium block text-[9px]">تعداد</span>
                <span className="font-num font-bold text-[#111827]">
                  {data.cargo.quantity || '---'}
                </span>
              </div>
              <div className="pt-1 border-t border-[#94A3B8] truncate">
                <span className="text-[#1F2937] font-medium block text-[9px]">وزن (کیلوگرم)</span>
                <span className="font-num font-bold text-[#111827]">
                  {data.cargo.weight || '---'}
                </span>
              </div>
            </div>
            <div className="mt-auto border-t border-[#94A3B8] bg-transparent px-2.5 py-1.5 min-h-[44px]">
              <p className="text-[9.5px] leading-[1.5] line-clamp-2 m-0">
                <span className="font-bold text-[#111827]">توضیحات: </span>
                <span className="text-[#111827]">
                  {data.cargo.description || '---'}
                </span>
              </p>
            </div>
          </div>

          {/* Payment */}
          <div className="border border-[#334155] rounded-[6px] overflow-hidden bg-transparent flex flex-col min-h-0">
            <div className="bg-[#E2E8F0]/80 border-b border-[#334155] px-2.5 py-[3px] text-[10.5px] font-bold text-[#111827] shrink-0">
              اطلاعات مالی
            </div>
            <div className="px-2.5 py-1 space-y-[2.5px] text-[10px] leading-tight">
              {[
                ['مبلغ پایه', data.payment.base_amount],
                ['هزینه شهری', data.payment.city_charge],
                ['ارزش کالا', data.payment.cargo_value],
                ['هزینه انبارداری', data.payment.storage_fee],
                ['هزینه بیمه و بارنامه', data.payment.insurance_fee],
                ['هزینه طرح ترافیک', data.payment.traffic],
              ].map(([label, val]) => (
                <div key={label} className="flex items-center justify-between gap-2">
                  <span className="text-[#1F2937] font-medium">{label}</span>
                  <span className="font-num font-bold text-[#111827]">
                    {val || '0'} <span className="text-[9px] font-semibold text-[#1F2937]">ریال</span>
                  </span>
                </div>
              ))}
            </div>
            <div className="mt-auto border-t border-[#334155] bg-[#F1F5F9]/75 px-2.5 py-1 space-y-[2px] text-[10px]">
              <div className="flex items-center justify-between gap-2">
                <span className="font-extrabold text-[#111827]">جمع کل کرایه</span>
                <span className="font-num text-[11px] font-extrabold text-[#111827]">
                  {data.payment.total_payment || '0'}{' '}
                  <span className="text-[9px] font-bold text-[#1F2937]">ریال</span>
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-[#1F2937]">پیش کرایه دریافتی</span>
                <span className="font-num font-bold text-[#111827]">
                  {data.payment.advance_payment || '0'}{' '}
                  <span className="text-[9px] font-semibold text-[#1F2937]">ریال</span>
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Footer: Insurance & Contract (Right), Legal Note (Center), Stamp (Left - flush left & matched height) */}
        <div className="flex items-stretch justify-between gap-2.5 h-[56px] shrink-0">
          {/* Insurance & Contract (Right in RTL) */}
          <div className="w-[162px] h-full shrink-0 border border-[#334155] bg-[#F8FAFC] rounded-[6px] px-2.5 py-1 flex flex-col justify-center gap-1">
            <div className="text-[10px] font-extrabold text-[#111827] flex items-center gap-1.5 min-w-0">
              <span className="w-1.5 h-1.5 rounded-full bg-[#111827] inline-block shrink-0" />
              <span className="truncate">{formatInsuranceLabel(data.base.insurance_name)}</span>
            </div>
            <div className="text-[9.5px] font-bold text-[#1F2937] border-t border-[#94A3B8] pt-1 truncate">
              <span>قرارداد: </span>
              <span className="font-num text-[#111827]">
                {data.base.contract_number || '---'}
              </span>
            </div>
          </div>

          {/* Legal Notice (Center) */}
          <div className="flex-1 min-w-0 h-full border border-[#334155] bg-[#F8FAFC] rounded-[6px] px-2.5 py-1 flex items-center justify-center text-center">
            <p className="text-[9px] leading-[1.4] font-semibold text-[#111827]">
              توجه: (جریمه اضافه بار، ارتفاع بار، کالای قاچاق و هزینه طرح ترافیک به عهده راننده
              و صاحب کالا می‌باشد. کشیدن چادر توسط راننده الزامیست. هرگونه آب‌خوردگی و شکستگی به
              عهده راننده می‌باشد.)
            </p>
          </div>

          {/* Stamp (Left in RTL, borderless, flush left, matched height; always reserves white box when hidden) */}
          <div
            dir="ltr"
            className="w-[110px] h-full shrink-0 flex items-center justify-start p-0 m-0 bg-white"
          >
            {showStamp ? (
              <img
                src={mohrSrc}
                alt="مهر موسسه"
                className="h-[56px] w-auto max-w-full block object-contain object-left mix-blend-multiply"
              />
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
};
