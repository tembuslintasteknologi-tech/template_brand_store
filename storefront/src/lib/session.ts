import { createApiClient, defaultBaseUrl } from './http';

const STORAGE_KEY = 'tembus.store.session';

export interface StoredSession {
  token: string;
  refreshToken?: string;
  user: {
    id: string;
    email: string;
    fullName: string;
    role: string;
    branchId: string | null;
  };
}

export const SESSION_EXPIRED_EVENT = 'tembus:store-session-expired';

function storage(): Storage | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    return window.localStorage;
  } catch {
    return null;
  }
}

export function loadSession(): StoredSession | null {
  const store = storage();
  if (!store) return null;
  const raw = store.getItem(STORAGE_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<StoredSession>;
    if (!parsed?.token || !parsed.user?.id || !parsed.user?.role) return null;
    return {
      token: String(parsed.token),
      refreshToken: parsed.refreshToken ? String(parsed.refreshToken) : undefined,
      user: {
        id: String(parsed.user.id),
        email: String(parsed.user.email ?? ''),
        fullName: String(parsed.user.fullName ?? ''),
        role: String(parsed.user.role),
        branchId: parsed.user.branchId ? String(parsed.user.branchId) : null,
      },
    };
  } catch {
    return null;
  }
}

export function saveSession(session: StoredSession): void {
  const store = storage();
  if (!store) return;
  store.setItem(STORAGE_KEY, JSON.stringify(session));
}

export function clearSession(): void {
  const store = storage();
  if (!store) return;
  store.removeItem(STORAGE_KEY);
}

function notifyExpired(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(SESSION_EXPIRED_EVENT));
}

let refreshInFlight: Promise<string | null> | null = null;

/** Menukar refresh token sekali pakai menjadi access token baru; single-flight untuk request paralel. */
export function refreshSessionToken(): Promise<string | null> {
  if (refreshInFlight) return refreshInFlight;
  refreshInFlight = (async () => {
    const current = loadSession();
    if (!current?.refreshToken) return null;
    try {
      const response = await fetch(`${defaultBaseUrl()}/auth/refresh`, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          Authorization: `Bearer ${current.token}`,
        },
        body: JSON.stringify({ refreshToken: current.refreshToken }),
      });
      if (!response.ok) return null;
      const payload = (await response.json()) as {
        success?: boolean;
        data?: { token?: string; refreshToken?: string; user?: StoredSession['user'] };
      };
      const data = payload?.data;
      if (payload?.success === false || !data?.token) return null;
      const latest = loadSession() ?? current;
      saveSession({
        ...latest,
        token: data.token,
        refreshToken: data.refreshToken ?? latest.refreshToken,
        user: data.user ? { ...data.user } : latest.user,
      });
      return data.token;
    } catch {
      return null;
    } finally {
      refreshInFlight = null;
    }
  })();
  return refreshInFlight;
}

/** Hanya izinkan tujuan internal agar parameter next tidak bisa dipakai open redirect. */
export function safeNextPath(value: string | null | undefined): string {
  if (!value) return '/';
  const trimmed = value.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//')) return '/';
  if (trimmed.startsWith('/\\')) return '/';
  return trimmed;
}

/** Client tunggal untuk aplikasi. Test membuat client sendiri dengan fetch injeksi. */
export const api = createApiClient({
  getToken: () => loadSession()?.token ?? null,
  onUnauthorized: notifyExpired,
  refreshSession: refreshSessionToken,
});
