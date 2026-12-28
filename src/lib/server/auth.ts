import crypto from 'crypto';
import { NextResponse } from 'next/server';
import {
  countUsers,
  findUserById,
  getOrCreateAuthSecret,
  isTokenRevokedInDb,
  revokeTokenInDb,
  ServerUserRole,
  StoredUser,
} from './db';

const TOKEN_TTL_MS = 365 * 24 * 60 * 60 * 1000;
const SESSION_MAX_AGE_SECONDS = 365 * 24 * 60 * 60;
export const SESSION_COOKIE_NAME = 'taghvabar_session';
const MAX_LOGIN_ATTEMPTS = 5;
const ATTEMPT_WINDOW_MS = 10 * 60 * 1000;
const LOCKOUT_DURATION_MS = 5 * 60 * 1000;

interface AttemptRecord {
  count: number;
  firstAttemptAt: number;
  lockedUntil: number;
}

interface AuthRuntimeState {
  authSecret: string;
  dummyPasswordHash: string;
  loginAttempts: Map<string, AttemptRecord>;
}

export interface AuthenticatedUser {
  id: number;
  username: string;
  fullName: string;
  role: ServerUserRole;
}

interface TokenPayload {
  sub: number;
  u: string;
  n: string;
  r: ServerUserRole;
  tv?: number;
  jti: string;
  exp: number;
}

const globalForAuth = globalThis as unknown as {
  __taghvabarAuth?: AuthRuntimeState;
};

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function resolveAuthSecret(): string {
  const envSecret = process.env.AUTH_SECRET?.trim();
  if (envSecret) return envSecret;
  return getOrCreateAuthSecret();
}

function getAuthState(): AuthRuntimeState {
  if (!globalForAuth.__taghvabarAuth) {
    globalForAuth.__taghvabarAuth = {
      authSecret: resolveAuthSecret(),
      dummyPasswordHash: hashPassword(crypto.randomBytes(16).toString('hex')),
      loginAttempts: new Map(),
    };
  }
  return globalForAuth.__taghvabarAuth;
}

export function getDummyPasswordHash(): string {
  return getAuthState().dummyPasswordHash;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const expected = Buffer.from(expectedHex, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

export function timingSafeEqualStrings(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

export function hasEnvAdmin(): boolean {
  return Boolean(process.env.ADMIN_PASSWORD && process.env.ADMIN_PASSWORD.trim().length > 0);
}

export function needsFirstRunSetup(): boolean {
  return countUsers() === 0 && !hasEnvAdmin();
}

export function signAuthToken(user: {
  id: number;
  username: string;
  fullName: string;
  role: ServerUserRole;
  tokenVersion?: number;
}): string {
  const { authSecret } = getAuthState();
  const payload: TokenPayload = {
    sub: user.id,
    u: user.username,
    n: user.fullName,
    r: user.role,
    tv: user.tokenVersion ?? 1,
    jti: crypto.randomUUID(),
    exp: Date.now() + TOKEN_TTL_MS,
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload), 'utf-8').toString('base64url');
  const signature = crypto
    .createHmac('sha256', authSecret)
    .update(encodedPayload)
    .digest('base64url');
  return `${encodedPayload}.${signature}`;
}

export function revokeToken(jti: string, exp: number) {
  revokeTokenInDb(jti, exp);
}

export function verifyAuthToken(token: string): {
  user: AuthenticatedUser;
  jti: string;
  exp: number;
} | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encodedPayload, signature] = parts;
  if (!encodedPayload || !signature) return null;

  const { authSecret } = getAuthState();
  const expectedSig = crypto
    .createHmac('sha256', authSecret)
    .update(encodedPayload)
    .digest('base64url');

  if (!timingSafeEqualStrings(signature, expectedSig)) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(encodedPayload, 'base64url').toString('utf-8')
    ) as TokenPayload;
    if (!parsed || typeof parsed.exp !== 'number' || parsed.exp <= Date.now()) {
      return null;
    }
    if (!parsed.jti || isTokenRevokedInDb(parsed.jti)) {
      return null;
    }

    if (parsed.sub === 0) {
      if (!hasEnvAdmin()) return null;
      return {
        user: {
          id: 0,
          username: parsed.u,
          fullName: parsed.n,
          role: 'admin',
        },
        jti: parsed.jti,
        exp: parsed.exp,
      };
    }

    const dbUser = findUserById(parsed.sub);
    if (!dbUser || !dbUser.isActive) return null;
    if (dbUser.tokenVersion !== (parsed.tv ?? 1)) return null;

    return {
      user: {
        id: dbUser.id,
        username: dbUser.username,
        fullName: dbUser.fullName,
        role: dbUser.role,
      },
      jti: parsed.jti,
      exp: parsed.exp,
    };
  } catch {
    return null;
  }
}

export function extractBearerToken(req: Request): string | null {
  const header = req.headers.get('authorization');
  if (!header) return null;
  const match = header.match(/^Bearer\s+(.+)$/i);
  return match ? match[1].trim() : null;
}

export function extractSessionToken(req: Request): string | null {
  const bearer = extractBearerToken(req);
  if (bearer) return bearer;

  const cookieHeader = req.headers.get('cookie');
  if (!cookieHeader) return null;

  for (const part of cookieHeader.split(';')) {
    const eqIndex = part.indexOf('=');
    if (eqIndex <= 0) continue;
    const name = part.slice(0, eqIndex).trim();
    if (name === SESSION_COOKIE_NAME) {
      const value = part.slice(eqIndex + 1).trim();
      return value ? decodeURIComponent(value) : null;
    }
  }
  return null;
}

function isHttpsRequest(req: Request): boolean {
  const proto = req.headers.get('x-forwarded-proto')?.split(',')[0]?.trim().toLowerCase();
  if (proto === 'https') return true;
  if (proto === 'http') return false;
  return req.url.startsWith('https://');
}

export function setSessionCookie(res: NextResponse, token: string, req: Request): NextResponse {
  const secure = isHttpsRequest(req);
  res.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: secure ? 'none' : 'lax',
    secure,
    path: '/',
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
  return res;
}

export function clearSessionCookie(res: NextResponse, req: Request): NextResponse {
  const secure = isHttpsRequest(req);
  res.cookies.set(SESSION_COOKIE_NAME, '', {
    httpOnly: true,
    sameSite: secure ? 'none' : 'lax',
    secure,
    path: '/',
    maxAge: 0,
  });
  return res;
}

export function getAttemptKey(req: Request, username: string): string {
  const ip =
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    req.headers.get('x-real-ip') ||
    'unknown';
  return `${ip}|${username.trim().toLowerCase()}`;
}

export function checkRateLimit(key: string): number | null {
  const { loginAttempts } = getAuthState();
  const now = Date.now();
  const record = loginAttempts.get(key);
  if (!record) return null;
  if (record.lockedUntil > now) {
    return Math.ceil((record.lockedUntil - now) / 1000);
  }
  if (now - record.firstAttemptAt > ATTEMPT_WINDOW_MS) {
    loginAttempts.delete(key);
  }
  return null;
}

export function recordFailedAttempt(key: string) {
  const { loginAttempts } = getAuthState();
  const now = Date.now();
  const existing = loginAttempts.get(key);
  if (!existing || now - existing.firstAttemptAt > ATTEMPT_WINDOW_MS) {
    loginAttempts.set(key, { count: 1, firstAttemptAt: now, lockedUntil: 0 });
    return;
  }
  const nextCount = existing.count + 1;
  loginAttempts.set(key, {
    count: nextCount,
    firstAttemptAt: existing.firstAttemptAt,
    lockedUntil: nextCount >= MAX_LOGIN_ATTEMPTS ? now + LOCKOUT_DURATION_MS : 0,
  });
}

export function clearFailedAttempts(key: string) {
  getAuthState().loginAttempts.delete(key);
}

export function sanitizeUser(u: StoredUser) {
  return {
    id: u.id,
    username: u.username,
    fullName: u.fullName,
    role: u.role,
    isActive: u.isActive,
    createdAt: u.createdAt,
  };
}

export function jsonNoStore(data: unknown, status = 200): NextResponse {
  return NextResponse.json(data, {
    status,
    headers: { 'Cache-Control': 'no-store' },
  });
}

export function requireAuth(
  req: Request
): { user: AuthenticatedUser } | { response: NextResponse } {
  const token = extractSessionToken(req);
  if (!token) {
    return { response: jsonNoStore({ error: 'احراز هویت الزامی است' }, 401) };
  }
  const verified = verifyAuthToken(token);
  if (!verified) {
    return { response: jsonNoStore({ error: 'نشست شما منقضی شده یا نامعتبر است' }, 401) };
  }
  return { user: verified.user };
}

export function requireAdmin(
  req: Request
): { user: AuthenticatedUser } | { response: NextResponse } {
  const auth = requireAuth(req);
  if ('response' in auth) return auth;
  if (auth.user.role !== 'admin') {
    return { response: jsonNoStore({ error: 'فقط مدیر سامانه به این بخش دسترسی دارد' }, 403) };
  }
  return auth;
}
