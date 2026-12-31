import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import Database from 'better-sqlite3';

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

export type ServerUserRole = 'admin' | 'operator' | 'viewer';

export interface StoredUser {
  id: number;
  username: string;
  fullName: string;
  role: ServerUserRole;
  passwordHash: string;
  isActive: boolean;
  tokenVersion: number;
  createdAt: string;
}

export interface SettingsState {
  phone_1: string;
  phone_2: string;
  phone_3: string;
  company_title: string;
  company_subtitle: string;
  contract_number: string;
  last_waybill_number: string;
}

export interface BarnamehRecord {
  id: number;
  waybill_number: string;
  data: Record<string, unknown>;
}

export interface EntityRecord {
  id: number;
  data: Record<string, unknown>;
}

export interface InsurancePolicyRecord {
  id: number;
  insurance_name: string;
  contract_number: string;
}

const DEFAULT_SETTINGS: SettingsState = {
  phone_1: '05133654410',
  phone_2: '09151112233',
  phone_3: '09301112233',
  company_title: 'موسسه حمل و نقل تقوابار ایرانیان',
  company_subtitle: 'ارائه دهنده خدمات حمل و نقل کالای دربستی (روباز، مسقف، یخچال دار)',
  contract_number: '5122/6007/1403/1',
  last_waybill_number: '1001',
};

const DEFAULT_INSURANCE_NAME = 'بیمه ایران';

const DEFAULT_LAST_WAYBILL_NUMBER = 1000;

const globalForSqlite = globalThis as unknown as {
  __taghvabarSqlite?: Database.Database;
  __taghvabarSqlitePath?: string;
};

export function resolveSqliteDbPath(): string {
  const configured =
    process.env.SQLITE_DB_PATH?.trim() || process.env.DATABASE_PATH?.trim() || '';

  if (configured) {
    const normalizedInput = configured.startsWith('file:')
      ? configured.slice('file:'.length)
      : configured;
    return path.resolve(process.cwd(), normalizedInput);
  }

  return path.resolve(process.cwd(), 'data', 'taghvabar.db');
}

function initializeSchema(db: Database.Database) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS app_meta (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE,
      full_name TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('admin', 'operator', 'viewer')),
      password_hash TEXT NOT NULL,
      is_active INTEGER NOT NULL DEFAULT 1,
      token_version INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS revoked_tokens (
      jti TEXT PRIMARY KEY,
      exp INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS senders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      codemeli TEXT NOT NULL DEFAULT '',
      phone TEXT NOT NULL,
      postal_code TEXT NOT NULL DEFAULT '',
      address TEXT NOT NULL DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS recivers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      codemeli TEXT NOT NULL DEFAULT '',
      phone TEXT NOT NULL,
      postal_code TEXT NOT NULL DEFAULT '',
      address TEXT NOT NULL DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS drivers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      license_number TEXT NOT NULL DEFAULT '',
      driver_smart_number TEXT NOT NULL DEFAULT '',
      codemeli TEXT NOT NULL DEFAULT '',
      phone TEXT NOT NULL,
      vehicle_type TEXT NOT NULL DEFAULT '',
      vehicle_usage TEXT NOT NULL DEFAULT '',
      plate_number TEXT NOT NULL DEFAULT '',
      vehicle_smart_number TEXT NOT NULL DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS barnamehs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      waybill_number TEXT NOT NULL UNIQUE,
      base_json TEXT NOT NULL,
      sender_json TEXT NOT NULL,
      reciver_json TEXT NOT NULL,
      driver_vehicle_json TEXT NOT NULL,
      cargo_json TEXT NOT NULL,
      payment_json TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS insurance_policies (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      insurance_name TEXT NOT NULL,
      contract_number TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(insurance_name, contract_number)
    );
  `);
}

function ensureDefaultInsurancePolicy(db: Database.Database) {
  const row = db
    .prepare('SELECT COUNT(*) AS count FROM insurance_policies')
    .get() as { count: number };
  if (row.count > 0) return;

  const contractRow = db
    .prepare("SELECT value FROM settings WHERE key = 'contract_number'")
    .get() as { value: string } | undefined;
  const contract = contractRow?.value?.trim() || DEFAULT_SETTINGS.contract_number;

  db.prepare(
    'INSERT OR IGNORE INTO insurance_policies (insurance_name, contract_number) VALUES (?, ?)'
  ).run(DEFAULT_INSURANCE_NAME, contract);
}

function seedInitialDataIfNeeded(db: Database.Database) {
  const seedFlag = db
    .prepare("SELECT value FROM app_meta WHERE key = 'initial_seed_done'")
    .get() as { value: string } | undefined;

  if (seedFlag?.value === '1') {
    return;
  }

  const runSeed = db.transaction(() => {
    const upsertSetting = db.prepare(
      'INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)'
    );
    upsertSetting.run('phone_1', DEFAULT_SETTINGS.phone_1);
    upsertSetting.run('phone_2', DEFAULT_SETTINGS.phone_2);
    upsertSetting.run('phone_3', DEFAULT_SETTINGS.phone_3);
    upsertSetting.run('company_title', DEFAULT_SETTINGS.company_title);
    upsertSetting.run('company_subtitle', DEFAULT_SETTINGS.company_subtitle);
    upsertSetting.run('contract_number', DEFAULT_SETTINGS.contract_number);
    upsertSetting.run('last_waybill_number', String(DEFAULT_LAST_WAYBILL_NUMBER));

    db.prepare("INSERT OR REPLACE INTO app_meta (key, value) VALUES ('initial_seed_done', '1')").run();
  });

  runSeed();
}

export function getSqliteDb(): Database.Database {
  const targetPath = resolveSqliteDbPath();

  if (globalForSqlite.__taghvabarSqlite && globalForSqlite.__taghvabarSqlitePath === targetPath) {
    return globalForSqlite.__taghvabarSqlite;
  }

  if (globalForSqlite.__taghvabarSqlite) {
    try {
      globalForSqlite.__taghvabarSqlite.close();
    } catch {
      // ignore close error on path switch
    }
  }

  const dir = path.dirname(targetPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  const db = new Database(targetPath);
  db.pragma('journal_mode = WAL');
  db.pragma('synchronous = NORMAL');
  db.pragma('busy_timeout = 5000');
  db.pragma('foreign_keys = ON');

  initializeSchema(db);
  seedInitialDataIfNeeded(db);
  ensureDefaultInsurancePolicy(db);

  globalForSqlite.__taghvabarSqlite = db;
  globalForSqlite.__taghvabarSqlitePath = targetPath;
  return db;
}

export function getOrCreateAuthSecret(): string {
  const db = getSqliteDb();
  const row = db
    .prepare("SELECT value FROM app_meta WHERE key = 'auth_secret'")
    .get() as { value: string } | undefined;

  if (row?.value && row.value.length >= 32) {
    return row.value;
  }

  const generated = crypto.randomBytes(32).toString('hex');
  db.prepare(
    "INSERT OR IGNORE INTO app_meta (key, value) VALUES ('auth_secret', ?)"
  ).run(generated);

  const saved = db
    .prepare("SELECT value FROM app_meta WHERE key = 'auth_secret'")
    .get() as { value: string } | undefined;

  return saved?.value || generated;
}

function safeJsonParse(raw: string): Record<string, unknown> {
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

function asStr(val: unknown): string {
  return typeof val === 'string' ? val : val == null ? '' : String(val);
}

function normalizeDigitsForMatch(val: string): string {
  return val
    .trim()
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/\s+/g, '');
}

function normalizeTextForMatch(val: string): string {
  return val.trim().replace(/\s+/g, ' ');
}

function asRecord(val: unknown): Record<string, unknown> {
  return val && typeof val === 'object' && !Array.isArray(val)
    ? (val as Record<string, unknown>)
    : {};
}

function extractWaybillNumericValue(raw: string): number | null {
  const normalized = normalizeDigitsForMatch(raw || '');
  const matches = normalized.match(/\d+/g);
  if (!matches || matches.length === 0) return null;
  const parsed = parseInt(matches[matches.length - 1], 10);
  return Number.isNaN(parsed) ? null : parsed;
}

function computeMaxWaybillNumberFromDb(db: Database.Database): number | null {
  const rows = db.prepare('SELECT waybill_number FROM barnamehs').all() as Array<{
    waybill_number: string;
  }>;
  let maxNum: number | null = null;
  for (const row of rows) {
    const parsed = extractWaybillNumericValue(row.waybill_number);
    if (parsed !== null && (maxNum === null || parsed > maxNum)) {
      maxNum = parsed;
    }
  }
  return maxNum;
}

function syncLastWaybillSetting(db: Database.Database): number {
  const lastNum = computeMaxWaybillNumberFromDb(db) ?? DEFAULT_LAST_WAYBILL_NUMBER;
  db.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES ('last_waybill_number', ?)").run(
    String(lastNum)
  );
  return lastNum;
}

export function getLastWaybillNumber(): number {
  const db = getSqliteDb();
  return computeMaxWaybillNumberFromDb(db) ?? DEFAULT_LAST_WAYBILL_NUMBER;
}

export function getAllSettingsState(): SettingsState {
  const db = getSqliteDb();
  const rows = db.prepare('SELECT key, value FROM settings').all() as Array<{
    key: string;
    value: string;
  }>;

  const map = new Map<string, string>(rows.map((r) => [r.key, r.value]));
  const lastNum = computeMaxWaybillNumberFromDb(db) ?? DEFAULT_LAST_WAYBILL_NUMBER;

  return {
    phone_1: map.get('phone_1') ?? DEFAULT_SETTINGS.phone_1,
    phone_2: map.get('phone_2') ?? DEFAULT_SETTINGS.phone_2,
    phone_3: map.get('phone_3') ?? DEFAULT_SETTINGS.phone_3,
    company_title: map.get('company_title') ?? DEFAULT_SETTINGS.company_title,
    company_subtitle: map.get('company_subtitle') ?? DEFAULT_SETTINGS.company_subtitle,
    contract_number: map.get('contract_number') ?? DEFAULT_SETTINGS.contract_number,
    last_waybill_number: String(lastNum + 1),
  };
}

export function updateSettingsState(partial: Partial<SettingsState>): SettingsState {
  const db = getSqliteDb();
  const upsert = db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)');
  const apply = db.transaction(() => {
    if (typeof partial.phone_1 === 'string') upsert.run('phone_1', partial.phone_1);
    if (typeof partial.phone_2 === 'string') upsert.run('phone_2', partial.phone_2);
    if (typeof partial.phone_3 === 'string') upsert.run('phone_3', partial.phone_3);
    if (typeof partial.company_title === 'string') {
      upsert.run('company_title', partial.company_title);
    }
    if (typeof partial.company_subtitle === 'string') {
      upsert.run('company_subtitle', partial.company_subtitle);
    }
    if (typeof partial.contract_number === 'string') {
      upsert.run('contract_number', partial.contract_number);
    }
  });
  apply();
  return getAllSettingsState();
}

// --- Users ---

interface SqlUserRow {
  id: number;
  username: string;
  full_name: string;
  role: ServerUserRole;
  password_hash: string;
  is_active: number;
  token_version: number;
  created_at: string;
}

function mapUserRow(row: SqlUserRow): StoredUser {
  return {
    id: row.id,
    username: row.username,
    fullName: row.full_name,
    role: row.role,
    passwordHash: row.password_hash,
    isActive: row.is_active === 1,
    tokenVersion: row.token_version ?? 1,
    createdAt: row.created_at,
  };
}

export function countUsers(): number {
  const db = getSqliteDb();
  const row = db.prepare('SELECT COUNT(*) AS count FROM users').get() as { count: number };
  return row.count;
}

export function listUsers(): StoredUser[] {
  const db = getSqliteDb();
  const rows = db
    .prepare(
      'SELECT id, username, full_name, role, password_hash, is_active, token_version, created_at FROM users ORDER BY id DESC'
    )
    .all() as SqlUserRow[];
  return rows.map(mapUserRow);
}

export function findUserById(id: number): StoredUser | null {
  const db = getSqliteDb();
  const row = db
    .prepare(
      'SELECT id, username, full_name, role, password_hash, is_active, token_version, created_at FROM users WHERE id = ?'
    )
    .get(id) as SqlUserRow | undefined;
  return row ? mapUserRow(row) : null;
}

export function findUserByUsername(username: string): StoredUser | null {
  const db = getSqliteDb();
  const row = db
    .prepare(
      'SELECT id, username, full_name, role, password_hash, is_active, token_version, created_at FROM users WHERE username = ?'
    )
    .get(username) as SqlUserRow | undefined;
  return row ? mapUserRow(row) : null;
}

export function countActiveAdminsExcluding(excludeId: number): number {
  const db = getSqliteDb();
  const row = db
    .prepare(
      "SELECT COUNT(*) AS count FROM users WHERE id != ? AND role = 'admin' AND is_active = 1"
    )
    .get(excludeId) as { count: number };
  return row.count;
}

export function createUserInDb(input: {
  username: string;
  fullName: string;
  role: ServerUserRole;
  passwordHash: string;
  isActive: boolean;
  createdAt: string;
}): StoredUser {
  const db = getSqliteDb();
  const res = db
    .prepare(
      `INSERT INTO users (username, full_name, role, password_hash, is_active, token_version, created_at)
       VALUES (?, ?, ?, ?, ?, 1, ?)`
    )
    .run(
      input.username,
      input.fullName,
      input.role,
      input.passwordHash,
      input.isActive ? 1 : 0,
      input.createdAt
    );

  const created = findUserById(Number(res.lastInsertRowid));
  if (!created) {
    throw new Error('Failed to load created user');
  }
  return created;
}

export function updateUserInDb(
  id: number,
  input: {
    username: string;
    fullName: string;
    role: ServerUserRole;
    isActive: boolean;
    passwordHash: string;
    tokenVersion: number;
  }
): StoredUser | null {
  const db = getSqliteDb();
  db.prepare(
    `UPDATE users
     SET username = ?, full_name = ?, role = ?, is_active = ?, password_hash = ?, token_version = ?
     WHERE id = ?`
  ).run(
    input.username,
    input.fullName,
    input.role,
    input.isActive ? 1 : 0,
    input.passwordHash,
    input.tokenVersion,
    id
  );
  return findUserById(id);
}

export function deleteUserInDb(id: number): boolean {
  const db = getSqliteDb();
  const res = db.prepare('DELETE FROM users WHERE id = ?').run(id);
  return res.changes > 0;
}

// --- Revoked Tokens ---

export function revokeTokenInDb(jti: string, exp: number) {
  const db = getSqliteDb();
  const now = Date.now();
  db.prepare('DELETE FROM revoked_tokens WHERE exp <= ?').run(now);
  db.prepare('INSERT OR REPLACE INTO revoked_tokens (jti, exp) VALUES (?, ?)').run(jti, exp);
}

export function isTokenRevokedInDb(jti: string): boolean {
  const db = getSqliteDb();
  const row = db
    .prepare('SELECT jti, exp FROM revoked_tokens WHERE jti = ?')
    .get(jti) as { jti: string; exp: number } | undefined;
  if (!row) return false;
  if (row.exp <= Date.now()) {
    db.prepare('DELETE FROM revoked_tokens WHERE jti = ?').run(jti);
    return false;
  }
  return true;
}

// --- Barnamehs ---

interface SqlBarnamehRow {
  id: number;
  waybill_number: string;
  base_json: string;
  sender_json: string;
  reciver_json: string;
  driver_vehicle_json: string;
  cargo_json: string;
  payment_json: string;
}

function mapBarnamehRow(row: SqlBarnamehRow): BarnamehRecord {
  return {
    id: row.id,
    waybill_number: row.waybill_number,
    data: {
      base: safeJsonParse(row.base_json),
      sender: safeJsonParse(row.sender_json),
      reciver: safeJsonParse(row.reciver_json),
      driver_vehicle: safeJsonParse(row.driver_vehicle_json),
      cargo: safeJsonParse(row.cargo_json),
      payment: safeJsonParse(row.payment_json),
    },
  };
}

export function listBarnamehs(order: 'asc' | 'desc' = 'asc'): BarnamehRecord[] {
  const db = getSqliteDb();
  const sql =
    order === 'desc'
      ? 'SELECT id, waybill_number, base_json, sender_json, reciver_json, driver_vehicle_json, cargo_json, payment_json FROM barnamehs ORDER BY id DESC'
      : 'SELECT id, waybill_number, base_json, sender_json, reciver_json, driver_vehicle_json, cargo_json, payment_json FROM barnamehs ORDER BY id ASC';
  const rows = db.prepare(sql).all() as SqlBarnamehRow[];
  return rows.map(mapBarnamehRow);
}


function ensureSenderExistsTx(
  db: Database.Database,
  senderObj: Record<string, unknown>
): Record<string, unknown> | null {
  const name = asStr(senderObj.name).trim();
  if (!name) return null;

  const codemeli = asStr(senderObj.codemeli).trim();
  const phone = asStr(senderObj.phone).trim();
  const postal_code = asStr(senderObj.postal_code).trim();
  const address = asStr(senderObj.address).trim();

  const normName = normalizeTextForMatch(name);
  const normCode = normalizeDigitsForMatch(codemeli);
  const normPhone = normalizeDigitsForMatch(phone);

  const existingRows = db
    .prepare('SELECT id, name, codemeli, phone FROM senders')
    .all() as Array<{ id: number; name: string; codemeli: string; phone: string }>;

  const found = existingRows.some((r) => {
    const rName = normalizeTextForMatch(r.name);
    const rCode = normalizeDigitsForMatch(r.codemeli);
    const rPhone = normalizeDigitsForMatch(r.phone);
    if (normCode && rCode && normCode === rCode) return true;
    if (rName === normName) {
      if (!normCode && !normPhone) return true;
      if (normPhone && rPhone === normPhone) return true;
      if (normCode && rCode === normCode) return true;
    }
    return false;
  });

  if (found) return null;

  const res = db
    .prepare(
      'INSERT INTO senders (name, codemeli, phone, postal_code, address) VALUES (?, ?, ?, ?, ?)'
    )
    .run(name, codemeli, phone, postal_code, address);

  return {
    id: Number(res.lastInsertRowid),
    name,
    codemeli,
    phone,
    postal_code,
    address,
  };
}

function ensureReciverExistsTx(
  db: Database.Database,
  reciverObj: Record<string, unknown>
): Record<string, unknown> | null {
  const name = asStr(reciverObj.name).trim();
  if (!name) return null;

  const codemeli = asStr(reciverObj.codemeli).trim();
  const phone = asStr(reciverObj.phone).trim();
  const postal_code = asStr(reciverObj.postal_code).trim();
  const address = asStr(reciverObj.address).trim();

  const normName = normalizeTextForMatch(name);
  const normCode = normalizeDigitsForMatch(codemeli);
  const normPhone = normalizeDigitsForMatch(phone);

  const existingRows = db
    .prepare('SELECT id, name, codemeli, phone FROM recivers')
    .all() as Array<{ id: number; name: string; codemeli: string; phone: string }>;

  const found = existingRows.some((r) => {
    const rName = normalizeTextForMatch(r.name);
    const rCode = normalizeDigitsForMatch(r.codemeli);
    const rPhone = normalizeDigitsForMatch(r.phone);
    if (normCode && rCode && normCode === rCode) return true;
    if (rName === normName) {
      if (!normCode && !normPhone) return true;
      if (normPhone && rPhone === normPhone) return true;
      if (normCode && rCode === normCode) return true;
    }
    return false;
  });

  if (found) return null;

  const res = db
    .prepare(
      'INSERT INTO recivers (name, codemeli, phone, postal_code, address) VALUES (?, ?, ?, ?, ?)'
    )
    .run(name, codemeli, phone, postal_code, address);

  return {
    id: Number(res.lastInsertRowid),
    name,
    codemeli,
    phone,
    postal_code,
    address,
  };
}

function ensureDriverExistsTx(
  db: Database.Database,
  driverObj: Record<string, unknown>
): Record<string, unknown> | null {
  const name = asStr(driverObj.name).trim();
  if (!name) return null;

  const license_number = asStr(driverObj.license_number).trim();
  const driver_smart_number = asStr(driverObj.driver_smart_number).trim();
  const codemeli = asStr(driverObj.codemeli).trim();
  const phone = asStr(driverObj.phone).trim();
  const vehicle_type = asStr(driverObj.vehicle_type).trim();
  const vehicle_usage = asStr(driverObj.vehicle_usage).trim();
  const plate_number = asStr(driverObj.plate_number).trim();
  const vehicle_smart_number = asStr(driverObj.vehicle_smart_number).trim();

  const normName = normalizeTextForMatch(name);
  const normCode = normalizeDigitsForMatch(codemeli);
  const normPhone = normalizeDigitsForMatch(phone);

  const existingRows = db
    .prepare('SELECT id, name, codemeli, phone FROM drivers')
    .all() as Array<{ id: number; name: string; codemeli: string; phone: string }>;

  const found = existingRows.some((r) => {
    const rName = normalizeTextForMatch(r.name);
    const rCode = normalizeDigitsForMatch(r.codemeli);
    const rPhone = normalizeDigitsForMatch(r.phone);
    if (normCode && rCode && normCode === rCode) return true;
    if (rName === normName) {
      if (!normCode && !normPhone) return true;
      if (normPhone && rPhone === normPhone) return true;
      if (normCode && rCode === normCode) return true;
    }
    return false;
  });

  if (found) return null;

  const res = db
    .prepare(
      `INSERT INTO drivers (
        name, license_number, driver_smart_number, codemeli, phone,
        vehicle_type, vehicle_usage, plate_number, vehicle_smart_number
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      name,
      license_number,
      driver_smart_number,
      codemeli,
      phone,
      vehicle_type,
      vehicle_usage,
      plate_number,
      vehicle_smart_number
    );

  return {
    id: Number(res.lastInsertRowid),
    name,
    license_number,
    driver_smart_number,
    codemeli,
    phone,
    vehicle_type,
    vehicle_usage,
    plate_number,
    vehicle_smart_number,
  };
}

export function createBarnamehInDb(
  waybillNumber: string,
  data: Record<string, unknown>
): {
  status: string;
  id?: number;
  addedSender?: Record<string, unknown> | null;
  addedReciver?: Record<string, unknown> | null;
  addedDriver?: Record<string, unknown> | null;
} {
  const db = getSqliteDb();
  return db.transaction(() => {
    const existing = db
      .prepare('SELECT id FROM barnamehs WHERE waybill_number = ?')
      .get(waybillNumber) as { id: number } | undefined;

    if (existing) {
      return { status: STATUS.BARNAMEH_EXIST };
    }

    const senderObj = asRecord(data.sender);
    const reciverObj = asRecord(data.reciver);
    const driverObj = asRecord(data.driver_vehicle);

    const res = db
      .prepare(
        `INSERT INTO barnamehs (
          waybill_number, base_json, sender_json, reciver_json,
          driver_vehicle_json, cargo_json, payment_json
        ) VALUES (?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        waybillNumber,
        JSON.stringify(data.base ?? {}),
        JSON.stringify(senderObj),
        JSON.stringify(reciverObj),
        JSON.stringify(driverObj),
        JSON.stringify(data.cargo ?? {}),
        JSON.stringify(data.payment ?? {})
      );

    syncLastWaybillSetting(db);

    const addedSender = ensureSenderExistsTx(db, senderObj);
    const addedReciver = ensureReciverExistsTx(db, reciverObj);
    const addedDriver = ensureDriverExistsTx(db, driverObj);

    return {
      status: STATUS.ADD_BARNAMEH_SUCCESS,
      id: Number(res.lastInsertRowid),
      addedSender,
      addedReciver,
      addedDriver,
    };
  })();
}

export function updateBarnamehInDb(
  id: number,
  waybillNumber: string,
  data: Record<string, unknown>
): { status: string; id?: number } {
  const db = getSqliteDb();
  return db.transaction(() => {
    const target = db.prepare('SELECT id FROM barnamehs WHERE id = ?').get(id) as
      | { id: number }
      | undefined;
    if (!target) {
      return { status: STATUS.UPDATE_BARNAMEH_FAILED };
    }

    const duplicate = db
      .prepare('SELECT id FROM barnamehs WHERE waybill_number = ? AND id != ?')
      .get(waybillNumber, id) as { id: number } | undefined;
    if (duplicate) {
      return { status: STATUS.BARNAMEH_EXIST };
    }

    db.prepare(
      `UPDATE barnamehs
       SET waybill_number = ?, base_json = ?, sender_json = ?, reciver_json = ?,
           driver_vehicle_json = ?, cargo_json = ?, payment_json = ?, updated_at = datetime('now')
       WHERE id = ?`
    ).run(
      waybillNumber,
      JSON.stringify(data.base ?? {}),
      JSON.stringify(data.sender ?? {}),
      JSON.stringify(data.reciver ?? {}),
      JSON.stringify(data.driver_vehicle ?? {}),
      JSON.stringify(data.cargo ?? {}),
      JSON.stringify(data.payment ?? {}),
      id
    );

    syncLastWaybillSetting(db);

    return {
      status: STATUS.UPDATE_BARNAMEH_SUCCESS,
      id,
    };
  })();
}

export function deleteBarnamehInDb(id: number): boolean {
  const db = getSqliteDb();
  return db.transaction(() => {
    const res = db.prepare('DELETE FROM barnamehs WHERE id = ?').run(id);
    if (res.changes > 0) {
      syncLastWaybillSetting(db);
      return true;
    }
    return false;
  })();
}

// --- Drivers ---

interface SqlDriverRow {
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

export function listDrivers(order: 'asc' | 'desc' = 'asc'): EntityRecord[] {
  const db = getSqliteDb();
  const sql =
    order === 'desc'
      ? 'SELECT * FROM drivers ORDER BY id DESC'
      : 'SELECT * FROM drivers ORDER BY id ASC';
  const rows = db.prepare(sql).all() as SqlDriverRow[];
  return rows.map((r) => ({
    id: r.id,
    data: {
      name: r.name,
      license_number: r.license_number,
      driver_smart_number: r.driver_smart_number,
      codemeli: r.codemeli,
      phone: r.phone,
      vehicle_type: r.vehicle_type,
      vehicle_usage: r.vehicle_usage,
      plate_number: r.plate_number,
      vehicle_smart_number: r.vehicle_smart_number,
    },
  }));
}

export function createDriverInDb(data: Record<string, unknown>): number {
  const db = getSqliteDb();
  const res = db
    .prepare(
      `INSERT INTO drivers (
        name, license_number, driver_smart_number, codemeli, phone,
        vehicle_type, vehicle_usage, plate_number, vehicle_smart_number
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      asStr(data.name),
      asStr(data.license_number),
      asStr(data.driver_smart_number),
      asStr(data.codemeli),
      asStr(data.phone),
      asStr(data.vehicle_type),
      asStr(data.vehicle_usage),
      asStr(data.plate_number),
      asStr(data.vehicle_smart_number)
    );
  return Number(res.lastInsertRowid);
}

export function updateDriverInDb(id: number, data: Record<string, unknown>): boolean {
  const db = getSqliteDb();
  const res = db
    .prepare(
      `UPDATE drivers SET
        name = ?, license_number = ?, driver_smart_number = ?, codemeli = ?, phone = ?,
        vehicle_type = ?, vehicle_usage = ?, plate_number = ?, vehicle_smart_number = ?
       WHERE id = ?`
    )
    .run(
      asStr(data.name),
      asStr(data.license_number),
      asStr(data.driver_smart_number),
      asStr(data.codemeli),
      asStr(data.phone),
      asStr(data.vehicle_type),
      asStr(data.vehicle_usage),
      asStr(data.plate_number),
      asStr(data.vehicle_smart_number),
      id
    );
  return res.changes > 0;
}

export function deleteDriverInDb(id: number): boolean {
  const db = getSqliteDb();
  const res = db.prepare('DELETE FROM drivers WHERE id = ?').run(id);
  return res.changes > 0;
}

// --- Recivers ---

interface SqlContactRow {
  id: number;
  name: string;
  codemeli: string;
  phone: string;
  postal_code: string;
  address: string;
}

export function listRecivers(order: 'asc' | 'desc' = 'asc'): EntityRecord[] {
  const db = getSqliteDb();
  const sql =
    order === 'desc'
      ? 'SELECT * FROM recivers ORDER BY id DESC'
      : 'SELECT * FROM recivers ORDER BY id ASC';
  const rows = db.prepare(sql).all() as SqlContactRow[];
  return rows.map((r) => ({
    id: r.id,
    data: {
      name: r.name,
      codemeli: r.codemeli,
      phone: r.phone,
      postal_code: r.postal_code,
      address: r.address,
    },
  }));
}

export function createReciverInDb(data: Record<string, unknown>): number {
  const db = getSqliteDb();
  const res = db
    .prepare(
      'INSERT INTO recivers (name, codemeli, phone, postal_code, address) VALUES (?, ?, ?, ?, ?)'
    )
    .run(
      asStr(data.name),
      asStr(data.codemeli),
      asStr(data.phone),
      asStr(data.postal_code),
      asStr(data.address)
    );
  return Number(res.lastInsertRowid);
}

export function updateReciverInDb(id: number, data: Record<string, unknown>): boolean {
  const db = getSqliteDb();
  const res = db
    .prepare(
      'UPDATE recivers SET name = ?, codemeli = ?, phone = ?, postal_code = ?, address = ? WHERE id = ?'
    )
    .run(
      asStr(data.name),
      asStr(data.codemeli),
      asStr(data.phone),
      asStr(data.postal_code),
      asStr(data.address),
      id
    );
  return res.changes > 0;
}

export function deleteReciverInDb(id: number): boolean {
  const db = getSqliteDb();
  const res = db.prepare('DELETE FROM recivers WHERE id = ?').run(id);
  return res.changes > 0;
}

// --- Senders ---

export function listSenders(order: 'asc' | 'desc' = 'asc'): EntityRecord[] {
  const db = getSqliteDb();
  const sql =
    order === 'desc'
      ? 'SELECT * FROM senders ORDER BY id DESC'
      : 'SELECT * FROM senders ORDER BY id ASC';
  const rows = db.prepare(sql).all() as SqlContactRow[];
  return rows.map((r) => ({
    id: r.id,
    data: {
      name: r.name,
      codemeli: r.codemeli,
      phone: r.phone,
      postal_code: r.postal_code,
      address: r.address,
    },
  }));
}

export function createSenderInDb(data: Record<string, unknown>): number {
  const db = getSqliteDb();
  const res = db
    .prepare(
      'INSERT INTO senders (name, codemeli, phone, postal_code, address) VALUES (?, ?, ?, ?, ?)'
    )
    .run(
      asStr(data.name),
      asStr(data.codemeli),
      asStr(data.phone),
      asStr(data.postal_code),
      asStr(data.address)
    );
  return Number(res.lastInsertRowid);
}

export function updateSenderInDb(id: number, data: Record<string, unknown>): boolean {
  const db = getSqliteDb();
  const res = db
    .prepare(
      'UPDATE senders SET name = ?, codemeli = ?, phone = ?, postal_code = ?, address = ? WHERE id = ?'
    )
    .run(
      asStr(data.name),
      asStr(data.codemeli),
      asStr(data.phone),
      asStr(data.postal_code),
      asStr(data.address),
      id
    );
  return res.changes > 0;
}

export function deleteSenderInDb(id: number): boolean {
  const db = getSqliteDb();
  const res = db.prepare('DELETE FROM senders WHERE id = ?').run(id);
  return res.changes > 0;
}

// --- Insurance Policies ---

export function listInsurancePolicies(): InsurancePolicyRecord[] {
  const db = getSqliteDb();
  return db
    .prepare(
      'SELECT id, insurance_name, contract_number FROM insurance_policies ORDER BY id ASC'
    )
    .all() as InsurancePolicyRecord[];
}

export function createInsurancePolicyInDb(
  insuranceName: string,
  contractNumber: string
): { created?: InsurancePolicyRecord; duplicate?: boolean } {
  const db = getSqliteDb();
  const cleanName = insuranceName.trim();
  const cleanContract = contractNumber.trim();

  const existing = db
    .prepare(
      'SELECT id, insurance_name, contract_number FROM insurance_policies WHERE insurance_name = ? AND contract_number = ?'
    )
    .get(cleanName, cleanContract) as InsurancePolicyRecord | undefined;

  if (existing) {
    return { duplicate: true };
  }

  const res = db
    .prepare('INSERT INTO insurance_policies (insurance_name, contract_number) VALUES (?, ?)')
    .run(cleanName, cleanContract);

  return {
    created: {
      id: Number(res.lastInsertRowid),
      insurance_name: cleanName,
      contract_number: cleanContract,
    },
  };
}

export function deleteInsurancePolicyInDb(id: number): boolean {
  const db = getSqliteDb();
  const res = db.prepare('DELETE FROM insurance_policies WHERE id = ?').run(id);
  return res.changes > 0;
}

