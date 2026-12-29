import { AUTH_UNAUTHORIZED_EVENT, clearSession, getStoredToken } from '@/auth/session';

const RAW_BASE = import.meta.env.VITE_API_BASE_URL?.trim() || '/api';
const BASE = RAW_BASE.endsWith('/') ? RAW_BASE.slice(0, -1) : RAW_BASE;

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
      if (response.status === 401 && !isAuthEndpoint) {
        // Token expired, invalid, or account disabled: clear session and let AuthContext redirect to /login.
        clearSession();
        window.dispatchEvent(new Event(AUTH_UNAUTHORIZED_EVENT));
      }
      const fallback =
        response.status === 401
          ? 'Your session has expired or is invalid. Please log in again.'
          : response.status === 403
            ? 'You do not have permission to perform this action.'
            : response.status === 502 || response.status === 503 || response.status === 504
              ? `The API is unavailable (status ${response.status}). If this is a Render free instance, it may be waking up — try again in a moment.`
              : `Request failed with status ${response.status}`;
      throw new ApiError(extractMessage(payload, fallback), response.status, payload);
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
      ? `Cannot reach the API at ${base}. The browser may be blocking the request (CORS) or the URL is wrong. This backend has no CORS headers, so use VITE_API_BASE_URL=/api with a same-origin /api proxy/rewrite.`
      : `Cannot reach the API (${base}). Make sure the backend is running and that your deployment rewrites /api/* to https://api.rith-dev-404.website.`;
    throw new ApiError(hint, 0, error);
  } finally {
    window.clearTimeout(timeout);
  }
}

/**
 * Thin fetch wrapper shared by every API module.
 * - Serialises JSON bodies
 * - Surfaces backend ErrorResponse messages
 * - Adds a sensible timeout so a stopped backend fails fast
 * - Falls back to same-origin /api when a misconfigured absolute API URL is blocked by CORS
 */
export async function http<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const bases = [BASE];
  // Common deploy mistake: VITE_API_BASE_URL points directly at the backend.
  // Browsers block it because the backend has no CORS. Retry via /api, which
  // works when the host rewrites/proxies /api to the backend.
  if (/^https?:\/\//i.test(BASE)) bases.push('/api');

  let lastError: unknown;
  for (let i = 0; i < bases.length; i++) {
    const base = bases[i];
    try {
      return await requestOnce<T>(base, path, options);
    } catch (error) {
      lastError = error;
      const canFallback = i < bases.length - 1 && error instanceof ApiError && error.status === 0;
      if (!canFallback) throw error;
      console.warn(`[api] ${base} request failed, retrying via ${bases[i + 1]}`, error);
    }
  }

  throw lastError instanceof Error ? lastError : new ApiError('Request failed.', 0, lastError);
}
