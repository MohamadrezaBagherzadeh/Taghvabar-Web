'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  APP_VERSION,
  AuthUser,
  BarnamehData,
  DEFAULT_COMPANY_SUBTITLE,
  DEFAULT_COMPANY_TITLE,
  DEFAULT_CONTRACT_NUMBER,
  DriverVehicleData,
  InsurancePolicy,
  PageId,
  ReciverData,
  SenderData,
  SettingData,
  ToastItem,
  ToastMode,
  UserAccount,
} from '@/types';
import { apiClient, BootstrapPayload } from '@/lib/api/client';
import { getJalaliDate, getTimeHHmmss } from '@/lib/utils/formatters';
import { AuthDialog } from '@/components/auth/AuthDialog';
import { RegisterBarnamehPage } from '@/components/features/waybills/RegisterBarnamehPage';
import { ListBarnamehPage } from '@/components/features/waybills/ListBarnamehPage';
import { SendersPage } from '@/components/features/senders/SendersPage';
import { DriversPage } from '@/components/features/drivers/DriversPage';
import { ReciversPage } from '@/components/features/receivers/ReciversPage';
import { UsersPage } from '@/components/features/users/UsersPage';
import { BarnamehPreview } from '@/components/features/waybills/BarnamehPreview';
import { ToastContainer } from '@/components/ui/ToastContainer';
import { PWAInstallButton } from '@/components/pwa/PWAInstallButton';
import { OfflineScreen } from '@/components/pwa/OfflineScreen';
import {
  ArchiveListIcon,
  ClockIcon,
  DriversIcon,
  FilePlusIcon,
  LogoutIcon,
  ReceiversIcon,
  SendersIcon,
  TruckIcon,
  UsersIcon,
} from '@/components/ui/Icons';

interface TaghvabarAppProps {
  initialNeedsSetup?: boolean;
}

const BASE_WAYBILL_NUMBER = 1000;

function extractWaybillNumberValue(raw: string): number | null {
  const normalized = (raw || '')
    .trim()
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
  const matches = normalized.match(/\d+/g);
  if (!matches || matches.length === 0) return null;
  const parsed = parseInt(matches[matches.length - 1], 10);
  return Number.isNaN(parsed) ? null : parsed;
}

function computeLastWaybillFromList(list: BarnamehData[]): number {
  let maxNum: number | null = null;
  for (const item of list) {
    const parsed = extractWaybillNumberValue(item.base?.waybill_number || '');
    if (parsed !== null && (maxNum === null || parsed > maxNum)) {
      maxNum = parsed;
    }
  }
  return maxNum ?? BASE_WAYBILL_NUMBER;
}

export function TaghvabarApp({ initialNeedsSetup = false }: TaghvabarAppProps) {
  const [activePage, setActivePage] = useState<PageId>('register');

  const [barnamehs, setBarnamehs] = useState<BarnamehData[]>([]);
  const [senders, setSenders] = useState<SenderData[]>([]);
  const [drivers, setDrivers] = useState<DriverVehicleData[]>([]);
  const [recivers, setRecivers] = useState<ReciverData[]>([]);
  const [users, setUsers] = useState<UserAccount[]>([]);
  const [insurancePolicies, setInsurancePolicies] = useState<InsurancePolicy[]>([]);
  const [lastWaybillNumber, setLastWaybillNumber] = useState<number>(1000);
  const [settings, setSettings] = useState<SettingData>({
    phone_1: '',
    phone_2: '',
    phone_3: '',
    company_title: DEFAULT_COMPANY_TITLE,
    company_subtitle: DEFAULT_COMPANY_SUBTITLE,
    contract_number: DEFAULT_CONTRACT_NUMBER,
    last_waybill_number: '1001',
  });

  const [needsSetup, setNeedsSetup] = useState(initialNeedsSetup);
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [authNotice, setAuthNotice] = useState('');
  const [isDeviceOffline, setIsDeviceOffline] = useState(false);
  const [serverUnreachable, setServerUnreachable] = useState(false);
  const bootstrappedRef = useRef(false);

  const [editingBarnameh, setEditingBarnameh] = useState<BarnamehData | null>(null);
  const [previewingBarnameh, setPreviewingBarnameh] = useState<BarnamehData | null>(null);
  const [loadingList, setLoadingList] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const [clock, setClock] = useState({
    date: '----/--/--',
    time: '--:--:--',
  });

  useEffect(() => {
    const updateClock = () => {
      setClock({
        date: getJalaliDate(),
        time: getTimeHHmmss(),
      });
    };
    updateClock();
    const timer = setInterval(updateClock, 1000);
    return () => clearInterval(timer);
  }, []);

  const showToast = useCallback((message: string, mode: ToastMode) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, message, mode }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 2500);
  }, []);

  const refreshBarnamehs = useCallback(
    async (notify = false) => {
      setLoadingList(true);
      try {
        const list = await apiClient.getBarnamehs();
        setBarnamehs(list);
        setLastWaybillNumber(computeLastWaybillFromList(list));
        if (notify) showToast('لیست با موفقیت بروزرسانی شد', 'success');
      } catch {
        showToast('خطا در دریافت لیست بارنامه‌ها', 'error');
      } finally {
        setLoadingList(false);
      }
    },
    [showToast]
  );

  const refreshSenders = useCallback(
    async (notify = false) => {
      setLoadingList(true);
      try {
        const list = await apiClient.getSenders();
        setSenders(list);
        if (notify) showToast('لیست با موفقیت بروزرسانی شد', 'success');
      } catch {
        showToast('خطا در دریافت لیست فرستندگان', 'error');
      } finally {
        setLoadingList(false);
      }
    },
    [showToast]
  );

  const refreshDrivers = useCallback(
    async (notify = false) => {
      setLoadingList(true);
      try {
        const list = await apiClient.getDrivers();
        setDrivers(list);
        if (notify) showToast('لیست با موفقیت بروزرسانی شد', 'success');
      } catch {
        showToast('خطا در دریافت لیست رانندگان', 'error');
      } finally {
        setLoadingList(false);
      }
    },
    [showToast]
  );

  const refreshRecivers = useCallback(
    async (notify = false) => {
      setLoadingList(true);
      try {
        const list = await apiClient.getRecivers();
        setRecivers(list);
        if (notify) showToast('لیست با موفقیت بروزرسانی شد', 'success');
      } catch {
        showToast('خطا در دریافت لیست گیرندگان', 'error');
      } finally {
        setLoadingList(false);
      }
    },
    [showToast]
  );

  const refreshUsers = useCallback(
    async (notify = false) => {
      setLoadingList(true);
      try {
        const list = await apiClient.getUsers();
        setUsers(list);
        if (notify) showToast('لیست کاربران بروزرسانی شد', 'success');
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'خطا در دریافت لیست کاربران', 'error');
      } finally {
        setLoadingList(false);
      }
    },
    [showToast]
  );

  const clearOperationalState = useCallback(() => {
    setBarnamehs([]);
    setSenders([]);
    setDrivers([]);
    setRecivers([]);
    setUsers([]);
    setInsurancePolicies([]);
    setActivePage('register');
    setLastWaybillNumber(1000);
    setSettings({
      phone_1: '',
      phone_2: '',
      phone_3: '',
      company_title: DEFAULT_COMPANY_TITLE,
      company_subtitle: DEFAULT_COMPANY_SUBTITLE,
      contract_number: DEFAULT_CONTRACT_NUMBER,
      last_waybill_number: '1001',
    });
    setEditingBarnameh(null);
    setPreviewingBarnameh(null);
  }, []);

  const applyBootstrapData = useCallback(
    (data: BootstrapPayload, userRole: AuthUser['role']) => {
      setSettings(data.settings);
      setLastWaybillNumber(computeLastWaybillFromList(data.barnamehs));
      setSenders(data.senders);
      setDrivers(data.drivers);
      setRecivers(data.recivers);
      setBarnamehs(data.barnamehs);
      setUsers(data.users);
      setInsurancePolicies(Array.isArray(data.insurancePolicies) ? data.insurancePolicies : []);
      if (userRole !== 'admin') {
        setActivePage((prev) => (prev === 'users' ? 'register' : prev));
      }
    },
    []
  );

  const verifySession = useCallback(async () => {
    try {
      const status = await apiClient.getAuthStatus();
      setServerUnreachable(false);
      setNeedsSetup(status.needsSetup);
      if (status.authenticated && status.user) {
        setAuthUser(status.user);
      } else {
        setAuthUser(null);
      }
      return true;
    } catch {
      setServerUnreachable(true);
      return false;
    } finally {
      setAuthChecking(false);
    }
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    setIsDeviceOffline(!window.navigator.onLine);

    const handleOnline = () => {
      setIsDeviceOffline(false);
      verifySession();
    };
    const handleOffline = () => {
      setIsDeviceOffline(true);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [verifySession]);

  useEffect(() => {
    let active = true;

    apiClient.setConnectionHandlers(
      (offline) => {
        if (!active) return;
        if (offline) setIsDeviceOffline(true);
        setServerUnreachable(true);
      },
      () => {
        if (!active) return;
        setServerUnreachable(false);
      }
    );

    apiClient.setUnauthorizedHandler((reason) => {
      if (!active) return;
      const message = reason || 'نشست کاربری منقضی شد؛ لطفاً مجدداً وارد شوید';
      bootstrappedRef.current = false;
      setAuthUser(null);
      setAuthNotice(message);
      clearOperationalState();
      showToast(message, 'error');
      apiClient
        .getAuthStatus()
        .then((status) => {
          if (active) setNeedsSetup(status.needsSetup);
        })
        .catch(() => {});
    });

    verifySession();

    return () => {
      active = false;
      apiClient.setUnauthorizedHandler(null);
      apiClient.setConnectionHandlers(null, null);
    };
  }, [clearOperationalState, showToast, verifySession]);

  const handleRetryConnection = useCallback(async () => {
    if (typeof window !== 'undefined') {
      setIsDeviceOffline(!window.navigator.onLine);
      if (!window.navigator.onLine) return false;
    }
    const ok = await apiClient.checkHealth();
    if (!ok) {
      setServerUnreachable(true);
      return false;
    }
    setServerUnreachable(false);
    if (!authUser) {
      await verifySession();
    }
    return true;
  }, [authUser, verifySession]);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const probeConnection = async () => {
      if (document.visibilityState !== 'visible') return;
      if (!window.navigator.onLine) {
        setIsDeviceOffline(true);
        return;
      }
      setIsDeviceOffline(false);
      const ok = await apiClient.checkHealth();
      if (ok && !authUser && !authChecking && serverUnreachable) {
        await verifySession();
      }
    };

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        void probeConnection();
      }
    };

    const timer = window.setInterval(() => {
      void probeConnection();
    }, 20000);

    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
    };
  }, [authChecking, authUser, serverUnreachable, verifySession]);

  useEffect(() => {
    if (!authUser) {
      bootstrappedRef.current = false;
      return;
    }
    if (bootstrappedRef.current) return;

    let cancelled = false;
    (async () => {
      try {
        const data = await apiClient.bootstrap();
        if (cancelled) return;
        bootstrappedRef.current = true;
        applyBootstrapData(data, authUser.role);
      } catch {
        if (!cancelled) {
          showToast('خطا در بارگذاری اطلاعات اولیه', 'error');
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [authUser, applyBootstrapData, showToast]);

  const handleLogout = useCallback(async () => {
    await apiClient.logout();
    bootstrappedRef.current = false;
    setAuthNotice('');
    setAuthUser(null);
    clearOperationalState();
    try {
      const status = await apiClient.getAuthStatus();
      setNeedsSetup(status.needsSetup);
    } catch {
      // ignore status refresh failure after logout
    }
    showToast('از سامانه خارج شدید', 'success');
  }, [clearOperationalState, showToast]);

  const handlePrint = useCallback(() => {
    if (typeof window === 'undefined' || typeof window.print !== 'function') {
      showToast(
        'مرورگر فعلی از چاپ مستقیم پشتیبانی نمی‌کند؛ لطفاً از دکمه «دانلود PDF» استفاده کنید',
        'warning'
      );
      return;
    }

    let beforePrintFired = false;
    const onBeforePrint = () => {
      beforePrintFired = true;
    };
    window.addEventListener('beforeprint', onBeforePrint, { once: true });

    const startedAt = Date.now();
    try {
      window.print();
    } catch {
      window.removeEventListener('beforeprint', onBeforePrint);
      showToast(
        'امکان باز کردن پنجره چاپ در این مرورگر وجود ندارد؛ لطفاً از «دانلود PDF» استفاده کنید',
        'error'
      );
      return;
    }

    window.setTimeout(() => {
      window.removeEventListener('beforeprint', onBeforePrint);
      const elapsed = Date.now() - startedAt;
      if (!beforePrintFired && elapsed < 250) {
        const inIframe = (() => {
          try {
            return window.self !== window.top;
          } catch {
            return true;
          }
        })();
        showToast(
          inIframe
            ? 'چاپ مستقیم در محیط پیش‌نمایش مسدود است؛ برای چاپ از «دانلود PDF» استفاده کنید یا برنامه را در تب مستقل باز کنید'
            : 'پنجره چاپ مرورگر باز نشد؛ لطفاً از دکمه «دانلود PDF» برای چاپ استفاده کنید',
          'warning'
        );
      }
    }, 300);
  }, [showToast]);

  const handleNavigate = (page: PageId) => {
    if (!authUser) return;
    if (page === 'users' && authUser.role !== 'admin') return;
    setActivePage(page);
    setPreviewingBarnameh(null);
    if (page === 'list') {
      refreshBarnamehs(false);
    } else if (page === 'senders') {
      refreshSenders(false);
    } else if (page === 'drivers') {
      refreshDrivers(false);
    } else if (page === 'recivers') {
      refreshRecivers(false);
    } else if (page === 'users') {
      refreshUsers(false);
    }
  };

  const isAdmin = authUser?.role === 'admin';

  const navItems: Array<{
    id: PageId;
    label: string;
    mobileLabel: string;
    Icon: React.FC<{ className?: string }>;
    count?: number;
  }> = [
    {
      id: 'register',
      label: 'صدور بارنامه',
      mobileLabel: 'صدور',
      Icon: FilePlusIcon,
    },
    {
      id: 'list',
      label: 'آرشیو بارنامه‌ها',
      mobileLabel: 'بارنامه‌ها',
      Icon: ArchiveListIcon,
      count: barnamehs.length,
    },
    {
      id: 'senders',
      label: 'فرستندگان',
      mobileLabel: 'فرستندگان',
      Icon: SendersIcon,
      count: senders.length,
    },
    {
      id: 'recivers',
      label: 'گیرندگان',
      mobileLabel: 'گیرندگان',
      Icon: ReceiversIcon,
      count: recivers.length,
    },
    {
      id: 'drivers',
      label: 'رانندگان',
      mobileLabel: 'رانندگان',
      Icon: DriversIcon,
      count: drivers.length,
    },
    ...(isAdmin
      ? [
          {
            id: 'users' as PageId,
            label: 'کاربران',
            mobileLabel: 'کاربران',
            Icon: UsersIcon,
            count: users.length,
          },
        ]
      : []),
  ];

  return (
    <div className="print-app-shell h-dvh w-full overflow-hidden overscroll-none flex flex-col md:flex-row bg-[#F4F5F7] md:p-3.5 md:gap-3.5">
      {/* Mobile Fixed Brand Strip (always pinned at top) */}
      <header className="no-print md:hidden fixed top-0 inset-x-0 z-40 h-13 bg-white/95 backdrop-blur-sm border-b border-[#E5E7EB] px-4 flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-[#111827] text-white flex items-center justify-center shrink-0">
            <TruckIcon className="w-5.5" />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-bold text-[#111827] leading-tight truncate">
              تقوابار <span className="text-slate-400">ایرانیان</span>
            </div>
            <div className="font-num text-[10px] font-semibold text-slate-400 leading-tight">
              نسخه <span dir="ltr">{APP_VERSION}</span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <PWAInstallButton compact />
          {authUser && (
            <>
              <span className="font-num text-[11px] font-semibold text-slate-500">
                آخرین بارنامه {lastWaybillNumber}
              </span>
              <button
                type="button"
                onClick={handleLogout}
                title="خروج از سامانه"
                aria-label="خروج از سامانه"
                className="w-8 h-8 rounded-xl bg-[#F7F8FA] hover:bg-rose-50 text-slate-500 hover:text-rose-600 border border-[#E5E7EB] flex items-center justify-center transition-colors cursor-pointer"
              >
                <LogoutIcon className="w-4 h-4" />
              </button>
            </>
          )}
        </div>
      </header>

      {/* Desktop Right RTL Floating Sidebar */}
      <aside className="no-print hidden md:flex flex-col h-full bg-white border border-[#E5E7EB] rounded-2xl shadow-[0_2px_12px_rgba(17,24,39,0.035)] w-[256px] shrink-0 select-none p-3.5 justify-between gap-3">
        <div className="space-y-3 min-h-0 flex-1 flex flex-col">
          {/* Brand Header */}
          <div className="flex items-center gap-2.5 px-1 pb-1 border-b border-slate-100">
            <div className="w-9 h-9 rounded-xl bg-[#111827] text-white flex items-center justify-center shrink-0">
              <TruckIcon className="w-6" />
            </div>
            <div className="min-w-0">
              <div className="text-[17px] leading-tight tracking-tight truncate">
                <span className="font-bold text-[#111827]">تقوابار</span>{' '}
                <span className="font-bold text-slate-400">ایرانیان</span>
              </div>
              <div className="font-num text-[11px] font-medium text-slate-400 mt-0.5">
                سامانه یکپارچه بارنامه ·{' '}
                <span dir="ltr" className="font-semibold text-slate-500">
                  {APP_VERSION}
                </span>
              </div>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="flex-1 space-y-1 overflow-y-auto pt-1">
            {navItems.map(({ id, label, Icon, count }) => {
              const isActive = activePage === id && !previewingBarnameh;
              return (
                <button
                  key={id}
                  type="button"
                  aria-disabled={!authUser}
                  tabIndex={!authUser ? -1 : undefined}
                  onClick={() => handleNavigate(id)}
                  className={`w-full flex items-center justify-between gap-2.5 rounded-xl px-3 py-2.5 text-xs font-bold transition-colors whitespace-nowrap ${
                    !authUser
                      ? 'text-slate-300 cursor-not-allowed'
                      : isActive
                        ? 'bg-[#EEF2FF] text-[#1D4ED8] cursor-pointer'
                        : 'text-slate-600 hover:bg-[#F7F8FA] hover:text-[#111827] cursor-pointer'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon
                      className={`w-4.5 h-4.5 shrink-0 ${
                        isActive ? 'text-[#2563EB]' : 'text-slate-400'
                      }`}
                    />
                    <span className="truncate">{label}</span>
                  </span>
                  {typeof count === 'number' && (
                    <span
                      className={`font-num text-[11px] px-1.5 py-0.5 rounded-md font-semibold ${
                        isActive ? 'text-[#2563EB]' : 'text-slate-400'
                      }`}
                    >
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Sidebar Footer: PWA Install + Authenticated User + Date & Time */}
        <div className="space-y-2 shrink-0">
          <PWAInstallButton />
          {authUser && (
            <div className="rounded-xl bg-[#F7F8FA] border border-[#EAECEF] px-3 py-2 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-xs font-bold text-[#111827] truncate">
                  {authUser.fullName}
                </div>
                <div className="text-[11px] font-medium text-slate-400 truncate">
                  {authUser.role === 'admin' ? 'مدیر سامانه' : 'اپراتور'} ·{' '}
                  <span dir="ltr">@{authUser.username}</span>
                </div>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                title="خروج از حساب کاربری"
                className="h-8 px-2.5 rounded-lg bg-white hover:bg-rose-50 border border-[#E5E7EB] hover:border-rose-200 text-slate-600 hover:text-rose-600 text-[11px] font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
              >
                <LogoutIcon className="w-3.5 h-3.5" />
                <span>خروج</span>
              </button>
            </div>
          )}

          <div className="rounded-xl bg-[#F7F8FA] border border-[#EAECEF] px-3 py-2.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-slate-500 min-w-0">
              <ClockIcon className="w-4 h-4 text-[#2563EB] shrink-0" />
              <span className="font-num text-xs font-bold text-[#111827]">{clock.date}</span>
            </div>
            <span className="font-num text-xs font-bold text-[#2563EB] shrink-0">{clock.time}</span>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="print-main flex-1 min-w-0 min-h-0 h-full pt-13 md:pt-0 overflow-hidden">
        {!authUser ? (
          <div className="h-full w-full flex items-center justify-center">
            {authChecking && !isDeviceOffline && !serverUnreachable && (
              <div className="flex flex-col items-center gap-3 text-slate-500">
                <div className="w-10 h-10 rounded-2xl bg-[#111827] text-white flex items-center justify-center animate-pulse">
                  <TruckIcon className="w-6.5" />
                </div>
                <span className="text-xs font-bold">در حال بررسی نشست کاربری...</span>
              </div>
            )}
          </div>
        ) : previewingBarnameh ? (
          <BarnamehPreview
            data={previewingBarnameh}
            onBackToArchive={() => setPreviewingBarnameh(null)}
            onEditAgain={() => {
              setEditingBarnameh(previewingBarnameh);
              setPreviewingBarnameh(null);
              setActivePage('register');
            }}
            onPrint={handlePrint}
            showToast={showToast}
          />
        ) : (
          <>
            {activePage === 'register' && (
              <RegisterBarnamehPage
                senders={senders}
                drivers={drivers}
                recivers={recivers}
                insurancePolicies={insurancePolicies}
                settings={settings}
                lastWaybillNumber={lastWaybillNumber}
                editingBarnameh={editingBarnameh}
                onClearEditing={() => setEditingBarnameh(null)}
                onSettingsUpdated={(partial) =>
                  setSettings((prev) => ({ ...prev, ...partial }))
                }
                onInsurancePolicyAdded={(policy) =>
                  setInsurancePolicies((prev) => [...prev, policy])
                }
                onInsurancePolicyDeleted={(id) =>
                  setInsurancePolicies((prev) => prev.filter((p) => p.id !== id))
                }
                onSenderAutoAdded={(sender) =>
                  setSenders((prev) =>
                    prev.some((s) => s.id === sender.id) ? prev : [sender, ...prev]
                  )
                }
                onReciverAutoAdded={(reciver) =>
                  setRecivers((prev) =>
                    prev.some((r) => r.id === reciver.id) ? prev : [reciver, ...prev]
                  )
                }
                onDriverAutoAdded={(driver) =>
                  setDrivers((prev) =>
                    prev.some((d) => d.id === driver.id) ? prev : [driver, ...prev]
                  )
                }
                onBarnamehAdded={(b) => {
                  const next = [b, ...barnamehs];
                  setBarnamehs(next);
                  setLastWaybillNumber(computeLastWaybillFromList(next));
                }}
                onBarnamehUpdated={(b) => {
                  const next = barnamehs.map((item) => (item.id === b.id ? b : item));
                  setBarnamehs(next);
                  setLastWaybillNumber(computeLastWaybillFromList(next));
                }}
                onLastWaybillChanged={setLastWaybillNumber}
                onPrint={handlePrint}
                showToast={showToast}
              />
            )}

            {activePage === 'list' && (
              <ListBarnamehPage
                barnamehs={barnamehs}
                loading={loadingList}
                onRefresh={refreshBarnamehs}
                onEdit={(b) => {
                  setEditingBarnameh(b);
                  setActivePage('register');
                }}
                onPreview={(b) => setPreviewingBarnameh(b)}
                onCreateNew={() => {
                  setEditingBarnameh(null);
                  setActivePage('register');
                }}
                onDeleted={(id) => {
                  const next = barnamehs.filter((item) => item.id !== id);
                  setBarnamehs(next);
                  setLastWaybillNumber(computeLastWaybillFromList(next));
                }}
                showToast={showToast}
              />
            )}

            {activePage === 'senders' && (
              <SendersPage
                senders={senders}
                loading={loadingList}
                onRefresh={refreshSenders}
                onSenderSaved={(sender, isEdit) => {
                  if (isEdit) {
                    setSenders((prev) =>
                      prev.map((s) => (s.id === sender.id ? sender : s))
                    );
                  } else {
                    setSenders((prev) => [sender, ...prev]);
                  }
                }}
                onSenderDeleted={(id) =>
                  setSenders((prev) => prev.filter((s) => s.id !== id))
                }
                showToast={showToast}
              />
            )}

            {activePage === 'drivers' && (
              <DriversPage
                drivers={drivers}
                loading={loadingList}
                onRefresh={refreshDrivers}
                onDriverSaved={(driver, isEdit) => {
                  if (isEdit) {
                    setDrivers((prev) => prev.map((d) => (d.id === driver.id ? driver : d)));
                  } else {
                    setDrivers((prev) => [driver, ...prev]);
                  }
                }}
                onDriverDeleted={(id) =>
                  setDrivers((prev) => prev.filter((d) => d.id !== id))
                }
                showToast={showToast}
              />
            )}

            {activePage === 'recivers' && (
              <ReciversPage
                recivers={recivers}
                loading={loadingList}
                onRefresh={refreshRecivers}
                onReciverSaved={(reciver, isEdit) => {
                  if (isEdit) {
                    setRecivers((prev) =>
                      prev.map((r) => (r.id === reciver.id ? reciver : r))
                    );
                  } else {
                    setRecivers((prev) => [reciver, ...prev]);
                  }
                }}
                onReciverDeleted={(id) =>
                  setRecivers((prev) => prev.filter((r) => r.id !== id))
                }
                showToast={showToast}
              />
            )}

            {activePage === 'users' && authUser.role === 'admin' && (
              <UsersPage
                users={users}
                currentUserId={authUser.id}
                loading={loadingList}
                onRefresh={refreshUsers}
                onUserSaved={(savedUser, isEdit) => {
                  if (isEdit) {
                    setUsers((prev) =>
                      prev.map((u) => (u.id === savedUser.id ? savedUser : u))
                    );
                    if (savedUser.id === authUser.id) {
                      setAuthUser((prev) =>
                        prev
                          ? { ...prev, fullName: savedUser.fullName, username: savedUser.username }
                          : prev
                      );
                    }
                  } else {
                    setUsers((prev) => [savedUser, ...prev]);
                  }
                }}
                onUserDeleted={(id) =>
                  setUsers((prev) => prev.filter((u) => u.id !== id))
                }
                showToast={showToast}
              />
            )}
          </>
        )}
      </main>

      {/* Telegram-style Floating Bottom Navigation Capsule (Mobile only) */}
      {authUser && (
        <nav
          aria-label="منوی اصلی موبایل"
          className="no-print md:hidden fixed bottom-3 inset-x-2.5 z-30 pointer-events-none"
        >
          <div
            className={`pointer-events-auto mx-auto max-w-md rounded-full bg-[#111827]/95 backdrop-blur-md border border-white/10 shadow-[0_10px_30px_rgba(17,24,39,0.28)] p-1.5 grid gap-0.5 ${
              navItems.length === 6 ? 'grid-cols-6' : 'grid-cols-5'
            }`}
          >
            {navItems.map(({ id, mobileLabel, Icon }) => {
              const isActive = activePage === id && !previewingBarnameh;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleNavigate(id)}
                  className={`flex flex-col items-center justify-center gap-0.5 py-1.5 px-0.5 rounded-full transition-all duration-150 cursor-pointer whitespace-nowrap ${
                    isActive
                      ? 'bg-[#2563EB] text-white shadow-sm'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="text-[9.5px] sm:text-[10px] font-bold leading-none">
                    {mobileLabel}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>
      )}

      <ToastContainer
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />

      <OfflineScreen
        visible={isDeviceOffline || serverUnreachable}
        isDeviceOffline={isDeviceOffline}
        onRetry={handleRetryConnection}
      />

      {!authChecking && !authUser && !isDeviceOffline && !serverUnreachable && (
        <AuthDialog
          needsSetup={needsSetup}
          externalError={authNotice}
          onAuthenticated={(user, bootstrap) => {
            setAuthNotice('');
            setNeedsSetup(false);
            if (bootstrap) {
              bootstrappedRef.current = true;
              applyBootstrapData(bootstrap, user.role);
            }
            setAuthUser(user);
            showToast(`خوش آمدید، ${user.fullName}`, 'success');
          }}
        />
      )}
    </div>
  );
}
