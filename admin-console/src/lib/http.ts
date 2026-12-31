import type { ApiResult, PageMeta } from '../types/api';

export type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

export interface ApiClientOptions {
  baseUrl?: string;
  fetchImpl?: FetchLike;
  getToken?: () => string | null;
  getBranchId?: () => string | null;
  /** Reads the double submit cookie. Defaults to `document.cookie` in the browser. */
  getCsrfToken?: () => string | null;
  /**
   * Fired when the server rejects a token that the client actually sent. A failed login also
   * answers 401, so the callback must never run for anonymous requests.
   */
  onUnauthorized?: () => void;
  /** Tries to refresh an expired access token; returns the new token or null. */
  refreshSession?: () => Promise<string | null>;
}

/**
 * The backend issues a `csrf_token` cookie on safe requests and rejects a state-changing one
 * that does not echo it in `X-CSRF-Token`. Without this, a browser that already holds the cookie
 * (for example after logging out and back in) gets a 403 before the request reaches the route.
 */
const CSRF_COOKIE_NAME = 'csrf_token';
const CSRF_HEADER_NAME = 'X-CSRF-Token';

function readCookie(name: string): string | null {
  if (typeof document === 'undefined' || typeof document.cookie !== 'string') return null;
  const prefix = `${name}=`;
  for (const chunk of document.cookie.split(';')) {
    const entry = chunk.trim();
    if (entry.startsWith(prefix)) return decodeURIComponent(entry.slice(prefix.length));
  }
  return null;
}

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(message: string, status: number, code: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

/**
 * Vite replaces `import.meta.env` at build time. Tests run under plain Node, where the object is
 * missing, so the lookup is guarded instead of assuming the bundler is present.
 */
function environmentValue(key: 'VITE_API_BASE_URL'): string | undefined {
  const env = (import.meta as { env?: Record<string, string | undefined> }).env;
  return env?.[key];
}

export function defaultBaseUrl(): string {
  const configured = environmentValue('VITE_API_BASE_URL');
  return (configured && configured.trim() !== '' ? configured : '/api/v1').replace(/\/+$/, '');
}

interface ErrorShape {
  code: string;
  message: string;
}

function extractError(payload: unknown, status: number): ErrorShape {
  const fallback = `Permintaan gagal (HTTP ${status})`;
  if (payload && typeof payload === 'object') {
    const record = payload as Record<string, unknown>;
    const error = record.error;
    if (typeof error === 'string' && error.trim() !== '') {
      return { code: 'REQUEST_FAILED', message: error };
    }
    if (error && typeof error === 'object') {
      const nested = error as Record<string, unknown>;
      const message = typeof nested.message === 'string' ? nested.message : fallback;
      const code = typeof nested.code === 'string' ? nested.code : 'REQUEST_FAILED';
      return { code, message };
    }
    if (typeof record.message === 'string' && record.message.trim() !== '') {
      return { code: 'REQUEST_FAILED', message: record.message };
    }
  }
  return { code: 'REQUEST_FAILED', message: fallback };
}

function readPage(payload: unknown): PageMeta | undefined {
  if (!payload || typeof payload !== 'object') return undefined;
  const page = (payload as Record<string, unknown>).page;
  if (!page || typeof page !== 'object') return undefined;
  const record = page as Record<string, unknown>;
  return {
    nextCursor: typeof record.nextCursor === 'string' ? record.nextCursor : null,
    hasMore: record.hasMore === true,
    limit: typeof record.limit === 'number' ? record.limit : 0,
  };
}

export interface ApiClient {
  get<T>(path: string): Promise<ApiResult<T>>;
  post<T>(path: string, body?: unknown): Promise<ApiResult<T>>;
  patch<T>(path: string, body?: unknown): Promise<ApiResult<T>>;
  delete<T>(path: string): Promise<ApiResult<T>>;
}

export function createApiClient(options: ApiClientOptions = {}): ApiClient {
  const baseUrl = (options.baseUrl ?? defaultBaseUrl()).replace(/\/+$/, '');
  const fetchImpl: FetchLike =
    options.fetchImpl ?? ((input, init) => globalThis.fetch(input, init));
  const readCsrfToken = options.getCsrfToken ?? (() => readCookie(CSRF_COOKIE_NAME));

  /**
   * A first visit has no cookie yet, so a login POST would arrive without a token. A safe GET
   * asks the server to issue one before the mutation is attempted. Failures are swallowed: the
   * server still accepts a stateless request that carries no cookie at all.
   */
  let csrfBootstrap: Promise<string | null> | null = null;
  async function csrfTokenForMutation(): Promise<string | null> {
    const current = readCsrfToken();
    if (current) return current;
    if (typeof document === 'undefined') return null;
    if (!csrfBootstrap) {
      csrfBootstrap = (async () => {
        try {
          const response = await fetchImpl(`${baseUrl}/products?limit=1`, {
            method: 'GET',
            headers: new Headers({ Accept: 'application/json' }),
          });
          await response.text();
        } catch {
          // A missing token is recoverable; the request below surfaces the real error.
        }
        return readCsrfToken();
      })();
      void csrfBootstrap.finally(() => {
        csrfBootstrap = null;
      });
    }
    return csrfBootstrap;
  }

  async function request<T>(
    method: 'GET' | 'POST' | 'PATCH' | 'DELETE',
    path: string,
    body?: unknown,
    retried = false
  ): Promise<ApiResult<T>> {
    const headers = new Headers({ Accept: 'application/json' });
    const token = options.getToken?.() ?? null;
    if (token) headers.set('Authorization', `Bearer ${token}`);
    const branchId = options.getBranchId?.() ?? null;
    if (branchId) headers.set('X-Branch-Id', branchId);
    if (body !== undefined) headers.set('Content-Type', 'application/json');
    if (method !== 'GET') {
      const csrf = await csrfTokenForMutation();
      if (csrf) headers.set(CSRF_HEADER_NAME, csrf);
    }

    const url = `${baseUrl}${path.startsWith('/') ? path : `/${path}`}`;

    let response: Response;
    try {
      response = await fetchImpl(url, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
      });
    } catch {
      throw new ApiError(
        'Tidak dapat menghubungi server. Periksa koneksi lalu coba lagi.',
        0,
        'NETWORK_ERROR'
      );
    }

    const text = await response.text();
    let payload: unknown = undefined;
    if (text.trim() !== '') {
      try {
        payload = JSON.parse(text);
      } catch {
        if (!response.ok) {
          throw new ApiError(
            `Server mengembalikan respons tidak dikenal (HTTP ${response.status})`,
            response.status,
            'INVALID_RESPONSE'
          );
        }
        throw new ApiError('Respons server bukan JSON yang valid', response.status, 'INVALID_RESPONSE');
      }
    }

    const succeeded =
      response.ok && (payload === undefined || (payload as { success?: unknown }).success !== false);

    if (!succeeded) {
      if (response.status === 401 && token) {
        if (!retried && options.refreshSession) {
          const refreshed = await options.refreshSession().catch(() => null);
          if (refreshed) return request(method, path, body, true);
        }
        options.onUnauthorized?.();
      }
      const { code, message } = extractError(payload, response.status);
      throw new ApiError(message, response.status, code);
    }

    const data = (payload as { data?: T } | undefined)?.data as T;
    return { data, page: readPage(payload) };
  }

  return {
    get: (path) => request('GET', path),
    post: (path, body) => request('POST', path, body),
    patch: (path, body) => request('PATCH', path, body),
    delete: (path) => request('DELETE', path),
  };
}
