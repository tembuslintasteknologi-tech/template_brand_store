import { createApiClient } from './http';

const STORAGE_KEY = 'tembus.console.session';

export interface StoredSession {
  token: string;
  user: {
    id: string;
    email: string;
    fullName: string;
    role: string;
    branchId: string | null;
  };
  /** Survives a reload so the warning banner does not disappear on refresh. */
  mustChangePassword?: boolean;
}

export const SESSION_EXPIRED_EVENT = 'tembus:session-expired';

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
      user: {
        id: String(parsed.user.id),
        email: String(parsed.user.email ?? ''),
        fullName: String(parsed.user.fullName ?? ''),
        role: String(parsed.user.role),
        branchId: parsed.user.branchId ? String(parsed.user.branchId) : null,
      },
      mustChangePassword: parsed.mustChangePassword === true,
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

/** The single client used by the app. Tests build their own with an injected fetch. */
export const api = createApiClient({
  getToken: () => loadSession()?.token ?? null,
  getBranchId: () => loadSession()?.user.branchId ?? null,
  onUnauthorized: notifyExpired,
});
