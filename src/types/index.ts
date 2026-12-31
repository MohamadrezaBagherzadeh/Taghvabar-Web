export const APP_VERSION = `v${process.env.NEXT_PUBLIC_APP_VERSION || '1.3.6'}`;
export const DEFAULT_INSURANCE_NAME = 'بیمه ایران';
export const DEFAULT_CONTRACT_NUMBER = '5122/6007/1403/1';
export const DEFAULT_WAYBILL_NUMBER = '1000';
export const DEFAULT_COMPANY_TITLE = 'موسسه حمل و نقل تقوابار ایرانیان';
export const DEFAULT_COMPANY_SUBTITLE =
  'ارائه دهنده خدمات حمل و نقل کالای دربستی (روباز، مسقف، یخچال دار)';

export const STATUS = {
  GET_BARNAMEH_SUCCESS: 'get barnameh success',
  ADD_BARNAMEH_SUCCESS: 'add barnameh success',
  ADD_BARNAMEH_FAILED: 'add barnameh failed',
  DELETE_BARNAMEH_SUCCESS: 'delete barnameh success',
  DELETE_BARNAMEH_FAILED: 'delete barnameh failed',
  UPDATE_BARNAMEH_SUCCESS: 'update barnameh success',
  UPDATE_BARNAMEH_FAILED: 'update barnameh failed',
  GET_LAST_WAYBILL_NUMBER_SUCCESS: 'get last waybill number success',
  BARNAMEH_EXIST: 'Barnameh exist',

  GET_DRIVER_SUCCESS: 'get driver success',
  ADD_DRIVER_SUCCESS: 'add driver success',
  ADD_DRIVER_FAILED: 'add driver failed',
  DELETE_DRIVER_SUCCESS: 'delete driver success',
  DELETE_DRIVER_FAILED: 'delete driver failed',
  UPDATE_DRIVER_SUCCESS: 'update driver success',
  UPDATE_DRIVER_FAILED: 'update driver failed',

  GET_RECIVER_SUCCESS: 'get reciver success',
  ADD_RECIVER_SUCCESS: 'add reciver success',
  ADD_RECIVER_FAILED: 'add reciver failed',
  DELETE_RECIVER_SUCCESS: 'delete reciver success',
  DELETE_RECIVER_FAILED: 'delete reciver failed',
  UPDATE_RECIVER_SUCCESS: 'update reciver success',
  UPDATE_RECIVER_FAILED: 'update reciver failed',

  GET_SENDER_SUCCESS: 'get sender success',
  ADD_SENDER_SUCCESS: 'add sender success',
  ADD_SENDER_FAILED: 'add sender failed',
  DELETE_SENDER_SUCCESS: 'delete sender success',
  DELETE_SENDER_FAILED: 'delete sender failed',
  UPDATE_SENDER_SUCCESS: 'update sender success',
  UPDATE_SENDER_FAILED: 'update sender failed',
} as const;

export interface SenderData {
  id: number;
  name: string;
  codemeli: string;
  phone: string;
  postal_code: string;
  address: string;
}

export interface ReciverData {
  id: number;
  name: string;
  codemeli: string;
  phone: string;
  postal_code: string;
  address: string;
}

export interface DriverVehicleData {
  id: number;
  name: string;
  license_number: string;
  driver_smart_number: string;
  codemeli: string;
  phone: string;
  vehicle_type: string;
  vehicle_usage: string;
  plate_number: string;
  vehicle_smart_number: string;
}

export interface InsurancePolicy {
  id: number;
  insurance_name: string;
  contract_number: string;
}

export interface BarnamehBase {
  waybill_number: string;
  insurance_name?: string;
  contract_number: string;
  date: string;
  time: string;
  phone_1: string;
  phone_2: string;
  phone_3: string;
  company_title?: string;
  company_subtitle?: string;
}

export interface BarnamehCargo {
  cargo_type: string;
  packaging_type: string;
  quantity: string;
  weight: string;
  description: string;
}

export interface BarnamehPayment {
  advance_payment: string;
  base_amount: string;
  city_charge: string;
  cargo_value: string;
  storage_fee: string;
  insurance_fee: string;
  total_payment: string;
  traffic: string;
}

export interface BarnamehData {
  id: number;
  base: BarnamehBase;
  sender: SenderData;
  reciver: ReciverData;
  driver_vehicle: DriverVehicleData;
  cargo: BarnamehCargo;
  payment: BarnamehPayment;
}

export interface SettingData {
  phone_1: string;
  phone_2: string;
  phone_3: string;
  company_title: string;
  company_subtitle: string;
  contract_number: string;
  last_waybill_number: string;
}

export type PageId = 'register' | 'list' | 'senders' | 'recivers' | 'drivers' | 'users';

export type ToastMode = 'success' | 'error' | 'warning';

export interface ToastItem {
  id: string;
  message: string;
  mode: ToastMode;
}

export type UserRole = 'admin' | 'operator' | 'viewer';

export interface AuthUser {
  id: number;
  username: string;
  fullName: string;
  role: UserRole;
}

export interface UserAccount extends AuthUser {
  isActive: boolean;
  createdAt: string;
}

export interface AuthStatusResponse {
  needsSetup: boolean;
  authenticated: boolean;
  user?: AuthUser;
}
