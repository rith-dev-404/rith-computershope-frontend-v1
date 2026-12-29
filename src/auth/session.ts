import type { AuthUser } from '@/types';

const TOKEN_KEY = 'rith.auth.token';
const USER_KEY = 'rith.auth.user';
const EXPIRES_AT_KEY = 'rith.auth.expiresAt';

/** Window event dispatched by the HTTP client when a protected call returns 401. */
export const AUTH_UNAUTHORIZED_EVENT = 'rith:auth-unauthorized';

export function getStoredToken(): string | null {
  try {
    const token = window.localStorage.getItem(TOKEN_KEY);
    const expiresAt = Number(window.localStorage.getItem(EXPIRES_AT_KEY) ?? '0');
    if (token && expiresAt > 0 && expiresAt <= Date.now()) {
      clearSession();
      return null;
    }
    return token;
  } catch {
    return null;
  }
}

export function getStoredUser(): AuthUser | null {
  try {
    if (!getStoredToken()) return null;
    const raw = window.localStorage.getItem(USER_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthUser;
    if (!parsed || typeof parsed.username !== 'string' || !parsed.role) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function getExpiresAt(): number | null {
  try {
    const raw = window.localStorage.getItem(EXPIRES_AT_KEY);
    return raw ? Number(raw) : null;
  } catch {
    return null;
  }
}

export function saveSession(token: string, expiresInMs: number, user: AuthUser): void {
  try {
    const ttl = expiresInMs > 0 ? expiresInMs : 86_400_000;
    window.localStorage.setItem(TOKEN_KEY, token);
    window.localStorage.setItem(EXPIRES_AT_KEY, String(Date.now() + ttl));
    window.localStorage.setItem(USER_KEY, JSON.stringify(user));
  } catch {
    // Storage may be unavailable (private mode); AuthContext still keeps the user in memory.
  }
}

export function updateStoredUser(user: AuthUser): void {
  try {
    if (getStoredToken()) {
      window.localStorage.setItem(USER_KEY, JSON.stringify(user));
    }
  } catch {
    // Ignore storage failures.
  }
}

export function clearSession(): void {
  try {
    window.localStorage.removeItem(TOKEN_KEY);
    window.localStorage.removeItem(USER_KEY);
    window.localStorage.removeItem(EXPIRES_AT_KEY);
  } catch {
    // Ignore storage failures.
  }
}
