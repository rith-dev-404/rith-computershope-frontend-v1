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

export function buildUrl(path: string, query?: QueryParams): string {
  const search = new URLSearchParams();
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value === undefined || value === null || value === '') continue;
      search.set(key, String(value));
    }
  }
  const qs = search.toString();
  const suffix = path.startsWith('/') ? path : `/${path}`;
  return `${BASE}${suffix}${qs ? `?${qs}` : ''}`;
}

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  query?: QueryParams;
  signal?: AbortSignal;
}

/**
 * Thin fetch wrapper shared by every API module.
 * - Serialises JSON bodies
 * - Surfaces backend ErrorResponse messages
 * - Adds a sensible timeout so a stopped backend fails fast
 */
export async function http<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const controller = new AbortController();
  // Render free instances can take a while to wake up on a cold start.
  const timeout = window.setTimeout(() => controller.abort(), 60_000);

  if (options.signal) {
    if (options.signal.aborted) controller.abort();
    else options.signal.addEventListener('abort', () => controller.abort(), { once: true });
  }

  const hasBody = options.body !== undefined;

  try {
    const response = await fetch(buildUrl(path, options.query), {
      method: options.method ?? (hasBody ? 'POST' : 'GET'),
      headers: {
        Accept: 'application/json',
        ...(hasBody ? { 'Content-Type': 'application/json' } : {}),
      },
      body: hasBody ? JSON.stringify(options.body) : undefined,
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
        'The API returned HTML instead of JSON. Check VITE_API_BASE_URL and make sure the backend is running.',
        response.status,
        payload,
      );
    }

    if (!response.ok) {
      const fallback =
        response.status === 502 || response.status === 503 || response.status === 504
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

    const isAbsoluteApi = /^https?:\/\//i.test(BASE);
    const hint = isAbsoluteApi
      ? `Cannot reach the API at ${BASE}. This usually means the browser blocked the request (CORS) or the URL is wrong. This backend does not expose CORS headers, so deploy the frontend with VITE_API_BASE_URL=/api and use a same-origin /api rewrite/proxy.`
      : `Cannot reach the API (${BASE}). Make sure the backend is running and that your deployment rewrites /api/* to https://rith-computershope.onrender.com.`;
    throw new ApiError(hint, 0, error);
  } finally {
    window.clearTimeout(timeout);
  }
}
