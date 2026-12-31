import { NextResponse } from 'next/server';
import {
  countActiveAdminsExcluding,
  countUsers,
  createBarnamehInDb,
  createDriverInDb,
  createInsurancePolicyInDb,
  createReciverInDb,
  createSenderInDb,
  createUserInDb,
  deleteBarnamehInDb,
  deleteDriverInDb,
  deleteInsurancePolicyInDb,
  deleteReciverInDb,
  deleteSenderInDb,
  deleteUserInDb,
  findUserById,
  findUserByUsername,
  getAllSettingsState,
  getLastWaybillNumber,
  listBarnamehs,
  listDrivers,
  listInsurancePolicies,
  listRecivers,
  listSenders,
  listUsers,
  ServerUserRole,
  SettingsState,
  STATUS,
  updateBarnamehInDb,
  updateDriverInDb,
  updateReciverInDb,
  updateSenderInDb,
  updateSettingsState,
  updateUserInDb,
} from '@/lib/server/db';
import {
  checkRateLimit,
  clearFailedAttempts,
  clearSessionCookie,
  extractSessionToken,
  getAttemptKey,
  getDummyPasswordHash,
  hasEnvAdmin,
  hashPassword,
  jsonNoStore,
  needsFirstRunSetup,
  recordFailedAttempt,
  requireAdmin,
  requireAuth,
  revokeToken,
  sanitizeUser,
  setSessionCookie,
  signAuthToken,
  timingSafeEqualStrings,
  verifyAuthToken,
  verifyPassword,
} from '@/lib/server/auth';

type RouteContext = {
  params: Promise<{ slug?: string[] }>;
};

const READ_ONLY_MANAGER_ACTIONS = new Set([
  'get_barnameh',
  'last_waybill_number',
  'get_driver',
  'get_reciver',
  'get_sender',
]);

function buildBootstrapPayload(role: ServerUserRole) {
  const senders = listSenders('desc').map((item) => ({ id: item.id, ...item.data }));
  const drivers = listDrivers('desc').map((item) => ({ id: item.id, ...item.data }));
  const recivers = listRecivers('desc').map((item) => ({ id: item.id, ...item.data }));
  const barnamehs = listBarnamehs('desc').map((item) => ({ id: item.id, ...item.data }));
  const users = role === 'admin' ? listUsers().map(sanitizeUser) : [];
  const insurancePolicies = listInsurancePolicies();

  return {
    settings: getAllSettingsState(),
    lastWaybillNumber: getLastWaybillNumber(),
    senders,
    drivers,
    recivers,
    barnamehs,
    users,
    insurancePolicies,
  };
}

async function readJsonBody(req: Request): Promise<Record<string, unknown> | null> {
  try {
    return (await req.json()) as Record<string, unknown>;
  } catch {
    return null;
  }
}

function handleManagerAction(
  action: string,
  body: Record<string, unknown>,
  role: ServerUserRole
) {
  if (role === 'viewer' && !READ_ONLY_MANAGER_ACTIONS.has(action)) {
    return jsonNoStore({ error: 'حساب کاربری شما فقط دسترسی مشاهده دارد' }, 403);
  }

  switch (action) {
    case 'get_barnameh': {
      const list = listBarnamehs('asc').map((item) => ({
        Id: String(item.id),
        Data: item.data,
      }));
      return jsonNoStore({
        Status: STATUS.GET_BARNAMEH_SUCCESS,
        Data: list,
      });
    }

    case 'add_barnameh': {
      const data = body.Data as Record<string, unknown> | undefined;
      const waybillNumber = body.waybill_number;
      if (!data || !waybillNumber) {
        return jsonNoStore({ Status: STATUS.ADD_BARNAMEH_FAILED }, 400);
      }

      const trimmedWaybill = String(waybillNumber).trim();
      if (!trimmedWaybill) {
        return jsonNoStore({ Status: STATUS.ADD_BARNAMEH_FAILED }, 400);
      }

      const result = createBarnamehInDb(trimmedWaybill, data);
      if (result.status === STATUS.BARNAMEH_EXIST) {
        return jsonNoStore({ Status: STATUS.BARNAMEH_EXIST });
      }

      return jsonNoStore({
        Status: STATUS.ADD_BARNAMEH_SUCCESS,
        Id: String(result.id),
        addedSender: result.addedSender ?? null,
        addedReciver: result.addedReciver ?? null,
        addedDriver: result.addedDriver ?? null,
      });
    }

    case 'update_barnameh': {
      const data = body.Data as Record<string, unknown> | undefined;
      const waybillNumber = body.waybill_number;
      const id = Number(data?.Id ?? data?.id);
      if (!Number.isInteger(id) || id <= 0 || !data) {
        return jsonNoStore({ Status: STATUS.UPDATE_BARNAMEH_FAILED });
      }

      const trimmedWaybill = String(waybillNumber ?? '').trim();
      if (!trimmedWaybill) {
        return jsonNoStore({ Status: STATUS.UPDATE_BARNAMEH_FAILED });
      }

      const result = updateBarnamehInDb(id, trimmedWaybill, data);
      if (result.status !== STATUS.UPDATE_BARNAMEH_SUCCESS) {
        return jsonNoStore({ Status: result.status });
      }

      return jsonNoStore({
        Status: STATUS.UPDATE_BARNAMEH_SUCCESS,
        Id: String(id),
      });
    }

    case 'delete_barnameh': {
      const id = Number(body.Id);
      if (!Number.isInteger(id) || id <= 0 || !deleteBarnamehInDb(id)) {
        return jsonNoStore({ Status: STATUS.DELETE_BARNAMEH_FAILED });
      }
      return jsonNoStore({
        Status: STATUS.DELETE_BARNAMEH_SUCCESS,
        Id: String(id),
      });
    }

    case 'last_waybill_number': {
      return jsonNoStore({
        Status: STATUS.GET_LAST_WAYBILL_NUMBER_SUCCESS,
        Id: String(getLastWaybillNumber()),
      });
    }

    case 'get_driver': {
      const list = listDrivers('asc').map((item) => ({
        Id: String(item.id),
        Data: item.data,
      }));
      return jsonNoStore({
        Status: STATUS.GET_DRIVER_SUCCESS,
        Data: list,
      });
    }

    case 'add_driver': {
      const data = body.Data as Record<string, unknown> | undefined;
      if (!data || !data.name || !data.phone) {
        return jsonNoStore({ Status: STATUS.ADD_DRIVER_FAILED });
      }
      const id = createDriverInDb(data);
      return jsonNoStore({
        Status: STATUS.ADD_DRIVER_SUCCESS,
        Id: String(id),
      });
    }

    case 'update_driver': {
      const data = body.Data as Record<string, unknown> | undefined;
      const id = Number(data?.Id ?? data?.id);
      if (!Number.isInteger(id) || id <= 0 || !data || !updateDriverInDb(id, data)) {
        return jsonNoStore({ Status: STATUS.UPDATE_DRIVER_FAILED });
      }
      return jsonNoStore({
        Status: STATUS.UPDATE_DRIVER_SUCCESS,
        Id: String(id),
      });
    }

    case 'delete_driver': {
      const id = Number(body.Id);
      if (!Number.isInteger(id) || id <= 0 || !deleteDriverInDb(id)) {
        return jsonNoStore({ Status: STATUS.DELETE_DRIVER_FAILED });
      }
      return jsonNoStore({
        Status: STATUS.DELETE_DRIVER_SUCCESS,
        Id: String(id),
      });
    }

    case 'get_reciver': {
      const list = listRecivers('asc').map((item) => ({
        Id: String(item.id),
        Data: item.data,
      }));
      return jsonNoStore({
        Status: STATUS.GET_RECIVER_SUCCESS,
        Data: list,
      });
    }

    case 'add_reciver': {
      const data = body.Data as Record<string, unknown> | undefined;
      if (!data || !data.name || !data.phone) {
        return jsonNoStore({ Status: STATUS.ADD_RECIVER_FAILED });
      }
      const id = createReciverInDb(data);
      return jsonNoStore({
        Status: STATUS.ADD_RECIVER_SUCCESS,
        Id: String(id),
      });
    }

    case 'update_reciver': {
      const data = body.Data as Record<string, unknown> | undefined;
      const id = Number(data?.Id ?? data?.id);
      if (!Number.isInteger(id) || id <= 0 || !data || !updateReciverInDb(id, data)) {
        return jsonNoStore({ Status: STATUS.UPDATE_RECIVER_FAILED });
      }
      return jsonNoStore({
        Status: STATUS.UPDATE_RECIVER_SUCCESS,
        Id: String(id),
      });
    }

    case 'delete_reciver': {
      const id = Number(body.Id);
      if (!Number.isInteger(id) || id <= 0 || !deleteReciverInDb(id)) {
        return jsonNoStore({ Status: STATUS.DELETE_RECIVER_FAILED });
      }
      return jsonNoStore({
        Status: STATUS.DELETE_RECIVER_SUCCESS,
        Id: String(id),
      });
    }

    case 'get_sender': {
      const list = listSenders('asc').map((item) => ({
        Id: String(item.id),
        Data: item.data,
      }));
      return jsonNoStore({
        Status: STATUS.GET_SENDER_SUCCESS,
        Data: list,
      });
    }

    case 'add_sender': {
      const data = body.Data as Record<string, unknown> | undefined;
      if (!data || !data.name || !data.phone) {
        return jsonNoStore({ Status: STATUS.ADD_SENDER_FAILED });
      }
      const id = createSenderInDb(data);
      return jsonNoStore({
        Status: STATUS.ADD_SENDER_SUCCESS,
        Id: String(id),
      });
    }

    case 'update_sender': {
      const data = body.Data as Record<string, unknown> | undefined;
      const id = Number(data?.Id ?? data?.id);
      if (!Number.isInteger(id) || id <= 0 || !data || !updateSenderInDb(id, data)) {
        return jsonNoStore({ Status: STATUS.UPDATE_SENDER_FAILED });
      }
      return jsonNoStore({
        Status: STATUS.UPDATE_SENDER_SUCCESS,
        Id: String(id),
      });
    }

    case 'delete_sender': {
      const id = Number(body.Id);
      if (!Number.isInteger(id) || id <= 0 || !deleteSenderInDb(id)) {
        return jsonNoStore({ Status: STATUS.DELETE_SENDER_FAILED });
      }
      return jsonNoStore({
        Status: STATUS.DELETE_SENDER_SUCCESS,
        Id: String(id),
      });
    }

    default:
      return jsonNoStore({ error: 'مسیر درخواستی معتبر نیست' }, 404);
  }
}

export async function GET(req: Request, context: RouteContext) {
  const { slug = [] } = await context.params;
  const routeKey = slug.join('/');

  if (routeKey === 'health') {
    try {
      countUsers();
      return NextResponse.json({ ok: true });
    } catch {
      return NextResponse.json({ ok: false }, { status: 500 });
    }
  }

  if (routeKey === 'auth/status') {
    const token = extractSessionToken(req);
    const verified = token ? verifyAuthToken(token) : null;
    return jsonNoStore({
      needsSetup: needsFirstRunSetup(),
      authenticated: Boolean(verified),
      user: verified?.user,
    });
  }

  if (routeKey === 'bootstrap') {
    const auth = requireAuth(req);
    if ('response' in auth) return auth.response;
    return jsonNoStore(buildBootstrapPayload(auth.user.role));
  }

  if (routeKey === 'settings') {
    const auth = requireAuth(req);
    if ('response' in auth) return auth.response;
    return jsonNoStore(getAllSettingsState());
  }

  if (routeKey === 'insurance-policies') {
    const auth = requireAuth(req);
    if ('response' in auth) return auth.response;
    return jsonNoStore({ insurancePolicies: listInsurancePolicies() });
  }

  if (routeKey === 'users') {
    const auth = requireAdmin(req);
    if ('response' in auth) return auth.response;
    return jsonNoStore({ users: listUsers().map(sanitizeUser) });
  }

  return jsonNoStore({ error: 'مسیر درخواستی یافت نشد' }, 404);
}

export async function POST(req: Request, context: RouteContext) {
  const { slug = [] } = await context.params;
  const routeKey = slug.join('/');

  if (routeKey === 'auth/setup') {
    if (!needsFirstRunSetup()) {
      return jsonNoStore({ error: 'حساب مدیر قبلاً ایجاد شده است' }, 403);
    }

    const body = await readJsonBody(req);
    if (!body) {
      return jsonNoStore({ error: 'درخواست نامعتبر است' }, 400);
    }

    const cleanUser = typeof body.username === 'string' ? body.username.trim() : '';
    const cleanName = typeof body.fullName === 'string' ? body.fullName.trim() : '';
    const rawPass = typeof body.password === 'string' ? body.password : '';

    if (!/^[a-zA-Z0-9._-]{3,32}$/.test(cleanUser)) {
      return jsonNoStore(
        { error: 'نام کاربری باید بین ۳ تا ۳۲ کاراکتر (حروف انگلیسی، عدد، نقطه یا خط تیره) باشد' },
        400
      );
    }
    if (cleanName.length < 2 || cleanName.length > 64) {
      return jsonNoStore({ error: 'نام و نام خانوادگی مدیر را وارد کنید' }, 400);
    }
    if (rawPass.length < 8 || rawPass.length > 128) {
      return jsonNoStore({ error: 'رمز عبور باید حداقل ۸ کاراکتر باشد' }, 400);
    }

    const newUser = createUserInDb({
      username: cleanUser.toLowerCase(),
      fullName: cleanName,
      role: 'admin',
      passwordHash: hashPassword(rawPass),
      isActive: true,
      createdAt: new Date().toISOString(),
    });

    const publicUser = {
      id: newUser.id,
      username: newUser.username,
      fullName: newUser.fullName,
      role: newUser.role,
    };
    const token = signAuthToken({ ...publicUser, tokenVersion: newUser.tokenVersion });
    const res = jsonNoStore({
      token,
      user: publicUser,
      bootstrap: buildBootstrapPayload(newUser.role),
    });
    return setSessionCookie(res, token, req);
  }

  if (routeKey === 'auth/login') {
    const body = (await readJsonBody(req)) ?? {};
    const cleanUser = typeof body.username === 'string' ? body.username.trim().toLowerCase() : '';
    const rawPass = typeof body.password === 'string' ? body.password : '';

    const attemptKey = getAttemptKey(req, cleanUser);
    const retryAfterSec = checkRateLimit(attemptKey);
    if (retryAfterSec !== null) {
      return jsonNoStore(
        {
          error: `تعداد تلاش‌های ناموفق بیش از حد مجاز است. لطفاً ${retryAfterSec} ثانیه دیگر تلاش کنید.`,
        },
        429
      );
    }

    if (!cleanUser || !rawPass || rawPass.length > 128) {
      recordFailedAttempt(attemptKey);
      return jsonNoStore({ error: 'نام کاربری یا رمز عبور نادرست است' }, 401);
    }

    if (hasEnvAdmin()) {
      const envAdminUser = (process.env.ADMIN_USERNAME?.trim() || 'admin').toLowerCase();
      const envAdminPass = process.env.ADMIN_PASSWORD!.trim();
      if (
        timingSafeEqualStrings(cleanUser, envAdminUser) &&
        timingSafeEqualStrings(rawPass, envAdminPass)
      ) {
        clearFailedAttempts(attemptKey);
        const publicUser = {
          id: 0,
          username: envAdminUser,
          fullName: 'مدیر سامانه',
          role: 'admin' as ServerUserRole,
        };
        const token = signAuthToken(publicUser);
        const res = jsonNoStore({
          token,
          user: publicUser,
          bootstrap: buildBootstrapPayload(publicUser.role),
        });
        return setSessionCookie(res, token, req);
      }
    }

    const matchedUser = findUserByUsername(cleanUser);
    const hashToCheck = matchedUser ? matchedUser.passwordHash : getDummyPasswordHash();
    const isPasswordValid = verifyPassword(rawPass, hashToCheck);

    if (!matchedUser || !matchedUser.isActive || !isPasswordValid) {
      recordFailedAttempt(attemptKey);
      return jsonNoStore({ error: 'نام کاربری یا رمز عبور نادرست است' }, 401);
    }

    clearFailedAttempts(attemptKey);
    const publicUser = {
      id: matchedUser.id,
      username: matchedUser.username,
      fullName: matchedUser.fullName,
      role: matchedUser.role,
    };
    const token = signAuthToken({
      ...publicUser,
      tokenVersion: matchedUser.tokenVersion,
    });
    const res = jsonNoStore({
      token,
      user: publicUser,
      bootstrap: buildBootstrapPayload(publicUser.role),
    });
    return setSessionCookie(res, token, req);
  }

  if (routeKey === 'auth/logout') {
    const token = extractSessionToken(req);
    if (token) {
      const verified = verifyAuthToken(token);
      if (verified) {
        revokeToken(verified.jti, verified.exp);
      }
    }
    const res = jsonNoStore({ ok: true });
    return clearSessionCookie(res, req);
  }

  if (routeKey === 'settings') {
    const auth = requireAuth(req);
    if ('response' in auth) return auth.response;
    if (auth.user.role === 'viewer') {
      return jsonNoStore({ error: 'حساب کاربری شما فقط دسترسی مشاهده دارد' }, 403);
    }

    const body = (await readJsonBody(req)) ?? {};
    const partial: Partial<SettingsState> = {};
    if (typeof body.phone_1 === 'string') partial.phone_1 = body.phone_1;
    if (typeof body.phone_2 === 'string') partial.phone_2 = body.phone_2;
    if (typeof body.phone_3 === 'string') partial.phone_3 = body.phone_3;
    if (typeof body.company_title === 'string') {
      partial.company_title = body.company_title.trim().slice(0, 120);
    }
    if (typeof body.company_subtitle === 'string') {
      partial.company_subtitle = body.company_subtitle.trim().slice(0, 180);
    }
    if (typeof body.contract_number === 'string') partial.contract_number = body.contract_number;

    const settings = updateSettingsState(partial);
    return jsonNoStore({ ok: true, settings });
  }

  if (routeKey === 'insurance-policies') {
    const auth = requireAuth(req);
    if ('response' in auth) return auth.response;
    if (auth.user.role === 'viewer') {
      return jsonNoStore({ error: 'حساب کاربری شما فقط دسترسی مشاهده دارد' }, 403);
    }

    const body = await readJsonBody(req);
    if (!body) {
      return jsonNoStore({ error: 'درخواست نامعتبر است' }, 400);
    }

    const insuranceName = typeof body.insurance_name === 'string' ? body.insurance_name.trim() : '';
    const contractNumber =
      typeof body.contract_number === 'string' ? body.contract_number.trim() : '';

    if (insuranceName.length < 2 || insuranceName.length > 80) {
      return jsonNoStore({ error: 'نام شرکت بیمه را وارد کنید' }, 400);
    }
    if (contractNumber.length < 1 || contractNumber.length > 80) {
      return jsonNoStore({ error: 'شماره قرارداد را وارد کنید' }, 400);
    }

    const result = createInsurancePolicyInDb(insuranceName, contractNumber);
    if (result.duplicate || !result.created) {
      return jsonNoStore({ error: 'این بیمه و شماره قرارداد قبلاً ثبت شده است' }, 409);
    }

    return jsonNoStore({ policy: result.created }, 201);
  }

  if (routeKey === 'users') {
    const auth = requireAdmin(req);
    if ('response' in auth) return auth.response;

    const body = await readJsonBody(req);
    if (!body) {
      return jsonNoStore({ error: 'درخواست نامعتبر است' }, 400);
    }

    const { username, fullName, password, role } = body;
    const cleanUser = typeof username === 'string' ? username.trim().toLowerCase() : '';
    const cleanName = typeof fullName === 'string' ? fullName.trim() : '';
    const rawPass = typeof password === 'string' ? password : '';
    const targetRole: ServerUserRole =
      role === 'admin' || role === 'operator' || role === 'viewer' ? role : 'operator';

    if (role !== undefined && role !== 'admin' && role !== 'operator' && role !== 'viewer') {
      return jsonNoStore({ error: 'نقش کاربری انتخاب‌شده معتبر نیست' }, 400);
    }
    if (!/^[a-zA-Z0-9._-]{3,32}$/.test(cleanUser)) {
      return jsonNoStore(
        { error: 'نام کاربری باید بین ۳ تا ۳۲ کاراکتر (حروف انگلیسی، عدد، نقطه یا خط تیره) باشد' },
        400
      );
    }
    if (cleanName.length < 2 || cleanName.length > 64) {
      return jsonNoStore({ error: 'نام و نام خانوادگی کاربر را وارد کنید' }, 400);
    }
    if (rawPass.length < 8 || rawPass.length > 128) {
      return jsonNoStore({ error: 'رمز عبور باید حداقل ۸ کاراکتر باشد' }, 400);
    }

    const envAdminUser = hasEnvAdmin()
      ? (process.env.ADMIN_USERNAME?.trim() || 'admin').toLowerCase()
      : null;
    const duplicate =
      Boolean(findUserByUsername(cleanUser)) || Boolean(envAdminUser && cleanUser === envAdminUser);

    if (duplicate) {
      return jsonNoStore({ error: 'این نام کاربری قبلاً ثبت شده است' }, 409);
    }

    const createdUser = createUserInDb({
      username: cleanUser,
      fullName: cleanName,
      role: targetRole,
      passwordHash: hashPassword(rawPass),
      isActive: true,
      createdAt: new Date().toISOString(),
    });

    return jsonNoStore({ user: sanitizeUser(createdUser) }, 201);
  }

  if (slug[0] === 'manager' && slug.length === 2) {
    const auth = requireAuth(req);
    if ('response' in auth) return auth.response;
    const body = (await readJsonBody(req)) ?? {};
    return handleManagerAction(slug[1], body, auth.user.role);
  }

  return jsonNoStore({ error: 'مسیر درخواستی یافت نشد' }, 404);
}

export async function PATCH(req: Request, context: RouteContext) {
  const { slug = [] } = await context.params;
  if (slug[0] !== 'users' || slug.length !== 2) {
    return jsonNoStore({ error: 'مسیر درخواستی یافت نشد' }, 404);
  }

  const auth = requireAdmin(req);
  if ('response' in auth) return auth.response;

  const id = Number(slug[1]);
  const existing = Number.isInteger(id) && id > 0 ? findUserById(id) : null;
  if (!existing) {
    return jsonNoStore({ error: 'کاربر مورد نظر یافت نشد' }, 404);
  }

  const body = await readJsonBody(req);
  if (!body) {
    return jsonNoStore({ error: 'درخواست نامعتبر است' }, 400);
  }

  const { username, fullName, role, isActive, password } = body;

  let nextUsername = existing.username;
  if (username !== undefined) {
    if (typeof username !== 'string') {
      return jsonNoStore({ error: 'نام کاربری معتبر نیست' }, 400);
    }
    const cleanUser = username.trim().toLowerCase();
    if (!/^[a-zA-Z0-9._-]{3,32}$/.test(cleanUser)) {
      return jsonNoStore(
        { error: 'نام کاربری باید بین ۳ تا ۳۲ کاراکتر (حروف انگلیسی، عدد، نقطه یا خط تیره) باشد' },
        400
      );
    }
    if (cleanUser !== existing.username) {
      const envAdminUser = hasEnvAdmin()
        ? (process.env.ADMIN_USERNAME?.trim() || 'admin').toLowerCase()
        : null;
      const existingByUsername = findUserByUsername(cleanUser);
      const duplicate =
        Boolean(existingByUsername && existingByUsername.id !== existing.id) ||
        Boolean(envAdminUser && cleanUser === envAdminUser);
      if (duplicate) {
        return jsonNoStore({ error: 'این نام کاربری قبلاً ثبت شده است' }, 409);
      }
      nextUsername = cleanUser;
    }
  }

  let nextFullName = existing.fullName;
  if (fullName !== undefined) {
    if (typeof fullName !== 'string' || fullName.trim().length < 2 || fullName.trim().length > 64) {
      return jsonNoStore({ error: 'نام و نام خانوادگی معتبر نیست' }, 400);
    }
    nextFullName = fullName.trim();
  }

  let nextRole: ServerUserRole = existing.role;
  if (role !== undefined) {
    if (role !== 'admin' && role !== 'operator' && role !== 'viewer') {
      return jsonNoStore({ error: 'نقش کاربری معتبر نیست' }, 400);
    }
    nextRole = role;
  }

  let nextIsActive = existing.isActive;
  if (isActive !== undefined) {
    if (typeof isActive !== 'boolean') {
      return jsonNoStore({ error: 'وضعیت حساب معتبر نیست' }, 400);
    }
    nextIsActive = isActive;
  }

  if (auth.user.id === existing.id) {
    if (!nextIsActive) {
      return jsonNoStore({ error: 'امکان غیرفعال کردن حساب کاربری خودتان وجود ندارد' }, 400);
    }
    if (nextRole !== 'admin') {
      return jsonNoStore({ error: 'امکان تغییر نقش حساب کاربری خودتان از مدیر وجود ندارد' }, 400);
    }
  }

  const otherAdmins = countActiveAdminsExcluding(existing.id);
  const activeAdminsAfter =
    otherAdmins + (nextRole === 'admin' && nextIsActive ? 1 : 0) + (hasEnvAdmin() ? 1 : 0);

  if (activeAdminsAfter < 1) {
    return jsonNoStore({ error: 'حداقل یک مدیر فعال باید در سامانه باقی بماند' }, 400);
  }

  let nextPasswordHash = existing.passwordHash;
  let nextTokenVersion = existing.tokenVersion;
  const usernameChanged = nextUsername !== existing.username;
  const passwordChanged = typeof password === 'string' && password.length > 0;

  if (passwordChanged) {
    if (password.length < 8 || password.length > 128) {
      return jsonNoStore({ error: 'رمز عبور جدید باید حداقل ۸ کاراکتر باشد' }, 400);
    }
    nextPasswordHash = hashPassword(password);
    nextTokenVersion += 1;
  } else if (
    usernameChanged ||
    nextRole !== existing.role ||
    nextIsActive !== existing.isActive
  ) {
    nextTokenVersion += 1;
  }

  let updated;
  try {
    updated = updateUserInDb(id, {
      username: nextUsername,
      fullName: nextFullName,
      role: nextRole,
      isActive: nextIsActive,
      passwordHash: nextPasswordHash,
      tokenVersion: nextTokenVersion,
    });
  } catch (err) {
    const code = (err as { code?: string } | null)?.code;
    if (code === 'SQLITE_CONSTRAINT_UNIQUE' || code === 'SQLITE_CONSTRAINT') {
      return jsonNoStore({ error: 'این نام کاربری قبلاً ثبت شده است' }, 409);
    }
    throw err;
  }

  if (!updated) {
    return jsonNoStore({ error: 'کاربر مورد نظر یافت نشد' }, 404);
  }

  if (auth.user.id === updated.id) {
    const token = signAuthToken({
      id: updated.id,
      username: updated.username,
      fullName: updated.fullName,
      role: updated.role,
      tokenVersion: updated.tokenVersion,
    });
    const res = jsonNoStore({ user: sanitizeUser(updated), token });
    return setSessionCookie(res, token, req);
  }

  return jsonNoStore({ user: sanitizeUser(updated) });
}

export async function DELETE(req: Request, context: RouteContext) {
  const { slug = [] } = await context.params;

  if (slug[0] === 'insurance-policies' && slug.length === 2) {
    const auth = requireAuth(req);
    if ('response' in auth) return auth.response;
    if (auth.user.role === 'viewer') {
      return jsonNoStore({ error: 'حساب کاربری شما فقط دسترسی مشاهده دارد' }, 403);
    }
    const id = Number(slug[1]);
    if (!Number.isInteger(id) || id <= 0) {
      return jsonNoStore({ error: 'شناسه بیمه معتبر نیست' }, 400);
    }
    const deleted = deleteInsurancePolicyInDb(id);
    if (!deleted) {
      return jsonNoStore({ error: 'مورد نظر یافت نشد' }, 404);
    }
    return jsonNoStore({ ok: true });
  }

  if (slug[0] !== 'users' || slug.length !== 2) {
    return jsonNoStore({ error: 'مسیر درخواستی یافت نشد' }, 404);
  }

  const auth = requireAdmin(req);
  if ('response' in auth) return auth.response;

  const id = Number(slug[1]);
  const existing = Number.isInteger(id) && id > 0 ? findUserById(id) : null;
  if (!existing) {
    return jsonNoStore({ error: 'کاربر مورد نظر یافت نشد' }, 404);
  }

  if (auth.user.id === existing.id) {
    return jsonNoStore({ error: 'امکان حذف حساب کاربری خودتان وجود ندارد' }, 400);
  }

  const otherAdmins = countActiveAdminsExcluding(existing.id);
  const activeAdminsRemaining = otherAdmins + (hasEnvAdmin() ? 1 : 0);

  if (existing.role === 'admin' && existing.isActive && activeAdminsRemaining < 1) {
    return jsonNoStore({ error: 'حداقل یک مدیر فعال باید در سامانه باقی بماند' }, 400);
  }

  deleteUserInDb(id);
  return jsonNoStore({ ok: true });
}
