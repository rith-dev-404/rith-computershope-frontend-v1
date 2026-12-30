import { AUTH_UNAUTHORIZED_EVENT, clearSession, getStoredToken } from '@/auth/session';

const RAW_BASE = import.meta.env.VITE_API_BASE_URL?.trim() || '/api';
const BASE = RAW_BASE.replace(/\/+$/, '') || '/api';

// Direct calls to the Spring Boot server hit endpoints at the root (/auth/login,
// /products), never under /api. The /api prefix is only for same-origin proxies
// (Vite, server.mjs, Vercel, Netlify/_redirects) which strip it before forwarding.
const DIRECT_API_ORIGIN = (
  import.meta.env.VITE_API_FALLBACK_URL?.trim() || 'https://api.rith-dev-404.website'
).replace(/\/+$/, '');

function stripProxyPrefix(base: string): string {
  return base.replace(/\/api$/i, '') || base;
}

function candidateBases(): string[] {
  const candidates: string[] = [];
  if (/^https?:\/\//i.test(BASE)) {
    // Absolute URL configured: call the API directly (strip trailing /api so we
    // don't hit Spring Security on /api/auth/login), then fall back to the proxy.
    candidates.push(stripProxyPrefix(BASE));
    if (BASE !== stripProxyPrefix(BASE)) candidates.push(BASE);
    candidates.push('/api');
  } else {
    // Same-origin proxy first; direct CORS-enabled API origin as a safety net
    // when a static host does not strip or forward /api correctly.
    candidates.push(BASE);
    if (BASE !== DIRECT_API_ORIGIN) candidates.push(DIRECT_API_ORIGIN);
  }
  return Array.from(new Set(candidates));
}

export type QueryValue = string | number | boolean | null | undefined;
export type QueryParams = Record<string, QueryValue>;

export class ApiError extends Error {
  readonly status: number;
  readonly payload: unknown;

  constructor(message: string, status = 0, payload?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.payload = payload;
  }
}

function extractMessage(payload: unknown, fallback: string): string {
  if (payload && typeof payload === 'object') {
    const record = payload as Record<string, unknown>;
    for (const key of ['message', 'error', 'detail', 'title']) {
      const value = record[key];
      if (typeof value === 'string' && value.trim()) return value;
    }
  }
  if (typeof payload === 'string' && payload.trim()) {
    // DELETE endpoints return a raw JSON string such as "Brand deleted successfully".
    return payload.replace(/^"|"$/g, '');
  }
  return fallback;
}

export function buildUrl(path: string, query?: QueryParams, base = BASE): string {
  const search = new URLSearchParams();
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value === undefined || value === null || value === '') continue;
      search.set(key, String(value));
    }
  }
  const qs = search.toString();
  const suffix = path.startsWith('/') ? path : `/${path}`;
  return `${base}${suffix}${qs ? `?${qs}` : ''}`;
}

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  query?: QueryParams;
  signal?: AbortSignal;
}

async function requestOnce<T>(base: string, path: string, options: RequestOptions): Promise<T> {
  const controller = new AbortController();
  // Render free instances can take a while to wake up on a cold start.
  const timeout = window.setTimeout(() => controller.abort(), 60_000);

  if (options.signal) {
    if (options.signal.aborted) controller.abort();
    else options.signal.addEventListener('abort', () => controller.abort(), { once: true });
  }

  const hasBody = options.body !== undefined;
  const isFormData =
    hasBody && typeof FormData !== 'undefined' && options.body instanceof FormData;
  const isAuthEndpoint = path === '/auth/login' || path === '/auth/register';
  const token = isAuthEndpoint ? null : getStoredToken();

  try {
    const response = await fetch(buildUrl(path, options.query, base), {
      method: options.method ?? (hasBody ? 'POST' : 'GET'),
      headers: {
        Accept: 'application/json',
        // Let the browser set the multipart boundary for FormData bodies.
        ...(hasBody && !isFormData ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: hasBody ? (isFormData ? options.body as FormData : JSON.stringify(options.body)) : undefined,
      signal: controller.signal,
    });

    const text = await response.text();
    let payload: unknown;
    if (text) {
      try {
        payload = JSON.parse(text);
      } catch {
        payload = text;
      }
    }

    // A static host or SPA fallback can answer with HTML when the API base is
    // wrong. Fail with a helpful message instead of returning markup as data.
    if (typeof payload === 'string' && payload.trimStart().startsWith('<')) {
      throw new ApiError(
        `The API returned HTML instead of JSON (via ${base}). Check VITE_API_BASE_URL and make sure /api is proxied to the backend.`,
        response.status,
        payload,
      );
    }

    if (!response.ok) {
      const fallback =
        response.status === 401
          ? 'Your session has expired or is invalid. Please log in again.'
          : response.status === 403
            ? 'You do not have permission to perform this action.'
            : response.status === 502 || response.status === 503 || response.status === 504
              ? `The API is unavailable (status ${response.status}). If this is a Render free instance, it may be waking up — try again in a moment.`
              : `Request failed with status ${response.status}`;
      const message = extractMessage(payload, fallback);

      // Hitting a protected URL such as /api/auth/login means the proxy did not
      // strip /api — the token itself may still be perfectly valid.
      const wrongPrefix =
        response.status === 401 && /please login at \/auth\/login/i.test(message);

      if (response.status === 401 && !isAuthEndpoint && !wrongPrefix) {
        // Token expired, invalid, or account disabled: clear session and let AuthContext redirect to /login.
        clearSession();
        window.dispatchEvent(new Event(AUTH_UNAUTHORIZED_EVENT));
      }
      throw new ApiError(message, response.status, payload);
    }

    return payload as T;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new ApiError(
        'The request timed out. The API may be slow to respond (Render free instances can take up to a minute to wake up).',
        0,
      );
    }

    const isAbsoluteApi = /^https?:\/\//i.test(base);
    const hint = isAbsoluteApi
      ? `Cannot reach the API at ${base}. Check that the backend URL is correct and reachable, and that CORS allows this origin.`
      : `Cannot reach the API (${base}). Make sure the backend is running (check VITE_PROXY_TARGET) and that your deployment rewrites /api/* to https://api.rith-dev-404.website.`;
    throw new ApiError(hint, 0, error);
  } finally {
    window.clearTimeout(timeout);
  }
}

function shouldTryNextBase(error: unknown): boolean {
  if (!(error instanceof ApiError)) return false;
  // Network/CORS failure or request timeout.
  if (error.status === 0) return true;
  // Proxy reached a dead upstream (e.g. local Spring Boot not running) or bad gateway.
  if (error.status === 502 || error.status === 503 || error.status === 504) return true;
  if (error.status === 500 && error.payload === undefined) return true;
  // Static host returned the SPA index.html instead of proxying /api.
  if (typeof error.payload === 'string' && error.payload.trimStart().startsWith('<')) {
    return true;
  }
  // /api prefix was not stripped before hitting the Spring Security filter chain.
  if (error.status === 401 && /please login at \/auth\/login/i.test(error.message)) {
    return true;
  }
  return false;
}

/**
 * Thin fetch wrapper shared by every API module.
 * - Serialises JSON bodies
 * - Surfaces backend ErrorResponse messages
 * - Adds a sensible timeout so a stopped backend fails fast
 * - Falls back between the configured base, the same-origin /api proxy, and the
 *   direct API origin when a proxy is missing, down, or forwards /api unstripped
 */
export async function http<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const bases = candidateBases();

  let lastError: unknown;
  for (let i = 0; i < bases.length; i++) {
    const base = bases[i];
    try {
      return await requestOnce<T>(base, path, options);
    } catch (error) {
      lastError = error;
      const canFallback = i < bases.length - 1 && shouldTryNextBase(error);
      if (!canFallback) throw error;
      console.warn(`[api] ${base} request failed, retrying via ${bases[i + 1]}`, error);
    }
  }

  throw lastError instanceof Error ? lastError : new ApiError('Request failed.', 0, lastError);
}
