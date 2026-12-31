'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { BarnamehData, DEFAULT_COMPANY_TITLE, ToastMode } from '@/types';
import {
  ChevronRightIcon,
  CloseIcon,
  EditIcon,
  EyeIcon,
  EyeOffIcon,
  FilePdfIcon,
  ImageIcon,
  MaximizeIcon,
  PrinterIcon,
  ShareIcon,
  ZoomInIcon,
  ZoomOutIcon,
} from '@/components/ui/Icons';
import { WaybillA5Sheet } from './WaybillA5Sheet';

interface BarnamehPreviewProps {
  data: BarnamehData;
  onEditAgain: () => void;
  onPrint: () => void;
  onBackToArchive?: () => void;
  showToast?: (msg: string, mode: ToastMode) => void;
}

const A5_WIDTH_PX = 794;
const A5_HEIGHT_PX = 559;

const assetDataUrlCache = new Map<string, string>();

async function loadAssetAsDataUrl(src: string): Promise<string> {
  const cached = assetDataUrlCache.get(src);
  if (cached) return cached;
  try {
    const res = await fetch(src);
    if (!res.ok) return src;
    const blob = await res.blob();
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () =>
        resolve(typeof reader.result === 'string' ? reader.result : src);
      reader.onerror = () => reject(new Error('read error'));
      reader.readAsDataURL(blob);
    });
    assetDataUrlCache.set(src, dataUrl);
    return dataUrl;
  } catch {
    return src;
  }
}

export const BarnamehPreview: React.FC<BarnamehPreviewProps> = ({
  data,
  onEditAgain,
  onPrint,
  onBackToArchive,
  showToast,
}) => {
  const stageRef = useRef<HTMLDivElement>(null);
  const exportNodeRef = useRef<HTMLDivElement>(null);
  const printImgRef = useRef<HTMLImageElement>(null);

  const [fitScale, setFitScale] = useState(1);
  const [zoomMultiplier, setZoomMultiplier] = useState(1);
  const zoomMultiplierRef = useRef(1);
  const [showStamp, setShowStamp] = useState(true);
  const [busyAction, setBusyAction] = useState<'print' | 'pdf' | 'image' | 'share-image' | 'share-pdf' | null>(null);
  const [printImgSrc, setPrintImgSrc] = useState<string | null>(null);
  const [showShareSheet, setShowShareSheet] = useState(false);
  const [mohrSrc, setMohrSrc] = useState('/assets/icons/mohr.jpg');
  const [truckSrc, setTruckSrc] = useState('/assets/icons/trailer.png?v=2');

  useEffect(() => {
    zoomMultiplierRef.current = zoomMultiplier;
  }, [zoomMultiplier]);

  useEffect(() => {
    const onAfterPrint = () => {
      setPrintImgSrc(null);
      setBusyAction((prev) => (prev === 'print' ? null : prev));
    };
    window.addEventListener('afterprint', onAfterPrint);
    return () => {
      window.removeEventListener('afterprint', onAfterPrint);
    };
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([
      loadAssetAsDataUrl('/assets/icons/mohr.jpg'),
      loadAssetAsDataUrl('/assets/icons/trailer.png?v=2'),
    ]).then(([mohrData, truckData]) => {
      if (!active) return;
      setMohrSrc(mohrData);
      setTruckSrc(truckData);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;

    const updateScale = () => {
      const available = Math.max(280, el.clientWidth - 24);
      const next = Math.min(1.08, Math.max(0.32, available / A5_WIDTH_PX));
      setFitScale(next);
    };

    updateScale();
    const observer = new ResizeObserver(updateScale);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Two-finger pinch-to-zoom support on mobile preview stage
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;

    let pinchStartDist = 0;
    let pinchStartZoom = 1;

    const getDist = (t1: Touch, t2: Touch) =>
      Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 2) {
        pinchStartDist = getDist(e.touches[0], e.touches[1]);
        pinchStartZoom = zoomMultiplierRef.current;
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length === 2 && pinchStartDist > 0) {
        e.preventDefault();
        const ratio = getDist(e.touches[0], e.touches[1]) / pinchStartDist;
        const clamped = Math.min(3.2, Math.max(1, pinchStartZoom * ratio));
        setZoomMultiplier(clamped);
      }
    };

    const onTouchEnd = () => {
      pinchStartDist = 0;
    };

    el.addEventListener('touchstart', onTouchStart, { passive: true });
    el.addEventListener('touchmove', onTouchMove, { passive: false });
    el.addEventListener('touchend', onTouchEnd, { passive: true });
    return () => {
      el.removeEventListener('touchstart', onTouchStart);
      el.removeEventListener('touchmove', onTouchMove);
      el.removeEventListener('touchend', onTouchEnd);
    };
  }, []);

  const scale = Math.min(2.2, fitScale * zoomMultiplier);
  const isZoomed = zoomMultiplier > 1.05;

  const handleZoomIn = () => {
    setZoomMultiplier((prev) => Math.min(3.2, Number((prev + 0.35).toFixed(2))));
  };

  const handleZoomOut = () => {
    setZoomMultiplier((prev) => Math.max(1, Number((prev - 0.35).toFixed(2))));
  };

  const handleToggleReadableZoom = () => {
    if (isZoomed) {
      setZoomMultiplier(1);
      if (stageRef.current) {
        stageRef.current.scrollTo({ left: 0, top: 0, behavior: 'smooth' });
      }
    } else {
      const targetMult = Math.min(3.2, Math.max(1.6, Number((1 / Math.max(fitScale, 0.32)).toFixed(2))));
      setZoomMultiplier(targetMult);
      requestAnimationFrame(() => {
        const el = stageRef.current;
        if (el) {
          el.scrollTo({
            left: Math.max(0, el.scrollWidth - el.clientWidth),
            top: 0,
            behavior: 'smooth',
          });
        }
      });
    }
  };

  const captureA5PngDataUrl = useCallback(async (pixelRatio = 3): Promise<string> => {
    const node = exportNodeRef.current;
    if (!node) throw new Error('الگوی بارنامه آماده نیست');

    if (typeof document !== 'undefined' && document.fonts?.ready) {
      await document.fonts.ready;
    }

    const { toPng } = await import('html-to-image');
    return toPng(node, {
      width: A5_WIDTH_PX,
      height: A5_HEIGHT_PX,
      pixelRatio,
      backgroundColor: '#FFFFFF',
      cacheBust: false,
    });
  }, []);

  const buildA5PdfDocument = useCallback(
    async (pixelRatio = 3) => {
      const [pngDataUrl, { jsPDF }] = await Promise.all([
        captureA5PngDataUrl(pixelRatio),
        import('jspdf'),
      ]);
      const pdf = new jsPDF({
        orientation: 'landscape',
        unit: 'mm',
        format: 'a5',
        compress: true,
      });
      pdf.addImage(pngDataUrl, 'PNG', 0, 0, 210, 148, undefined, 'FAST');
      return pdf;
    },
    [captureA5PngDataUrl]
  );

  const triggerDownload = (href: string, filename: string) => {
    const link = document.createElement('a');
    link.href = href;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const waybillSlug = (data.base.waybill_number || String(data.id || 'waybill')).replace(
    /[^a-zA-Z0-9_-]/g,
    ''
  );

  const handleDirectPrint = async () => {
    if (busyAction) return;
    setBusyAction('print');
    try {
      const pngDataUrl = await captureA5PngDataUrl(3);
      setPrintImgSrc(pngDataUrl);

      await new Promise<void>((resolve) => {
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
      });

      const imgEl = printImgRef.current;
      if (imgEl && !imgEl.complete) {
        if (typeof imgEl.decode === 'function') {
          await imgEl.decode().catch(() => {});
        } else {
          await new Promise<void>((resolve) => {
            imgEl.onload = () => resolve();
            imgEl.onerror = () => resolve();
          });
        }
      }

      onPrint();
    } catch {
      setPrintImgSrc(null);
      onPrint();
    } finally {
      setBusyAction(null);
    }
  };

  const handleDownloadPdf = async () => {
    if (busyAction) return;
    setBusyAction('pdf');
    try {
      const pdf = await buildA5PdfDocument(3);
      pdf.save(`barnameh-${waybillSlug || 'a5'}.pdf`);
      showToast?.('فایل PDF در سایز A5 افقی آماده و ذخیره شد', 'success');
    } catch {
      showToast?.('خطا در تولید فایل PDF بارنامه', 'error');
    } finally {
      setBusyAction(null);
    }
  };

  const handleDownloadImage = async () => {
    if (busyAction) return;
    setBusyAction('image');
    try {
      const pngDataUrl = await captureA5PngDataUrl(3);
      triggerDownload(pngDataUrl, `barnameh-${waybillSlug || 'a5'}.png`);
      showToast?.('تصویر باکیفیت بارنامه ذخیره شد', 'success');
    } catch {
      showToast?.('خطا در تولید تصویر بارنامه', 'error');
    } finally {
      setBusyAction(null);
    }
  };

  const handleShareFile = async (format: 'image' | 'pdf') => {
    if (busyAction) return;

    const nav = navigator as Navigator & {
      canShare?: (shareData?: ShareData) => boolean;
    };

    if (typeof window !== 'undefined' && (!window.isSecureContext || typeof nav.share !== 'function')) {
      setShowShareSheet(false);
      showToast?.(
        'پنجره اشتراک‌گذاری مستقیم (Send To) در مرورگر فقط روی آدرس امن HTTPS فعال است؛ برای ارسال در شبکه داخلی HTTP از «دانلود تصویر» یا «دانلود PDF» استفاده کنید',
        'warning'
      );
      return;
    }

    setBusyAction(format === 'image' ? 'share-image' : 'share-pdf');
    try {
      let file: File;
      if (format === 'image') {
        const pngDataUrl = await captureA5PngDataUrl(2.4);
        const response = await fetch(pngDataUrl);
        const blob = await response.blob();
        file = new File([blob], `barnameh-${waybillSlug || 'a5'}.png`, { type: 'image/png' });
      } else {
        const pdf = await buildA5PdfDocument(2.4);
        const pdfBlob = pdf.output('blob');
        file = new File([pdfBlob], `barnameh-${waybillSlug || 'a5'}.pdf`, {
          type: 'application/pdf',
        });
      }

      if (nav.canShare && !nav.canShare({ files: [file] })) {
        showToast?.(
          format === 'pdf'
            ? 'مرورگر فعلی از ارسال مستقیم فایل PDF پشتیبانی نمی‌کند؛ اشتراک‌گذاری تصویر را امتحان کنید'
            : 'مرورگر فعلی از ارسال مستقیم فایل پشتیبانی نمی‌کند',
          'warning'
        );
        return;
      }

      setShowShareSheet(false);
      await nav.share({
        files: [file],
        title: `بارنامه شماره ${data.base.waybill_number || ''}`,
        text: `بارنامه ${data.base.company_title?.trim() || DEFAULT_COMPANY_TITLE} - شماره ${data.base.waybill_number || ''}`,
      });
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        return;
      }
      if (err instanceof Error && err.name === 'NotAllowedError') {
        showToast?.('مرورگر اجازه باز کردن منوی اشتراک‌گذاری را نداد؛ لطفاً دوباره لمس کنید', 'warning');
        return;
      }
      showToast?.('امکان باز کردن پنجره اشتراک‌گذاری سیستم فراهم نشد', 'error');
    } finally {
      setBusyAction(null);
    }
  };

  return (
    <div className="flex flex-col h-full bg-[#F4F5F7] print-stage-wrap">
      {/* Top Action Bar (hidden during print) */}
      <div className="no-print bg-white border-b border-[#E5E7EB] md:border md:rounded-2xl md:mx-1.5 md:mt-1 md:shadow-[0_2px_10px_rgba(17,24,39,0.03)] px-3 md:px-4 py-2.5 flex flex-wrap items-center justify-between gap-2.5 shrink-0">
        <div className="flex flex-wrap items-center gap-2">
          {onBackToArchive && (
            <button
              type="button"
              onClick={onBackToArchive}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5E7EB] bg-white hover:bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
            >
              <ChevronRightIcon className="w-4 h-4" />
              <span>بازگشت</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleDirectPrint}
            disabled={busyAction !== null}
            className="hidden md:inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-60 px-3.5 py-2 text-xs font-bold text-white transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
          >
            <PrinterIcon className="w-4 h-4" />
            <span>{busyAction === 'print' ? 'آماده‌سازی چاپ...' : 'چاپ (A5 افقی)'}</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadPdf}
            disabled={busyAction !== null}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5E7EB] bg-white hover:bg-slate-50 disabled:opacity-60 px-3 py-2 text-xs font-bold text-[#111827] transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
          >
            <FilePdfIcon className="w-4 h-4 text-[#2563EB]" />
            <span>{busyAction === 'pdf' ? 'در حال ساخت PDF...' : 'دانلود PDF'}</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadImage}
            disabled={busyAction !== null}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5E7EB] bg-white hover:bg-slate-50 disabled:opacity-60 px-3 py-2 text-xs font-bold text-[#111827] transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
          >
            <ImageIcon className="w-4 h-4 text-emerald-600" />
            <span>{busyAction === 'image' ? 'در حال ذخیره...' : 'دانلود تصویر'}</span>
          </button>
          <button
            type="button"
            onClick={() => setShowShareSheet(true)}
            disabled={busyAction !== null}
            className="inline-flex md:hidden items-center gap-1.5 rounded-xl border border-[#E5E7EB] bg-white hover:bg-slate-50 disabled:opacity-60 px-3 py-2 text-xs font-bold text-[#111827] transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
          >
            <ShareIcon className="w-4 h-4 text-indigo-600" />
            <span>
              {busyAction === 'share-image' || busyAction === 'share-pdf'
                ? 'آماده‌سازی ارسال...'
                : 'اشتراک‌گذاری'}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setShowStamp((prev) => !prev)}
            aria-pressed={showStamp}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] ${
              showStamp
                ? 'border-[#2563EB]/30 bg-[#EEF2FF] text-[#1D4ED8] hover:bg-[#E0E7FF]'
                : 'border-[#E5E7EB] bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            {showStamp ? <EyeIcon className="w-4 h-4" /> : <EyeOffIcon className="w-4 h-4" />}
            <span>{showStamp ? 'مهر: نمایش' : 'مهر: مخفی'}</span>
          </button>
          <button
            type="button"
            onClick={onEditAgain}
            className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 px-3 py-2 text-xs font-bold text-amber-800 transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
          >
            <EditIcon className="w-4 h-4 text-amber-700" />
            <span>ویرایش</span>
          </button>
        </div>

        <div className="hidden lg:flex items-center gap-2 text-xs font-semibold text-slate-500">
          <span>
            شماره بارنامه:{' '}
            <span className="font-num font-bold text-[#111827]">
              {data.base.waybill_number || '---'}
            </span>
          </span>
        </div>
      </div>

      {/* Mobile Zoom & Pan Helper Strip (preview only, never affects PDF/Image/Print) */}
      <div className="no-print md:hidden bg-white/90 border-b border-[#E5E7EB] px-3 py-1.5 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleZoomOut}
            disabled={zoomMultiplier <= 1.01}
            aria-label="کوچک‌نمایی"
            className="w-8 h-8 rounded-lg border border-[#E5E7EB] bg-white hover:bg-slate-50 disabled:opacity-40 flex items-center justify-center text-[#111827] cursor-pointer"
          >
            <ZoomOutIcon className="w-4 h-4" />
          </button>
          <span className="font-num text-[11px] font-bold text-[#111827] min-w-[42px] text-center">
            {Math.round(scale * 100)}٪
          </span>
          <button
            type="button"
            onClick={handleZoomIn}
            disabled={zoomMultiplier >= 3.15}
            aria-label="بزرگ‌نمایی"
            className="w-8 h-8 rounded-lg border border-[#E5E7EB] bg-white hover:bg-slate-50 disabled:opacity-40 flex items-center justify-center text-[#111827] cursor-pointer"
          >
            <ZoomInIcon className="w-4 h-4" />
          </button>
        </div>

        <button
          type="button"
          onClick={handleToggleReadableZoom}
          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-bold transition-colors cursor-pointer ${
            isZoomed
              ? 'border-[#2563EB]/30 bg-[#EEF2FF] text-[#1D4ED8]'
              : 'border-[#E5E7EB] bg-[#F8FAFC] text-[#111827]'
          }`}
        >
          <MaximizeIcon className="w-3.5 h-3.5" />
          <span>{isZoomed ? 'تطبیق با صفحه' : 'بزرگ‌نمایی خوانا'}</span>
        </button>
      </div>

      {/* Scrollable WYSIWYG Scaled & Pannable Preview Area */}
      <div
        ref={stageRef}
        dir="ltr"
        className={`flex-1 min-h-0 overflow-auto touch-pan-x touch-pan-y overscroll-contain print-stage-wrap ${
          printImgSrc ? 'print-hide-when-img' : ''
        }`}
      >
        <div className="min-w-full min-h-full w-max flex items-center justify-center p-3 pb-36 md:p-6 md:pb-6 print-stage-wrap">
          <div
            dir="ltr"
            className="print-scale-box relative shrink-0"
            style={{
              width: Math.round(A5_WIDTH_PX * scale),
              height: Math.round(A5_HEIGHT_PX * scale),
            }}
          >
            <div
              className="print-scale-box"
              style={{
                width: A5_WIDTH_PX,
                height: A5_HEIGHT_PX,
                transform: `scale(${scale})`,
                transformOrigin: 'top left',
              }}
            >
              <WaybillA5Sheet
                data={data}
                mohrSrc={mohrSrc}
                truckSrc={truckSrc}
                showStamp={showStamp}
                isPrintTarget
              />
            </div>
          </div>
        </div>
      </div>

      {/* Unscaled Offscreen A5 Sheet for Crisp PNG / PDF / Share Capture */}
      <div
        aria-hidden="true"
        className="print-hidden-export fixed -left-[99999px] top-0 pointer-events-none"
      >
        <div ref={exportNodeRef} className="w-[794px] h-[559px]">
          <WaybillA5Sheet
            data={data}
            mohrSrc={mohrSrc}
            truckSrc={truckSrc}
            showStamp={showStamp}
          />
        </div>
      </div>

      {/* Flat A5 Print Image matching PDF output (hidden on screen, full-page in print) */}
      {printImgSrc && (
        <img
          ref={printImgRef}
          src={printImgSrc}
          alt=""
          className="print-only-a5-img"
        />
      )}

      {/* Mobile Share Format Picker Sheet */}
      {showShareSheet && (
        <div
          className="no-print fixed inset-0 z-50 flex items-end md:items-center justify-center bg-slate-900/50 backdrop-blur-[2px] p-3"
          onClick={() => !busyAction && setShowShareSheet(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white border border-[#E5E7EB] shadow-2xl p-4 space-y-3 animate-modal-in mb-16 md:mb-0"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                  <ShareIcon className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-[#111827]">اشتراک‌گذاری بارنامه</h3>
                  <p className="text-[11px] text-slate-500">
                    فرمت مورد نظر را برای ارسال به پیام‌رسان‌ها انتخاب کنید
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => !busyAction && setShowShareSheet(false)}
                className="w-8 h-8 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-700 flex items-center justify-center cursor-pointer"
                aria-label="بستن"
              >
                <CloseIcon className="w-4 h-4" />
              </button>
            </div>

            {typeof window !== 'undefined' && !window.isSecureContext && (
              <div className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-[11px] leading-relaxed text-amber-800">
                توجه: آدرس فعلی <span dir="ltr">HTTP</span> است؛ مرورگرهای موبایل منوی ارسال مستقیم (Send To) را فقط روی <span dir="ltr">HTTPS</span> باز می‌کنند.
              </div>
            )}

            <div className="grid grid-cols-1 gap-2">
              <button
                type="button"
                disabled={busyAction !== null}
                onClick={() => handleShareFile('image')}
                className="w-full flex items-center justify-between gap-3 rounded-xl border border-[#E5E7EB] hover:border-emerald-300 bg-[#F8FAFC] hover:bg-emerald-50/50 px-3.5 py-3 text-right transition-colors cursor-pointer disabled:opacity-60"
              >
                <span className="flex items-center gap-3">
                  <span className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                    <ImageIcon className="w-5 h-5" />
                  </span>
                  <span>
                    <span className="block text-xs font-bold text-[#111827]">
                      {busyAction === 'share-image' ? 'در حال آماده‌سازی تصویر...' : 'ارسال به صورت تصویر (PNG)'}
                    </span>
                    <span className="block text-[11px] text-slate-500 mt-0.5">
                      مناسب برای بله، ایتا، سروش، واتساپ و تلگرام
                    </span>
                  </span>
                </span>
              </button>

              <button
                type="button"
                disabled={busyAction !== null}
                onClick={() => handleShareFile('pdf')}
                className="w-full flex items-center justify-between gap-3 rounded-xl border border-[#E5E7EB] hover:border-blue-300 bg-[#F8FAFC] hover:bg-blue-50/50 px-3.5 py-3 text-right transition-colors cursor-pointer disabled:opacity-60"
              >
                <span className="flex items-center gap-3">
                  <span className="w-9 h-9 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center shrink-0">
                    <FilePdfIcon className="w-5 h-5" />
                  </span>
                  <span>
                    <span className="block text-xs font-bold text-[#111827]">
                      {busyAction === 'share-pdf' ? 'در حال آماده‌سازی فایل PDF...' : 'ارسال به صورت فایل PDF (A5)'}
                    </span>
                    <span className="block text-[11px] text-slate-500 mt-0.5">
                      نسخه استاندارد قابل چاپ در سایز A5 افقی
                    </span>
                  </span>
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
