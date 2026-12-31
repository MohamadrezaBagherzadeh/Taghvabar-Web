'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BarnamehData,
  DEFAULT_COMPANY_SUBTITLE,
  DEFAULT_COMPANY_TITLE,
  DEFAULT_CONTRACT_NUMBER,
  DEFAULT_INSURANCE_NAME,
  DriverVehicleData,
  InsurancePolicy,
  ReciverData,
  SenderData,
  SettingData,
  STATUS,
  ToastMode,
} from '@/types';
import {
  combineIranianPlate,
  formatInsuranceLabel,
  formatWithCommas,
  getJalaliDate,
  getTimeHHmm,
  isIranianPlateComplete,
  isIranianPlateEmpty,
  parseIranianPlate,
  PlateParts,
} from '@/lib/utils/formatters';
import { apiClient } from '@/lib/api/client';
import { BarnamehPreview } from './BarnamehPreview';
import { IranianPlateInput } from '@/components/ui/IranianPlateInput';
import {
  CheckIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  CloseIcon,
  DriversIcon,
  FilePlusIcon,
  MapPinIcon,
  PackageIcon,
  PlusIcon,
  RefreshIcon,
  SendersIcon,
  TrashIcon,
  WalletIcon,
} from '@/components/ui/Icons';

interface RegisterBarnamehPageProps {
  senders: SenderData[];
  drivers: DriverVehicleData[];
  recivers: ReciverData[];
  insurancePolicies: InsurancePolicy[];
  settings: SettingData;
  lastWaybillNumber: number;
  editingBarnameh: BarnamehData | null;
  onClearEditing: () => void;
  onSettingsUpdated: (settings: Partial<SettingData>) => void;
  onInsurancePolicyAdded: (policy: InsurancePolicy) => void;
  onInsurancePolicyDeleted: (id: number) => void;
  onSenderAutoAdded: (sender: SenderData) => void;
  onReciverAutoAdded: (reciver: ReciverData) => void;
  onDriverAutoAdded: (driver: DriverVehicleData) => void;
  onBarnamehAdded: (barnameh: BarnamehData) => void;
  onBarnamehUpdated: (barnameh: BarnamehData) => void;
  onLastWaybillChanged: (lastNum: number) => void;
  onPrint: () => void;
  showToast: (msg: string, mode: ToastMode) => void;
}

const PACKAGING_OPTIONS = ['کارتن', 'طبق فاکتور', 'فله', 'کیسه', 'پالت', 'سایر'];
const VEHICLE_USAGE_OPTIONS = ['باری', 'مسقف فلزی'];

interface FormState {
  id: number;
  waybill_number: string;
  insurance_name: string;
  contract_number: string;
  date: string;
  time: string;
  phone_1: string;
  phone_2: string;
  phone_3: string;
  company_title: string;
  company_subtitle: string;

  sender_name: string;
  sender_phone: string;
  sender_id: string;
  sender_postal_code: string;
  sender_address: string;

  reciver_name: string;
  reciver_phone: string;
  reciver_id: string;
  reciver_postal_code: string;
  reciver_address: string;

  driver_name: string;
  driver_phone: string;
  driver_id: string;
  driver_smart_number: string;
  driver_license_number: string;
  driver_vehicle_type: string;
  driver_vehicle_usage: string;
  driver_plate: PlateParts;
  driver_vehicle_smart_number: string;

  cargo_type: string;
  cargo_packaging_type: string;
  cargo_quantity: string;
  cargo_weight: string;
  cargo_description: string;

  payment_base_amount: string;
  payment_advance_payment: string;
  payment_cargo_value: string;
  payment_city_charge: string;
  payment_insurance_fee: string;
  payment_storage_fee: string;
  payment_total_payment: string;
  payment_traffic: string;
}

function parseNumericAmount(value: string): number {
  const normalized = value
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[^0-9]/g, '');
  return normalized ? parseInt(normalized, 10) : 0;
}

function buildEmptyForm(
  settings: SettingData,
  lastWaybill: number,
  policies: InsurancePolicy[] = []
): FormState {
  const defaultPolicy =
    policies.find((p) => p.contract_number === settings.contract_number) || policies[0];
  return {
    id: 0,
    waybill_number: String(lastWaybill + 1),
    insurance_name: defaultPolicy?.insurance_name || DEFAULT_INSURANCE_NAME,
    contract_number:
      defaultPolicy?.contract_number || settings.contract_number || DEFAULT_CONTRACT_NUMBER,
    date: getJalaliDate(),
    time: getTimeHHmm(),
    phone_1: settings.phone_1 || '',
    phone_2: settings.phone_2 || '',
    phone_3: settings.phone_3 || '',
    company_title: settings.company_title || DEFAULT_COMPANY_TITLE,
    company_subtitle:
      settings.company_subtitle !== undefined
        ? settings.company_subtitle
        : DEFAULT_COMPANY_SUBTITLE,

    sender_name: '',
    sender_phone: '',
    sender_id: '',
    sender_postal_code: '',
    sender_address: '',

    reciver_name: '',
    reciver_phone: '',
    reciver_id: '',
    reciver_postal_code: '',
    reciver_address: '',

    driver_name: '',
    driver_phone: '',
    driver_id: '',
    driver_smart_number: '',
    driver_license_number: '',
    driver_vehicle_type: '',
    driver_vehicle_usage: VEHICLE_USAGE_OPTIONS[0],
    driver_plate: parseIranianPlate(''),
    driver_vehicle_smart_number: '',

    cargo_type: '',
    cargo_packaging_type: PACKAGING_OPTIONS[0],
    cargo_quantity: '',
    cargo_weight: '',
    cargo_description: '',

    payment_base_amount: '',
    payment_advance_payment: '',
    payment_cargo_value: '',
    payment_city_charge: '',
    payment_insurance_fee: '',
    payment_storage_fee: '',
    payment_total_payment: '',
    payment_traffic: '',
  };
}

function barnamehToForm(b: BarnamehData): FormState {
  return {
    id: b.id,
    waybill_number: b.base.waybill_number,
    insurance_name: b.base.insurance_name || DEFAULT_INSURANCE_NAME,
    contract_number: b.base.contract_number,
    date: b.base.date,
    time: b.base.time,
    phone_1: b.base.phone_1,
    phone_2: b.base.phone_2,
    phone_3: b.base.phone_3,
    company_title: b.base.company_title || DEFAULT_COMPANY_TITLE,
    company_subtitle:
      b.base.company_subtitle !== undefined
        ? b.base.company_subtitle
        : DEFAULT_COMPANY_SUBTITLE,

    sender_name: b.sender.name,
    sender_phone: b.sender.phone,
    sender_id: b.sender.codemeli,
    sender_postal_code: b.sender.postal_code,
    sender_address: b.sender.address,

    reciver_name: b.reciver.name,
    reciver_phone: b.reciver.phone,
    reciver_id: b.reciver.codemeli,
    reciver_postal_code: b.reciver.postal_code,
    reciver_address: b.reciver.address,

    driver_name: b.driver_vehicle.name,
    driver_phone: b.driver_vehicle.phone,
    driver_id: b.driver_vehicle.codemeli,
    driver_smart_number: b.driver_vehicle.driver_smart_number,
    driver_license_number: b.driver_vehicle.license_number,
    driver_vehicle_type: b.driver_vehicle.vehicle_type,
    driver_vehicle_usage: b.driver_vehicle.vehicle_usage || VEHICLE_USAGE_OPTIONS[0],
    driver_plate: parseIranianPlate(b.driver_vehicle.plate_number),
    driver_vehicle_smart_number: b.driver_vehicle.vehicle_smart_number,

    cargo_type: b.cargo.cargo_type,
    cargo_packaging_type: b.cargo.packaging_type || PACKAGING_OPTIONS[0],
    cargo_quantity: b.cargo.quantity,
    cargo_weight: b.cargo.weight,
    cargo_description: b.cargo.description,

    payment_base_amount: formatWithCommas(b.payment.base_amount),
    payment_advance_payment: formatWithCommas(b.payment.advance_payment),
    payment_cargo_value: formatWithCommas(b.payment.cargo_value),
    payment_city_charge: formatWithCommas(b.payment.city_charge),
    payment_insurance_fee: formatWithCommas(b.payment.insurance_fee),
    payment_storage_fee: formatWithCommas(b.payment.storage_fee),
    payment_total_payment: formatWithCommas(b.payment.total_payment),
    payment_traffic: formatWithCommas(b.payment.traffic),
  };
}

function formToBarnameh(form: FormState): BarnamehData {
  return {
    id: form.id,
    base: {
      waybill_number: form.waybill_number,
      insurance_name: form.insurance_name || DEFAULT_INSURANCE_NAME,
      contract_number: form.contract_number,
      date: form.date,
      time: form.time,
      phone_1: form.phone_1,
      phone_2: form.phone_2,
      phone_3: form.phone_3,
      company_title: form.company_title,
      company_subtitle: form.company_subtitle,
    },
    sender: {
      id: 0,
      name: form.sender_name,
      codemeli: form.sender_id,
      phone: form.sender_phone,
      postal_code: form.sender_postal_code,
      address: form.sender_address,
    },
    reciver: {
      id: 0,
      name: form.reciver_name,
      codemeli: form.reciver_id,
      phone: form.reciver_phone,
      postal_code: form.reciver_postal_code,
      address: form.reciver_address,
    },
    driver_vehicle: {
      id: 0,
      name: form.driver_name,
      license_number: form.driver_license_number,
      driver_smart_number: form.driver_smart_number,
      codemeli: form.driver_id,
      phone: form.driver_phone,
      vehicle_type: form.driver_vehicle_type,
      vehicle_usage: form.driver_vehicle_usage,
      plate_number: combineIranianPlate(form.driver_plate),
      vehicle_smart_number: form.driver_vehicle_smart_number,
    },
    cargo: {
      cargo_type: form.cargo_type,
      packaging_type: form.cargo_packaging_type,
      quantity: form.cargo_quantity,
      weight: form.cargo_weight,
      description: form.cargo_description,
    },
    payment: {
      advance_payment: form.payment_advance_payment,
      base_amount: form.payment_base_amount,
      city_charge: form.payment_city_charge,
      cargo_value: form.payment_cargo_value,
      storage_fee: form.payment_storage_fee,
      insurance_fee: form.payment_insurance_fee,
      total_payment: form.payment_total_payment,
      traffic: form.payment_traffic,
    },
  };
}

const inputClass =
  'w-full h-10 rounded-xl border border-[#E5E7EB] bg-[#F7F8FA] px-3 text-sm font-medium text-[#111827] placeholder:text-slate-400 transition-colors focus:bg-white focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15 focus:outline-none';
const labelClass = 'block text-[11px] font-semibold text-slate-500 mb-1.5';
const sectionCardClass = 'bg-white border border-[#E5E7EB] rounded-2xl p-4 md:p-5 space-y-4';
const sectionHeaderClass =
  'flex items-center justify-between gap-2 pb-3 border-b border-slate-100';

export const RegisterBarnamehPage: React.FC<RegisterBarnamehPageProps> = ({
  senders,
  drivers,
  recivers,
  insurancePolicies,
  settings,
  lastWaybillNumber,
  editingBarnameh,
  onClearEditing,
  onSettingsUpdated,
  onInsurancePolicyAdded,
  onInsurancePolicyDeleted,
  onSenderAutoAdded,
  onReciverAutoAdded,
  onDriverAutoAdded,
  onBarnamehAdded,
  onBarnamehUpdated,
  onLastWaybillChanged,
  onPrint,
  showToast,
}) => {
  const [mode, setMode] = useState<'new' | 'edit'>('new');
  const [view, setView] = useState<'form' | 'preview'>('form');
  const [baseOpen, setBaseOpen] = useState<boolean>(true);
  const [form, setForm] = useState<FormState>(() =>
    buildEmptyForm(settings, lastWaybillNumber, insurancePolicies)
  );
  const [previewData, setPreviewData] = useState<BarnamehData | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [showInsuranceMenu, setShowInsuranceMenu] = useState(false);
  const [showInsuranceModal, setShowInsuranceModal] = useState(false);
  const [newInsuranceName, setNewInsuranceName] = useState('');
  const [newContractNumber, setNewContractNumber] = useState('');
  const [savingPolicy, setSavingPolicy] = useState(false);
  const [deletingPolicyId, setDeletingPolicyId] = useState<number | null>(null);

  const [showSenderSug, setShowSenderSug] = useState(false);
  const [showReciverSug, setShowReciverSug] = useState(false);
  const [showDriverSug, setShowDriverSug] = useState(false);
  const insuranceBoxRef = useRef<HTMLDivElement>(null);
  const senderBoxRef = useRef<HTMLDivElement>(null);
  const reciverBoxRef = useRef<HTMLDivElement>(null);
  const driverBoxRef = useRef<HTMLDivElement>(null);
  const titleDirtyRef = useRef(false);
  const subtitleDirtyRef = useRef(false);

  useEffect(() => {
    if (editingBarnameh) {
      titleDirtyRef.current = false;
      subtitleDirtyRef.current = false;
      setMode('edit');
      setView('form');
      setForm(barnamehToForm(editingBarnameh));
    }
  }, [editingBarnameh]);

  useEffect(() => {
    if (mode === 'new' && !editingBarnameh) {
      const matchedPolicy =
        insurancePolicies.find((p) => p.contract_number === settings.contract_number) ||
        insurancePolicies[0];
      setForm((prev) => ({
        ...prev,
        waybill_number: String(lastWaybillNumber + 1),
        insurance_name:
          prev.insurance_name || matchedPolicy?.insurance_name || DEFAULT_INSURANCE_NAME,
        contract_number:
          prev.contract_number ||
          matchedPolicy?.contract_number ||
          settings.contract_number ||
          DEFAULT_CONTRACT_NUMBER,
        phone_1: prev.phone_1 || settings.phone_1,
        phone_2: prev.phone_2 || settings.phone_2,
        phone_3: prev.phone_3 || settings.phone_3,
        company_title: titleDirtyRef.current
          ? prev.company_title
          : settings.company_title || DEFAULT_COMPANY_TITLE,
        company_subtitle: subtitleDirtyRef.current
          ? prev.company_subtitle
          : settings.company_subtitle !== undefined
            ? settings.company_subtitle
            : DEFAULT_COMPANY_SUBTITLE,
      }));
    }
  }, [lastWaybillNumber, settings, insurancePolicies, mode, editingBarnameh]);

  useEffect(() => {
    const interval = setInterval(() => {
      if (mode === 'new') {
        const d = getJalaliDate();
        const t = getTimeHHmm();
        setForm((prev) =>
          prev.date !== d || prev.time !== t ? { ...prev, date: d, time: t } : prev
        );
      }
    }, 30000);
    return () => clearInterval(interval);
  }, [mode]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (insuranceBoxRef.current && !insuranceBoxRef.current.contains(e.target as Node)) {
        setShowInsuranceMenu(false);
      }
      if (senderBoxRef.current && !senderBoxRef.current.contains(e.target as Node)) {
        setShowSenderSug(false);
      }
      if (reciverBoxRef.current && !reciverBoxRef.current.contains(e.target as Node)) {
        setShowReciverSug(false);
      }
      if (driverBoxRef.current && !driverBoxRef.current.contains(e.target as Node)) {
        setShowDriverSug(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowInsuranceMenu(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const senderMatches = useMemo(() => {
    const q = form.sender_name.trim();
    if (!q) return senders;
    return senders.filter((s) => s.name.includes(q) || s.phone.includes(q));
  }, [senders, form.sender_name]);

  const reciverMatches = useMemo(() => {
    const q = form.reciver_name.trim();
    if (!q) return recivers;
    return recivers.filter((r) => r.name.includes(q) || r.phone.includes(q));
  }, [recivers, form.reciver_name]);

  const driverMatches = useMemo(() => {
    const q = form.driver_name.trim();
    if (!q) return drivers;
    return drivers.filter((d) => d.name.includes(q) || d.phone.includes(q));
  }, [drivers, form.driver_name]);

  const calculatedSum = useMemo(() => {
    return (
      parseNumericAmount(form.payment_base_amount) +
      parseNumericAmount(form.payment_city_charge) +
      parseNumericAmount(form.payment_insurance_fee) +
      parseNumericAmount(form.payment_storage_fee) +
      parseNumericAmount(form.payment_traffic)
    );
  }, [
    form.payment_base_amount,
    form.payment_city_charge,
    form.payment_insurance_fee,
    form.payment_storage_fee,
    form.payment_traffic,
  ]);

  const handleSelectSender = (s: SenderData) => {
    setForm((prev) => ({
      ...prev,
      sender_name: s.name,
      sender_id: s.codemeli,
      sender_phone: s.phone,
      sender_postal_code: s.postal_code,
      sender_address: s.address,
    }));
    setShowSenderSug(false);
  };

  const handleSelectReciver = (r: ReciverData) => {
    setForm((prev) => ({
      ...prev,
      reciver_name: r.name,
      reciver_id: r.codemeli,
      reciver_phone: r.phone,
      reciver_postal_code: r.postal_code,
      reciver_address: r.address,
    }));
    setShowReciverSug(false);
  };

  const handleSelectDriver = (d: DriverVehicleData) => {
    setForm((prev) => ({
      ...prev,
      driver_name: d.name,
      driver_license_number: d.license_number,
      driver_smart_number: d.driver_smart_number,
      driver_id: d.codemeli,
      driver_phone: d.phone,
      driver_vehicle_type: d.vehicle_type,
      driver_vehicle_usage: d.vehicle_usage || VEHICLE_USAGE_OPTIONS[0],
      driver_plate: parseIranianPlate(d.plate_number),
      driver_vehicle_smart_number: d.vehicle_smart_number,
    }));
    setShowDriverSug(false);
  };

  const handleReset = async () => {
    titleDirtyRef.current = false;
    subtitleDirtyRef.current = false;
    setMode('new');
    setView('form');
    onClearEditing();
    let latest = lastWaybillNumber;
    try {
      latest = await apiClient.getLastWaybillNumber();
      onLastWaybillChanged(latest);
    } catch {
      // fallback to local lastWaybillNumber
    }
    setForm(buildEmptyForm(settings, latest, insurancePolicies));
  };

  const policyKey = (name: string, contract: string) =>
    `${(name || DEFAULT_INSURANCE_NAME).trim()}||${(contract || '').trim()}`;

  const selectedPolicyValue = useMemo(
    () => policyKey(form.insurance_name, form.contract_number),
    [form.insurance_name, form.contract_number]
  );

  const hasSelectedPolicyInList = useMemo(
    () =>
      insurancePolicies.some(
        (p) => policyKey(p.insurance_name, p.contract_number) === selectedPolicyValue
      ),
    [insurancePolicies, selectedPolicyValue]
  );

  const handleSelectInsurancePolicy = (val: string) => {
    const matched = insurancePolicies.find(
      (p) => policyKey(p.insurance_name, p.contract_number) === val
    );
    if (matched) {
      setForm((prev) => ({
        ...prev,
        insurance_name: matched.insurance_name,
        contract_number: matched.contract_number,
      }));
    } else {
      const [name, contract] = val.split('||');
      setForm((prev) => ({
        ...prev,
        insurance_name: name || DEFAULT_INSURANCE_NAME,
        contract_number: contract || '',
      }));
    }
  };

  const handleAddInsurancePolicy = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const cleanName = newInsuranceName.trim();
    const cleanContract = newContractNumber.trim();
    if (cleanName.length < 2) {
      showToast('نام شرکت بیمه را وارد کنید', 'error');
      return;
    }
    if (!cleanContract) {
      showToast('شماره قرارداد را وارد کنید', 'error');
      return;
    }
    setSavingPolicy(true);
    try {
      const created = await apiClient.addInsurancePolicy({
        insurance_name: cleanName,
        contract_number: cleanContract,
      });
      onInsurancePolicyAdded(created);
      setForm((prev) => ({
        ...prev,
        insurance_name: created.insurance_name,
        contract_number: created.contract_number,
      }));
      setNewInsuranceName('');
      setNewContractNumber('');
      setShowInsuranceModal(false);
      showToast('بیمه و شماره قرارداد جدید اضافه شد', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'خطا در ثبت بیمه جدید', 'error');
    } finally {
      setSavingPolicy(false);
    }
  };

  const handleDeleteInsurancePolicy = async (policy: InsurancePolicy) => {
    if (insurancePolicies.length <= 1) {
      showToast('حداقل یک مورد بیمه باید در لیست باقی بماند', 'warning');
      return;
    }
    setDeletingPolicyId(policy.id);
    try {
      await apiClient.deleteInsurancePolicy(policy.id);
      onInsurancePolicyDeleted(policy.id);
      if (
        policyKey(policy.insurance_name, policy.contract_number) === selectedPolicyValue
      ) {
        const fallback = insurancePolicies.find((p) => p.id !== policy.id);
        if (fallback) {
          setForm((prev) => ({
            ...prev,
            insurance_name: fallback.insurance_name,
            contract_number: fallback.contract_number,
          }));
        }
      }
      showToast('مورد بیمه حذف شد', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'خطا در حذف بیمه', 'error');
    } finally {
      setDeletingPolicyId(null);
    }
  };

  const persistBaseSettings = async () => {
    const updated: Partial<SettingData> = {
      phone_1: form.phone_1,
      phone_2: form.phone_2,
      phone_3: form.phone_3,
      company_title: form.company_title,
      company_subtitle: form.company_subtitle,
      contract_number: form.contract_number,
    };
    onSettingsUpdated(updated);
    try {
      await apiClient.saveSettings(updated);
    } catch {
      // non-fatal
    }
  };

  const handleSubmitNew = async () => {
    if (!form.waybill_number.trim()) {
      showToast('شماره بارنامه را وارد کنید', 'error');
      return;
    }
    if (!isIranianPlateEmpty(form.driver_plate) && !isIranianPlateComplete(form.driver_plate)) {
      showToast('لطفا شماره پلاک را به‌صورت کامل وارد کنید', 'error');
      return;
    }

    setSubmitting(true);
    try {
      await persistBaseSettings();
      const barnameh = formToBarnameh(form);
      const { id: _ignored, ...payload } = barnameh;
      const res = await apiClient.addBarnameh(payload);

      if (res.status === STATUS.BARNAMEH_EXIST) {
        showToast('این شماره بارنامه قبلا ثبت شده', 'warning');
        return;
      }

      if (res.status === STATUS.ADD_BARNAMEH_SUCCESS && res.id) {
        const saved: BarnamehData = { ...barnameh, id: res.id };
        setForm((prev) => ({ ...prev, id: res.id! }));
        setPreviewData(saved);
        setMode('edit');
        setView('preview');
        onBarnamehAdded(saved);

        if (res.addedSender) onSenderAutoAdded(res.addedSender);
        if (res.addedReciver) onReciverAutoAdded(res.addedReciver);
        if (res.addedDriver) onDriverAutoAdded(res.addedDriver);

        const num = parseInt(form.waybill_number, 10);
        if (!Number.isNaN(num) && num > lastWaybillNumber) {
          onLastWaybillChanged(num);
        }

        const autoCount = [res.addedSender, res.addedReciver, res.addedDriver].filter(
          Boolean
        ).length;
        showToast(
          autoCount > 0
            ? 'بارنامه ثبت شد و اطلاعات جدید به لیست‌ها اضافه گردید'
            : 'بارنامه جدید با موفقیت ثبت شد',
          'success'
        );
      } else {
        showToast('خطا در ثبت بارنامه', 'error');
      }
    } catch {
      showToast('خطا در برقراری ارتباط با سرور', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateExisting = async () => {
    if (!form.waybill_number.trim()) {
      showToast('شماره بارنامه را وارد کنید', 'error');
      return;
    }
    if (!isIranianPlateEmpty(form.driver_plate) && !isIranianPlateComplete(form.driver_plate)) {
      showToast('لطفا شماره پلاک را به‌صورت کامل وارد کنید', 'error');
      return;
    }

    setSubmitting(true);
    try {
      await persistBaseSettings();
      const barnameh = formToBarnameh(form);
      const res = await apiClient.updateBarnameh(barnameh);

      if (res.status === STATUS.BARNAMEH_EXIST) {
        showToast('این شماره بارنامه قبلا ثبت شده', 'warning');
        return;
      }

      if (res.status === STATUS.UPDATE_BARNAMEH_SUCCESS) {
        const updated: BarnamehData = { ...barnameh, id: res.id ?? barnameh.id };
        setPreviewData(updated);
        setView('preview');
        onBarnamehUpdated(updated);
        showToast('با موفقیت ویرایش شد', 'success');
      } else {
        showToast('خطا در ویرایش بارنامه', 'error');
      }
    } catch {
      showToast('خطا در برقراری ارتباط با سرور', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleApplyCalculatedTotal = () => {
    setForm((prev) => ({
      ...prev,
      payment_total_payment: formatWithCommas(String(calculatedSum)),
    }));
  };

  const updatePaymentField = (key: keyof FormState, val: string) => {
    setForm((prev) => ({ ...prev, [key]: formatWithCommas(val) }));
  };

  if (view === 'preview' && previewData) {
    return (
      <BarnamehPreview
        data={previewData}
        onEditAgain={() => setView('form')}
        onPrint={onPrint}
        showToast={showToast}
      />
    );
  }

  return (
    <div className="h-full overflow-y-auto overscroll-y-none bg-[#F4F5F7] p-4 pb-36 md:p-1.5 md:pb-6">
      <div className="max-w-[1160px] mx-auto space-y-4">
        {/* Header & Primary Action Pair */}
        <div className="md:bg-white md:border md:border-[#E5E7EB] md:rounded-2xl md:px-5 md:py-3.5 md:shadow-[0_2px_10px_rgba(17,24,39,0.03)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-lg sm:text-xl font-bold text-[#111827] tracking-tight">
              {mode === 'edit' ? `ویرایش بارنامه ${form.waybill_number}` : 'صدور بارنامه جدید'}
            </h1>
            <p className="mt-0.5 text-xs text-slate-500">
              آخرین بارنامه ثبت‌شده:{' '}
              <span className="font-num font-bold text-[#111827]">{lastWaybillNumber}</span>
            </p>
          </div>

          <button
            type="button"
            onClick={handleReset}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#93C5FD] bg-[#EFF6FF] hover:bg-[#DBEAFE] px-4 py-2.5 sm:py-2 text-xs font-bold text-[#1D4ED8] transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
          >
            <RefreshIcon className="w-4 h-4 text-[#2563EB]" />
            <span>ایجاد بارنامه جدید</span>
          </button>
        </div>

        {/* Collapsible Card 1: اطلاعات پایه بارنامه */}
        <section className="bg-white border border-[#E5E7EB] rounded-2xl">
          <button
            type="button"
            onClick={() => {
              setShowInsuranceMenu(false);
              setBaseOpen((v) => !v);
            }}
            className={`w-full px-4 md:px-5 py-3.5 flex items-center justify-between gap-3 text-right hover:bg-[#F7F8FA]/60 transition-colors cursor-pointer ${
              baseOpen ? 'rounded-t-2xl' : 'rounded-2xl'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-8 h-8 rounded-xl bg-[#EEF2FF] text-[#2563EB] flex items-center justify-center shrink-0">
                <FilePlusIcon className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <h2 className="text-sm font-bold text-[#111827]">اطلاعات پایه بارنامه</h2>
                {!baseOpen && (
                  <p className="font-num text-[11px] text-slate-500 truncate mt-0.5">
                    شماره {form.waybill_number || '---'} · {form.date || '---'} ·{' '}
                    {form.time || '--:--'}
                  </p>
                )}
              </div>
            </div>
            <span className="w-7 h-7 rounded-lg bg-[#F7F8FA] text-slate-500 flex items-center justify-center shrink-0">
              {baseOpen ? (
                <ChevronUpIcon className="w-4 h-4" />
              ) : (
                <ChevronDownIcon className="w-4 h-4" />
              )}
            </span>
          </button>

          {baseOpen && (
            <div className="px-4 md:px-5 pb-4 md:pb-5 pt-2 border-t border-slate-100 space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div>
                  <label className={labelClass}>شماره بارنامه</label>
                  <input
                    type="text"
                    value={form.waybill_number}
                    onChange={(e) => setForm({ ...form, waybill_number: e.target.value })}
                    className={`${inputClass} font-num font-bold`}
                  />
                </div>
                <div>
                  <label className={labelClass}>تاریخ صدور</label>
                  <input
                    type="text"
                    value={form.date}
                    onChange={(e) => setForm({ ...form, date: e.target.value })}
                    className={`${inputClass} font-num`}
                  />
                </div>
                <div>
                  <label className={labelClass}>ساعت</label>
                  <input
                    type="text"
                    value={form.time}
                    onChange={(e) => setForm({ ...form, time: e.target.value })}
                    className={`${inputClass} font-num`}
                  />
                </div>
              </div>

              <div ref={insuranceBoxRef} className="relative min-w-0">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                  <label className="block text-[11px] font-semibold text-slate-500">
                    بیمه و شماره قرارداد
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setShowInsuranceMenu(false);
                      setShowInsuranceModal(true);
                    }}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-[#2563EB] hover:text-[#1D4ED8] cursor-pointer whitespace-nowrap"
                  >
                    <PlusIcon className="w-3.5 h-3.5" />
                    <span>افزودن / مدیریت بیمه</span>
                  </button>
                </div>

                <button
                  type="button"
                  aria-haspopup="listbox"
                  aria-expanded={showInsuranceMenu}
                  onClick={() => setShowInsuranceMenu((v) => !v)}
                  className={`w-full min-h-9.5 rounded-xl border px-3 py-2 text-right text-sm font-medium text-[#111827] transition-colors flex items-center justify-between gap-2 cursor-pointer focus:outline-none ${
                    showInsuranceMenu
                      ? 'bg-white border-[#2563EB] ring-2 ring-[#2563EB]/15'
                      : 'bg-[#F7F8FA] border-[#E5E7EB] hover:border-slate-300'
                  }`}
                >
                  <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 min-w-0 flex-1 font-num leading-6">
                    <span className="max-w-full break-words">
                      {formatInsuranceLabel(form.insurance_name)}
                    </span>
                    <span className="text-slate-400 hidden sm:inline">—</span>
                    <span className="max-w-full break-words text-slate-600">
                      شماره قرارداد {form.contract_number?.trim() || '---'}
                    </span>
                  </div>
                  <ChevronDownIcon
                    className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${
                      showInsuranceMenu ? 'rotate-180 text-[#2563EB]' : ''
                    }`}
                  />
                </button>

                {showInsuranceMenu && (
                  <div
                    role="listbox"
                    aria-label="انتخاب بیمه و شماره قرارداد"
                    className="absolute z-30 inset-x-0 mt-1.5 max-h-60 overflow-y-auto rounded-xl border border-[#E5E7EB] bg-white shadow-lg p-1.5 space-y-1"
                  >
                    {!hasSelectedPolicyInList &&
                      (form.insurance_name || form.contract_number) && (
                        <button
                          type="button"
                          role="option"
                          aria-selected="true"
                          onClick={() => {
                            handleSelectInsurancePolicy(selectedPolicyValue);
                            setShowInsuranceMenu(false);
                          }}
                          className="w-full rounded-lg px-2.5 py-2 text-right text-xs font-medium bg-[#EEF2FF] text-[#1D4ED8] flex items-center justify-between gap-2 cursor-pointer"
                        >
                          <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 min-w-0 flex-1 font-num leading-5">
                            <span className="max-w-full break-words font-semibold">
                              {formatInsuranceLabel(form.insurance_name)}
                            </span>
                            <span className="text-[#93C5FD] hidden sm:inline">—</span>
                            <span className="max-w-full break-words">
                              شماره قرارداد {form.contract_number?.trim() || '---'}
                            </span>
                          </div>
                          <CheckIcon className="w-4 h-4 text-[#2563EB] shrink-0" />
                        </button>
                      )}
                    {insurancePolicies.map((policy) => {
                      const key = policyKey(policy.insurance_name, policy.contract_number);
                      const isSelected = key === selectedPolicyValue;
                      return (
                        <button
                          key={policy.id}
                          type="button"
                          role="option"
                          aria-selected={isSelected}
                          onClick={() => {
                            handleSelectInsurancePolicy(key);
                            setShowInsuranceMenu(false);
                          }}
                          className={`w-full rounded-lg px-2.5 py-2 text-right text-xs font-medium flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                            isSelected
                              ? 'bg-[#EEF2FF] text-[#1D4ED8]'
                              : 'text-[#111827] hover:bg-[#F7F8FA]'
                          }`}
                        >
                          <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 min-w-0 flex-1 font-num leading-5">
                            <span className="max-w-full break-words font-semibold">
                              {formatInsuranceLabel(policy.insurance_name)}
                            </span>
                            <span
                              className={`hidden sm:inline ${
                                isSelected ? 'text-[#93C5FD]' : 'text-slate-300'
                              }`}
                            >
                              —
                            </span>
                            <span
                              className={`max-w-full break-words ${
                                isSelected ? 'text-[#1D4ED8]' : 'text-slate-600'
                              }`}
                            >
                              شماره قرارداد {policy.contract_number?.trim() || '---'}
                            </span>
                          </div>
                          {isSelected && (
                            <CheckIcon className="w-4 h-4 text-[#2563EB] shrink-0" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div>
                  <label className={labelClass}>تلفن ۱ موسسه</label>
                  <input
                    type="text"
                    value={form.phone_1}
                    onChange={(e) => setForm({ ...form, phone_1: e.target.value })}
                    className={`${inputClass} font-num`}
                  />
                </div>
                <div>
                  <label className={labelClass}>تلفن ۲ موسسه</label>
                  <input
                    type="text"
                    value={form.phone_2}
                    onChange={(e) => setForm({ ...form, phone_2: e.target.value })}
                    className={`${inputClass} font-num`}
                  />
                </div>
                <div>
                  <label className={labelClass}>تلفن ۳ موسسه</label>
                  <input
                    type="text"
                    value={form.phone_3}
                    onChange={(e) => setForm({ ...form, phone_3: e.target.value })}
                    className={`${inputClass} font-num`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className={labelClass}>عنوان اصلی بالای بارنامه</label>
                  <input
                    type="text"
                    maxLength={120}
                    value={form.company_title}
                    onChange={(e) => {
                      titleDirtyRef.current = true;
                      setForm({ ...form, company_title: e.target.value });
                    }}
                    placeholder={DEFAULT_COMPANY_TITLE}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>متن زیر عنوان بالای بارنامه</label>
                  <input
                    type="text"
                    maxLength={180}
                    value={form.company_subtitle}
                    onChange={(e) => {
                      subtitleDirtyRef.current = true;
                      setForm({ ...form, company_subtitle: e.target.value });
                    }}
                    placeholder={DEFAULT_COMPANY_SUBTITLE}
                    className={inputClass}
                  />
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Form Sections */}
        <div className="space-y-4">
          {/* Sender & Receiver */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Sender */}
            <section className={sectionCardClass}>
              <div className={sectionHeaderClass}>
                <div className="flex items-center gap-2.5">
                  <span className="w-7.5 h-7.5 rounded-xl bg-[#EEF2FF] text-[#2563EB] flex items-center justify-center shrink-0">
                    <SendersIcon className="w-4 h-4" />
                  </span>
                  <h2 className="text-sm font-bold text-[#111827]">مشخصات فرستنده</h2>
                </div>
                <span className="text-[11px] font-medium text-slate-400">
                  انتخاب سریع از آرشیو
                </span>
              </div>

              <div className="relative" ref={senderBoxRef}>
                <label className={labelClass}>نام فرستنده / شرکت</label>
                <input
                  type="text"
                  value={form.sender_name}
                  onFocus={() => setShowSenderSug(true)}
                  onChange={(e) => {
                    setForm({ ...form, sender_name: e.target.value });
                    setShowSenderSug(true);
                  }}
                  placeholder="نام فرستنده را تایپ یا انتخاب کنید..."
                  className={inputClass}
                />
                {showSenderSug && senderMatches.length > 0 && (
                  <div className="absolute z-20 left-0 right-0 mt-1 max-h-52 overflow-y-auto rounded-xl border border-[#E5E7EB] bg-white shadow-lg">
                    {senderMatches.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => handleSelectSender(s)}
                        className="w-full text-right px-3 py-2 text-xs hover:bg-[#EEF2FF] flex flex-col gap-0.5 border-b border-slate-100 last:border-0 cursor-pointer transition-colors"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-[#111827] truncate">{s.name}</span>
                          <span className="font-num text-slate-500 shrink-0">{s.phone}</span>
                        </div>
                        {s.address && (
                          <span className="text-[11px] text-slate-400 truncate">{s.address}</span>
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className={labelClass}>تلفن</label>
                  <input
                    type="text"
                    value={form.sender_phone}
                    onChange={(e) => setForm({ ...form, sender_phone: e.target.value })}
                    className={`${inputClass} font-num`}
                  />
                </div>
                <div>
                  <label className={labelClass}>کدملی / شناسه</label>
                  <input
                    type="text"
                    value={form.sender_id}
                    onChange={(e) => setForm({ ...form, sender_id: e.target.value })}
                    className={`${inputClass} font-num`}
                  />
                </div>
              </div>

              <div>
                <label className={labelClass}>کد پستی</label>
                <input
                  type="text"
                  value={form.sender_postal_code}
                  onChange={(e) => setForm({ ...form, sender_postal_code: e.target.value })}
                  className={`${inputClass} font-num`}
                />
              </div>

              <div>
                <label className={labelClass}>آدرس مبدا</label>
                <input
                  type="text"
                  value={form.sender_address}
                  onChange={(e) => setForm({ ...form, sender_address: e.target.value })}
                  placeholder="نشانی کامل بارگیری"
                  className={inputClass}
                />
              </div>
            </section>

            {/* Receiver */}
            <section className={sectionCardClass}>
              <div className={sectionHeaderClass}>
                <div className="flex items-center gap-2.5">
                  <span className="w-7.5 h-7.5 rounded-xl bg-[#EEF2FF] text-[#2563EB] flex items-center justify-center shrink-0">
                    <MapPinIcon className="w-4 h-4" />
                  </span>
                  <h2 className="text-sm font-bold text-[#111827]">مشخصات گیرنده</h2>
                </div>
                <span className="text-[11px] font-medium text-slate-400">
                  انتخاب سریع از آرشیو
                </span>
              </div>

              <div className="relative" ref={reciverBoxRef}>
                <label className={labelClass}>نام گیرنده / شرکت</label>
                <input
                  type="text"
                  value={form.reciver_name}
                  onFocus={() => setShowReciverSug(true)}
                  onChange={(e) => {
                    setForm({ ...form, reciver_name: e.target.value });
                    setShowReciverSug(true);
                  }}
                  placeholder="نام گیرنده را تایپ یا انتخاب کنید..."
                  className={inputClass}
                />
                {showReciverSug && reciverMatches.length > 0 && (
                  <div className="absolute z-20 left-0 right-0 mt-1 max-h-52 overflow-y-auto rounded-xl border border-[#E5E7EB] bg-white shadow-lg">
                    {reciverMatches.map((r) => (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => handleSelectReciver(r)}
                        className="w-full text-right px-3 py-2 text-xs hover:bg-[#EEF2FF] flex flex-col gap-0.5 border-b border-slate-100 last:border-0 cursor-pointer transition-colors"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-[#111827] truncate">{r.name}</span>
                          <span className="font-num text-slate-500 shrink-0">{r.phone}</span>
                        </div>
                        {r.address && (
                          <span className="text-[11px] text-slate-400 truncate">{r.address}</span>
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className={labelClass}>تلفن</label>
                  <input
                    type="text"
                    value={form.reciver_phone}
                    onChange={(e) => setForm({ ...form, reciver_phone: e.target.value })}
                    className={`${inputClass} font-num`}
                  />
                </div>
                <div>
                  <label className={labelClass}>کدملی / شناسه</label>
                  <input
                    type="text"
                    value={form.reciver_id}
                    onChange={(e) => setForm({ ...form, reciver_id: e.target.value })}
                    className={`${inputClass} font-num`}
                  />
                </div>
              </div>

              <div>
                <label className={labelClass}>کد پستی</label>
                <input
                  type="text"
                  value={form.reciver_postal_code}
                  onChange={(e) => setForm({ ...form, reciver_postal_code: e.target.value })}
                  className={`${inputClass} font-num`}
                />
              </div>

              <div>
                <label className={labelClass}>آدرس مقصد</label>
                <input
                  type="text"
                  value={form.reciver_address}
                  onChange={(e) => setForm({ ...form, reciver_address: e.target.value })}
                  placeholder="نشانی کامل تحویل"
                  className={inputClass}
                />
              </div>
            </section>
          </div>

          {/* Driver & Vehicle */}
          <section className={sectionCardClass}>
            <div className={sectionHeaderClass}>
              <div className="flex items-center gap-2.5">
                <span className="w-7.5 h-7.5 rounded-xl bg-[#EEF2FF] text-[#2563EB] flex items-center justify-center shrink-0">
                  <DriversIcon className="w-4 h-4" />
                </span>
                <h2 className="text-sm font-bold text-[#111827]">مشخصات راننده و وسیله نقلیه</h2>
              </div>
              <span className="text-[11px] font-medium text-slate-400">
                انتخاب سریع از ناوگان
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
              <div className="relative" ref={driverBoxRef}>
                <label className={labelClass}>نام راننده</label>
                <input
                  type="text"
                  value={form.driver_name}
                  onFocus={() => setShowDriverSug(true)}
                  onChange={(e) => {
                    setForm({ ...form, driver_name: e.target.value });
                    setShowDriverSug(true);
                  }}
                  placeholder="انتخاب یا تایپ نام..."
                  className={inputClass}
                />
                {showDriverSug && driverMatches.length > 0 && (
                  <div className="absolute z-20 left-0 right-0 mt-1 max-h-52 overflow-y-auto rounded-xl border border-[#E5E7EB] bg-white shadow-lg">
                    {driverMatches.map((d) => (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => handleSelectDriver(d)}
                        className="w-full text-right px-3 py-2 text-xs hover:bg-[#EEF2FF] flex flex-col gap-0.5 border-b border-slate-100 last:border-0 cursor-pointer transition-colors"
                      >
                        <span className="font-bold text-[#111827]">{d.name}</span>
                        <span className="text-[11px] text-slate-500">
                          {d.vehicle_type} · <span className="font-num">{d.phone}</span>
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <label className={labelClass}>شماره گواهینامه</label>
                <input
                  type="text"
                  value={form.driver_license_number}
                  onChange={(e) => setForm({ ...form, driver_license_number: e.target.value })}
                  className={`${inputClass} font-num`}
                />
              </div>

              <div>
                <label className={labelClass}>شماره هوشمند راننده</label>
                <input
                  type="text"
                  value={form.driver_smart_number}
                  onChange={(e) => setForm({ ...form, driver_smart_number: e.target.value })}
                  className={`${inputClass} font-num`}
                />
              </div>

              <div>
                <label className={labelClass}>کدملی راننده</label>
                <input
                  type="text"
                  value={form.driver_id}
                  onChange={(e) => setForm({ ...form, driver_id: e.target.value })}
                  className={`${inputClass} font-num`}
                />
              </div>

              <div>
                <label className={labelClass}>تلفن همراه</label>
                <input
                  type="text"
                  value={form.driver_phone}
                  onChange={(e) => setForm({ ...form, driver_phone: e.target.value })}
                  className={`${inputClass} font-num`}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3.5">
              <div className="lg:col-span-3">
                <label className={labelClass}>نوع خودرو</label>
                <input
                  type="text"
                  value={form.driver_vehicle_type}
                  onChange={(e) => setForm({ ...form, driver_vehicle_type: e.target.value })}
                  className={inputClass}
                />
              </div>

              <div className="lg:col-span-2">
                <label className={labelClass}>کاربری</label>
                <select
                  value={form.driver_vehicle_usage}
                  onChange={(e) => setForm({ ...form, driver_vehicle_usage: e.target.value })}
                  className={inputClass}
                >
                  {!VEHICLE_USAGE_OPTIONS.includes(form.driver_vehicle_usage) &&
                    form.driver_vehicle_usage && (
                      <option value={form.driver_vehicle_usage}>
                        {form.driver_vehicle_usage}
                      </option>
                    )}
                  {VEHICLE_USAGE_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              <div className="lg:col-span-4">
                <label className={labelClass}>پلاک انتظامی استاندارد</label>
                <IranianPlateInput
                  value={form.driver_plate}
                  onChange={(next) => setForm({ ...form, driver_plate: next })}
                />
              </div>

              <div className="lg:col-span-3">
                <label className={labelClass}>شماره هوشمند خودرو</label>
                <input
                  type="text"
                  value={form.driver_vehicle_smart_number}
                  onChange={(e) =>
                    setForm({ ...form, driver_vehicle_smart_number: e.target.value })
                  }
                  className={`${inputClass} font-num`}
                />
              </div>
            </div>
          </section>

          {/* Cargo & Payment */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Cargo */}
            <section className={sectionCardClass}>
              <div className={sectionHeaderClass}>
                <div className="flex items-center gap-2.5">
                  <span className="w-7.5 h-7.5 rounded-xl bg-[#EEF2FF] text-[#2563EB] flex items-center justify-center shrink-0">
                    <PackageIcon className="w-4 h-4" />
                  </span>
                  <h2 className="text-sm font-bold text-[#111827]">مشخصات کالا</h2>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className={labelClass}>نوع کالا</label>
                  <input
                    type="text"
                    value={form.cargo_type}
                    onChange={(e) => setForm({ ...form, cargo_type: e.target.value })}
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>نوع بسته‌بندی</label>
                  <select
                    value={form.cargo_packaging_type}
                    onChange={(e) => setForm({ ...form, cargo_packaging_type: e.target.value })}
                    className={inputClass}
                  >
                    {!PACKAGING_OPTIONS.includes(form.cargo_packaging_type) &&
                      form.cargo_packaging_type && (
                        <option value={form.cargo_packaging_type}>
                          {form.cargo_packaging_type}
                        </option>
                      )}
                    {PACKAGING_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className={labelClass}>تعداد</label>
                  <input
                    type="text"
                    value={form.cargo_quantity}
                    onChange={(e) => setForm({ ...form, cargo_quantity: e.target.value })}
                    className={`${inputClass} font-num`}
                  />
                </div>
                <div>
                  <label className={labelClass}>وزن (کیلوگرم)</label>
                  <input
                    type="text"
                    value={form.cargo_weight}
                    onChange={(e) => setForm({ ...form, cargo_weight: e.target.value })}
                    className={`${inputClass} font-num`}
                  />
                </div>
              </div>

              <div>
                <label className={labelClass}>توضیحات تکمیلی</label>
                <input
                  type="text"
                  value={form.cargo_description}
                  onChange={(e) => setForm({ ...form, cargo_description: e.target.value })}
                  placeholder="شرایط نگهداری یا توضیحات بار"
                  className={inputClass}
                />
              </div>
            </section>

            {/* Payment */}
            <section className={sectionCardClass}>
              <div className={sectionHeaderClass}>
                <div className="flex items-center gap-2.5">
                  <span className="w-7.5 h-7.5 rounded-xl bg-[#EEF2FF] text-[#2563EB] flex items-center justify-center shrink-0">
                    <WalletIcon className="w-4 h-4" />
                  </span>
                  <h2 className="text-sm font-bold text-[#111827]">محاسبات مالی (ریال)</h2>
                </div>

                <button
                  type="button"
                  onClick={handleApplyCalculatedTotal}
                  className="text-[11px] font-bold text-[#2563EB] hover:text-[#1D4ED8] hover:underline cursor-pointer whitespace-nowrap shrink-0"
                >
                  محاسبه جمع کل
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className={labelClass}>مبلغ پایه</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={form.payment_base_amount}
                    onChange={(e) => updatePaymentField('payment_base_amount', e.target.value)}
                    className={`${inputClass} font-num text-left`}
                    dir="ltr"
                  />
                </div>
                <div>
                  <label className={labelClass}>پیش کرایه</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={form.payment_advance_payment}
                    onChange={(e) => updatePaymentField('payment_advance_payment', e.target.value)}
                    className={`${inputClass} font-num text-left`}
                    dir="ltr"
                  />
                </div>

                <div>
                  <label className={labelClass}>ارزش کالا</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={form.payment_cargo_value}
                    onChange={(e) => updatePaymentField('payment_cargo_value', e.target.value)}
                    className={`${inputClass} font-num text-left`}
                    dir="ltr"
                  />
                </div>
                <div>
                  <label className={labelClass}>هزینه شهری</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={form.payment_city_charge}
                    onChange={(e) => updatePaymentField('payment_city_charge', e.target.value)}
                    className={`${inputClass} font-num text-left`}
                    dir="ltr"
                  />
                </div>

                <div>
                  <label className={labelClass}>هزینه بیمه و بارنامه</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={form.payment_insurance_fee}
                    onChange={(e) => updatePaymentField('payment_insurance_fee', e.target.value)}
                    className={`${inputClass} font-num text-left`}
                    dir="ltr"
                  />
                </div>
                <div>
                  <label className={labelClass}>هزینه انبارداری</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={form.payment_storage_fee}
                    onChange={(e) => updatePaymentField('payment_storage_fee', e.target.value)}
                    className={`${inputClass} font-num text-left`}
                    dir="ltr"
                  />
                </div>

                <div>
                  <label className={labelClass}>هزینه طرح ترافیک</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={form.payment_traffic}
                    onChange={(e) => updatePaymentField('payment_traffic', e.target.value)}
                    className={`${inputClass} font-num text-left`}
                    dir="ltr"
                  />
                </div>
                <div>
                  <label className={labelClass}>جمع کل پرداختی</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={form.payment_total_payment}
                    onChange={(e) => updatePaymentField('payment_total_payment', e.target.value)}
                    className={`${inputClass} font-num text-left font-bold text-[#2563EB]`}
                    dir="ltr"
                  />
                </div>
              </div>
            </section>
          </div>

          {/* Bottom Summary & Print Preview Bar */}
          <div className="bg-white border border-[#E5E7EB] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-4 text-xs">
              <div>
                <span className="text-slate-500">جمع کل کرایه: </span>
                <span className="font-num text-base font-bold text-[#2563EB]">
                  {form.payment_total_payment || '0'}
                </span>{' '}
                <span className="text-[11px] text-slate-400">ریال</span>
              </div>
              <span className="text-slate-200 hidden sm:inline">|</span>
              <div className="text-slate-500">
                پیش کرایه:{' '}
                <span className="font-num font-bold text-[#111827]">
                  {form.payment_advance_payment || '0'}
                </span>{' '}
                ریال
              </div>
            </div>

            <div className="flex items-center justify-end w-full sm:w-auto">
              <button
                type="button"
                onClick={mode === 'new' ? handleSubmitNew : handleUpdateExisting}
                disabled={submitting}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-60 px-5 py-2.5 sm:py-2 text-xs font-bold text-white transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
              >
                <CheckIcon className="w-4 h-4" />
                <span>
                  {submitting
                    ? 'در حال ذخیره...'
                    : mode === 'new'
                      ? 'ثبت نهایی و چاپ'
                      : 'ذخیره تغییرات و چاپ'}
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {showInsuranceModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="مدیریت بیمه‌ها و شماره قراردادها"
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 backdrop-blur-sm p-4"
          onClick={() => setShowInsuranceModal(false)}
        >
          <div
            className="animate-modal-in w-full max-w-lg rounded-2xl bg-white border border-[#E5E7EB] shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-[#111827]">
                مدیریت بیمه‌ها و شماره قراردادها
              </h3>
              <button
                type="button"
                onClick={() => setShowInsuranceModal(false)}
                aria-label="بستن"
                className="w-8 h-8 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 flex items-center justify-center transition-colors cursor-pointer"
              >
                <CloseIcon className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddInsurancePolicy} className="p-5 space-y-3 border-b border-slate-100">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={labelClass}>نام شرکت بیمه</label>
                  <input
                    type="text"
                    value={newInsuranceName}
                    onChange={(e) => setNewInsuranceName(e.target.value)}
                    placeholder="مثلاً: بیمه آسیا"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>شماره قرارداد</label>
                  <input
                    type="text"
                    value={newContractNumber}
                    onChange={(e) => setNewContractNumber(e.target.value)}
                    placeholder="مثلاً: 5122/6007/1404/2"
                    className={`${inputClass} font-num`}
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={savingPolicy}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-60 px-4 py-2 text-xs font-bold text-white transition-colors cursor-pointer"
              >
                <PlusIcon className="w-4 h-4" />
                <span>{savingPolicy ? 'در حال افزودن...' : 'افزودن به لیست'}</span>
              </button>
            </form>

            <div className="p-5 max-h-60 overflow-y-auto space-y-2">
              {insurancePolicies.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-4">
                  موردی ثبت نشده است.
                </p>
              ) : (
                insurancePolicies.map((policy) => (
                  <div
                    key={policy.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-[#E5E7EB] bg-[#F7F8FA] px-3 py-2.5 text-xs"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setForm((prev) => ({
                          ...prev,
                          insurance_name: policy.insurance_name,
                          contract_number: policy.contract_number,
                        }));
                        setShowInsuranceModal(false);
                      }}
                      className="flex-1 min-w-0 text-right font-num font-semibold text-[#111827] hover:text-[#2563EB] transition-colors cursor-pointer"
                    >
                      <span className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 leading-5">
                        <span className="max-w-full break-words">
                          {formatInsuranceLabel(policy.insurance_name)}
                        </span>
                        <span className="text-slate-300 hidden sm:inline">—</span>
                        <span className="max-w-full break-words font-medium text-slate-600">
                          شماره قرارداد {policy.contract_number?.trim() || '---'}
                        </span>
                      </span>
                    </button>
                    <button
                      type="button"
                      disabled={deletingPolicyId === policy.id || insurancePolicies.length <= 1}
                      onClick={() => handleDeleteInsurancePolicy(policy)}
                      title="حذف"
                      aria-label="حذف"
                      className="w-7.5 h-7.5 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                    >
                      <TrashIcon className="w-4 h-4" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
