import {
  AuthStatusResponse,
  AuthUser,
  BarnamehData,
  DriverVehicleData,
  InsurancePolicy,
  ReciverData,
  SenderData,
  SettingData,
  STATUS,
  UserAccount,
  UserRole,
} from '@/types';

export interface BootstrapPayload {
  settings: SettingData;
  lastWaybillNumber: number;
  senders: SenderData[];
  drivers: DriverVehicleData[];
  recivers: ReciverData[];
  barnamehs: BarnamehData[];
  users: UserAccount[];
  insurancePolicies?: InsurancePolicy[];
}

const AUTH_TOKEN_STORAGE_KEY = 'taghvabar_auth_token';

let inMemoryAuthToken: string | null = null;
let unauthorizedHandler: ((reason?: string) => void) | null = null;
let connectionErrorHandler: ((offline: boolean) => void) | null = null;
let connectionRecoveredHandler: (() => void) | null = null;

function readStoredAuthToken(): string | null {
  if (inMemoryAuthToken) return inMemoryAuthToken;
  if (typeof window === 'undefined') return null;
  try {
    const stored = window.localStorage.getItem(AUTH_TOKEN_STORAGE_KEY);
    if (stored && stored.trim()) {
      inMemoryAuthToken = stored.trim();
      return inMemoryAuthToken;
    }
  } catch {
    // ignore storage access errors
  }
  return null;
}

function writeStoredAuthToken(token: string | null) {
  inMemoryAuthToken = token;
  if (typeof window === 'undefined') return;
  try {
    if (token) {
      window.localStorage.setItem(AUTH_TOKEN_STORAGE_KEY, token);
    } else {
      window.localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
    }
  } catch {
    // ignore storage access errors
  }
}

function buildHeaders(withContentType = false): Record<string, string> {
  const headers: Record<string, string> = {};
  if (withContentType) {
    headers['Content-Type'] = 'application/json';
  }
  const token = readStoredAuthToken();
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs: number
): Promise<Response> {
  if (init.signal || typeof AbortController === 'undefined') {
    return fetch(url, init);
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function performFetch(url: string, init: RequestInit): Promise<Response> {
  try {
    const res = await fetchWithTimeout(
      url,
      {
        credentials: 'same-origin',
        ...init,
      },
      12000
    );
    if (res.status === 502 || res.status === 503 || res.status === 504) {
      connectionErrorHandler?.(typeof navigator !== 'undefined' ? !navigator.onLine : false);
    } else {
      connectionRecoveredHandler?.();
    }
    return res;
  } catch (err) {
    connectionErrorHandler?.(typeof navigator !== 'undefined' ? !navigator.onLine : true);
    throw err;
  }
}

async function fetchWithAuth(url: string, init: RequestInit): Promise<Response> {
  const res = await performFetch(url, init);
  if (res.status === 401) {
    let reason: string | undefined;
    try {
      const errData = (await res.clone().json()) as { error?: string };
      if (typeof errData?.error === 'string' && errData.error.trim()) {
        reason = errData.error;
      }
    } catch {
      // ignore non-JSON 401 body
    }
    const hadSession = Boolean(readStoredAuthToken());
    writeStoredAuthToken(null);
    if (hadSession) {
      unauthorizedHandler?.(reason);
    }
  }
  return res;
}

async function postJson<T>(url: string, body: unknown = {}): Promise<T> {
  const res = await fetchWithAuth(url, {
    method: 'POST',
    headers: buildHeaders(true),
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    let message = `HTTP ${res.status}`;
    try {
      const errData = (await res.json()) as { error?: string };
      if (errData?.error) message = errData.error;
    } catch {
      // keep default status error
    }
    throw new Error(message);
  }
  return res.json() as Promise<T>;
}

export const apiClient = {
  setAuthToken(token: string | null) {
    writeStoredAuthToken(token);
  },

  hasStoredToken(): boolean {
    return Boolean(readStoredAuthToken());
  },

  setUnauthorizedHandler(handler: ((reason?: string) => void) | null) {
    unauthorizedHandler = handler;
  },

  setConnectionHandlers(
    onError: ((offline: boolean) => void) | null,
    onRecovered: (() => void) | null
  ) {
    connectionErrorHandler = onError;
    connectionRecoveredHandler = onRecovered;
  },

  async checkHealth(): Promise<boolean> {
    try {
      const res = await fetchWithTimeout(
        '/api/health',
        { cache: 'no-store', credentials: 'same-origin' },
        5000
      );
      if (res.ok) {
        connectionRecoveredHandler?.();
        return true;
      }
      connectionErrorHandler?.(typeof navigator !== 'undefined' ? !navigator.onLine : false);
      return false;
    } catch {
      connectionErrorHandler?.(typeof navigator !== 'undefined' ? !navigator.onLine : true);
      return false;
    }
  },

  async getAuthStatus(): Promise<AuthStatusResponse> {
    const res = await performFetch('/api/auth/status', {
      cache: 'no-store',
      headers: buildHeaders(false),
    });
    if (!res.ok) throw new Error('خطا در بررسی وضعیت احراز هویت');
    const data = (await res.json()) as AuthStatusResponse;
    if (!data.authenticated) {
      writeStoredAuthToken(null);
    }
    return data;
  },

  async setupAdmin(payload: {
    username: string;
    fullName: string;
    password: string;
  }): Promise<{ token: string; user: AuthUser; bootstrap?: BootstrapPayload }> {
    const res = await performFetch('/api/auth/setup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = (await res.json().catch(() => ({}))) as {
      token?: string;
      user?: AuthUser;
      bootstrap?: BootstrapPayload;
      error?: string;
    };
    if (!res.ok || !data.token || !data.user) {
      throw new Error(data.error || 'خطا در راه‌اندازی حساب مدیر');
    }
    writeStoredAuthToken(data.token);
    return { token: data.token, user: data.user, bootstrap: data.bootstrap };
  },

  async login(payload: {
    username: string;
    password: string;
  }): Promise<{ token: string; user: AuthUser; bootstrap?: BootstrapPayload }> {
    const res = await performFetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = (await res.json().catch(() => ({}))) as {
      token?: string;
      user?: AuthUser;
      bootstrap?: BootstrapPayload;
      error?: string;
    };
    if (!res.ok || !data.token || !data.user) {
      throw new Error(data.error || 'نام کاربری یا رمز عبور نادرست است');
    }
    writeStoredAuthToken(data.token);
    return { token: data.token, user: data.user, bootstrap: data.bootstrap };
  },

  async logout(): Promise<void> {
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'same-origin',
        headers: buildHeaders(false),
      });
    } finally {
      writeStoredAuthToken(null);
    }
  },

  async bootstrap(): Promise<BootstrapPayload> {
    const res = await fetchWithAuth('/api/bootstrap', {
      cache: 'no-store',
      headers: buildHeaders(false),
    });
    if (!res.ok) throw new Error('خطا در بارگذاری اطلاعات اولیه');
    return res.json();
  },

  async getSettings(): Promise<SettingData> {
    const res = await fetchWithAuth('/api/settings', {
      cache: 'no-store',
      headers: buildHeaders(false),
    });
    if (!res.ok) throw new Error('Failed to load settings');
    return res.json();
  },

  async saveSettings(settings: Partial<SettingData>): Promise<void> {
    await postJson('/api/settings', settings);
  },

  async getInsurancePolicies(): Promise<InsurancePolicy[]> {
    const res = await fetchWithAuth('/api/insurance-policies', {
      cache: 'no-store',
      headers: buildHeaders(false),
    });
    const data = (await res.json().catch(() => ({}))) as {
      insurancePolicies?: InsurancePolicy[];
      error?: string;
    };
    if (!res.ok) {
      throw new Error(data.error || 'خطا در دریافت لیست بیمه‌ها');
    }
    return Array.isArray(data.insurancePolicies) ? data.insurancePolicies : [];
  },

  async addInsurancePolicy(payload: {
    insurance_name: string;
    contract_number: string;
  }): Promise<InsurancePolicy> {
    const res = await fetchWithAuth('/api/insurance-policies', {
      method: 'POST',
      headers: buildHeaders(true),
      body: JSON.stringify(payload),
    });
    const data = (await res.json().catch(() => ({}))) as {
      policy?: InsurancePolicy;
      error?: string;
    };
    if (!res.ok || !data.policy) {
      throw new Error(data.error || 'خطا در ثبت بیمه جدید');
    }
    return data.policy;
  },

  async deleteInsurancePolicy(id: number): Promise<void> {
    const res = await fetchWithAuth(`/api/insurance-policies/${id}`, {
      method: 'DELETE',
      headers: buildHeaders(false),
    });
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    if (!res.ok) {
      throw new Error(data.error || 'خطا در حذف بیمه');
    }
  },

  async getUsers(): Promise<UserAccount[]> {
    const res = await fetchWithAuth('/api/users', {
      cache: 'no-store',
      headers: buildHeaders(false),
    });
    const data = (await res.json().catch(() => ({}))) as {
      users?: UserAccount[];
      error?: string;
    };
    if (!res.ok) {
      throw new Error(data.error || 'خطا در دریافت لیست کاربران');
    }
    return Array.isArray(data.users) ? data.users : [];
  },

  async createUser(payload: {
    username: string;
    fullName: string;
    password: string;
    role: UserRole;
  }): Promise<UserAccount> {
    const res = await fetchWithAuth('/api/users', {
      method: 'POST',
      headers: buildHeaders(true),
      body: JSON.stringify(payload),
    });
    const data = (await res.json().catch(() => ({}))) as {
      user?: UserAccount;
      error?: string;
    };
    if (!res.ok || !data.user) {
      throw new Error(data.error || 'خطا در ایجاد کاربر جدید');
    }
    return data.user;
  },

  async updateUser(
    id: number,
    payload: {
      username?: string;
      fullName?: string;
      role?: UserRole;
      isActive?: boolean;
      password?: string;
    }
  ): Promise<UserAccount> {
    const res = await fetchWithAuth(`/api/users/${id}`, {
      method: 'PATCH',
      headers: buildHeaders(true),
      body: JSON.stringify(payload),
    });
    const data = (await res.json().catch(() => ({}))) as {
      user?: UserAccount;
      token?: string;
      error?: string;
    };
    if (!res.ok || !data.user) {
      throw new Error(data.error || 'خطا در ویرایش کاربر');
    }
    if (data.token) {
      writeStoredAuthToken(data.token);
    }
    return data.user;
  },

  async deleteUser(id: number): Promise<void> {
    const res = await fetchWithAuth(`/api/users/${id}`, {
      method: 'DELETE',
      headers: buildHeaders(false),
    });
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    if (!res.ok) {
      throw new Error(data.error || 'خطا در حذف کاربر');
    }
  },

  async getLastWaybillNumber(): Promise<number> {
    const res = await postJson<{ Status: string; Id: string }>('/manager/last_waybill_number');
    if (res.Status === STATUS.GET_LAST_WAYBILL_NUMBER_SUCCESS) {
      return parseInt(res.Id, 10) || 1000;
    }
    return 1000;
  },

  async getBarnamehs(): Promise<BarnamehData[]> {
    const res = await postJson<{
      Status: string;
      Data: Array<{ Id: string; Data: Omit<BarnamehData, 'id'> }>;
    }>('/manager/get_barnameh');
    if (res.Status !== STATUS.GET_BARNAMEH_SUCCESS || !Array.isArray(res.Data)) {
      return [];
    }
    return res.Data.map((item) => ({
      id: parseInt(item.Id, 10),
      ...item.Data,
    })).reverse();
  },

  async addBarnameh(data: Omit<BarnamehData, 'id'>): Promise<{
    status: string;
    id?: number;
    addedSender?: SenderData | null;
    addedReciver?: ReciverData | null;
    addedDriver?: DriverVehicleData | null;
  }> {
    const res = await postJson<{
      Status: string;
      Id?: string;
      addedSender?: SenderData | null;
      addedReciver?: ReciverData | null;
      addedDriver?: DriverVehicleData | null;
    }>('/manager/add_barnameh', {
      Data: data,
      waybill_number: data.base.waybill_number,
    });
    return {
      status: res.Status,
      id: res.Id ? parseInt(res.Id, 10) : undefined,
      addedSender: res.addedSender ?? null,
      addedReciver: res.addedReciver ?? null,
      addedDriver: res.addedDriver ?? null,
    };
  },

  async updateBarnameh(data: BarnamehData): Promise<{ status: string; id?: number }> {
    const res = await postJson<{ Status: string; Id?: string }>('/manager/update_barnameh', {
      Data: {
        Id: data.id,
        base: data.base,
        sender: data.sender,
        reciver: data.reciver,
        driver_vehicle: data.driver_vehicle,
        cargo: data.cargo,
        payment: data.payment,
      },
      waybill_number: data.base.waybill_number,
    });
    return {
      status: res.Status,
      id: res.Id ? parseInt(res.Id, 10) : undefined,
    };
  },

  async deleteBarnameh(id: number): Promise<{ status: string; id?: number }> {
    const res = await postJson<{ Status: string; Id?: string }>('/manager/delete_barnameh', {
      Id: id,
    });
    return {
      status: res.Status,
      id: res.Id ? parseInt(res.Id, 10) : undefined,
    };
  },

  async getDrivers(): Promise<DriverVehicleData[]> {
    const res = await postJson<{
      Status: string;
      Data: Array<{ Id: string; Data: Omit<DriverVehicleData, 'id'> }>;
    }>('/manager/get_driver');
    if (res.Status !== STATUS.GET_DRIVER_SUCCESS || !Array.isArray(res.Data)) {
      return [];
    }
    return res.Data.map((item) => ({
      id: parseInt(item.Id, 10),
      ...item.Data,
    })).reverse();
  },

  async addDriver(data: Omit<DriverVehicleData, 'id'>): Promise<{ status: string; id?: number }> {
    const res = await postJson<{ Status: string; Id?: string }>('/manager/add_driver', {
      Data: data,
    });
    return {
      status: res.Status,
      id: res.Id ? parseInt(res.Id, 10) : undefined,
    };
  },

  async updateDriver(data: DriverVehicleData): Promise<{ status: string; id?: number }> {
    const res = await postJson<{ Status: string; Id?: string }>('/manager/update_driver', {
      Data: {
        Id: data.id,
        name: data.name,
        license_number: data.license_number,
        driver_smart_number: data.driver_smart_number,
        codemeli: data.codemeli,
        phone: data.phone,
        vehicle_type: data.vehicle_type,
        vehicle_usage: data.vehicle_usage,
        plate_number: data.plate_number,
        vehicle_smart_number: data.vehicle_smart_number,
      },
    });
    return {
      status: res.Status,
      id: res.Id ? parseInt(res.Id, 10) : undefined,
    };
  },

  async deleteDriver(id: number): Promise<{ status: string; id?: number }> {
    const res = await postJson<{ Status: string; Id?: string }>('/manager/delete_driver', {
      Id: String(id),
    });
    return {
      status: res.Status,
      id: res.Id ? parseInt(res.Id, 10) : undefined,
    };
  },

  async getRecivers(): Promise<ReciverData[]> {
    const res = await postJson<{
      Status: string;
      Data: Array<{ Id: string; Data: Omit<ReciverData, 'id'> }>;
    }>('/manager/get_reciver');
    if (res.Status !== STATUS.GET_RECIVER_SUCCESS || !Array.isArray(res.Data)) {
      return [];
    }
    return res.Data.map((item) => ({
      id: parseInt(item.Id, 10),
      ...item.Data,
    })).reverse();
  },

  async addReciver(data: Omit<ReciverData, 'id'>): Promise<{ status: string; id?: number }> {
    const res = await postJson<{ Status: string; Id?: string }>('/manager/add_reciver', {
      Data: data,
    });
    return {
      status: res.Status,
      id: res.Id ? parseInt(res.Id, 10) : undefined,
    };
  },

  async updateReciver(data: ReciverData): Promise<{ status: string; id?: number }> {
    const res = await postJson<{ Status: string; Id?: string }>('/manager/update_reciver', {
      Data: {
        Id: data.id,
        name: data.name,
        codemeli: data.codemeli,
        phone: data.phone,
        postal_code: data.postal_code,
        address: data.address,
      },
    });
    return {
      status: res.Status,
      id: res.Id ? parseInt(res.Id, 10) : undefined,
    };
  },

  async deleteReciver(id: number): Promise<{ status: string; id?: number }> {
    const res = await postJson<{ Status: string; Id?: string }>('/manager/delete_reciver', {
      Id: id,
    });
    return {
      status: res.Status,
      id: res.Id ? parseInt(res.Id, 10) : undefined,
    };
  },

  async getSenders(): Promise<SenderData[]> {
    const res = await postJson<{
      Status: string;
      Data: Array<{ Id: string; Data: Omit<SenderData, 'id'> }>;
    }>('/manager/get_sender');
    if (res.Status !== STATUS.GET_SENDER_SUCCESS || !Array.isArray(res.Data)) {
      return [];
    }
    return res.Data.map((item) => ({
      id: parseInt(item.Id, 10),
      ...item.Data,
    })).reverse();
  },

  async addSender(data: Omit<SenderData, 'id'>): Promise<{ status: string; id?: number }> {
    const res = await postJson<{ Status: string; Id?: string }>('/manager/add_sender', {
      Data: data,
    });
    return {
      status: res.Status,
      id: res.Id ? parseInt(res.Id, 10) : undefined,
    };
  },

  async updateSender(data: SenderData): Promise<{ status: string; id?: number }> {
    const res = await postJson<{ Status: string; Id?: string }>('/manager/update_sender', {
      Data: {
        Id: data.id,
        name: data.name,
        codemeli: data.codemeli,
        phone: data.phone,
        postal_code: data.postal_code,
        address: data.address,
      },
    });
    return {
      status: res.Status,
      id: res.Id ? parseInt(res.Id, 10) : undefined,
    };
  },

  async deleteSender(id: number): Promise<{ status: string; id?: number }> {
    const res = await postJson<{ Status: string; Id?: string }>('/manager/delete_sender', {
      Id: id,
    });
    return {
      status: res.Status,
      id: res.Id ? parseInt(res.Id, 10) : undefined,
    };
  },
};
