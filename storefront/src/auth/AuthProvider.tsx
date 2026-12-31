import { useCallback, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import type { LoginPayload, SessionUser } from '../types/api';
import {
  SESSION_EXPIRED_EVENT,
  api,
  clearSession,
  loadSession,
  saveSession,
  type StoredSession,
} from '../lib/session';
import { AuthContext, type AuthContextValue, type LoginOutcome } from './AuthContext';
import { ApiError } from '../lib/http';

const CUSTOMER_ROLE = 'customer';

function assertCustomerRole(user: SessionUser): void {
  if (user.role !== CUSTOMER_ROLE) {
    throw new ApiError(
      'Akun ini bukan akun pelanggan. Staf dapat masuk lewat TEMBUS Console.',
      403,
      'ROLE_NOT_ALLOWED'
    );
  }
}

function storedSessionFor(token: string, refreshToken: string | undefined, user: SessionUser): StoredSession {
  return {
    token,
    refreshToken,
    user: {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
      branchId: user.branchId ?? null,
    },
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<StoredSession | null>(() => loadSession());
  const queryClient = useQueryClient();

  useEffect(() => {
    const handleExpired = () => {
      clearSession();
      setSession(null);
      queryClient.clear();
    };
    window.addEventListener(SESSION_EXPIRED_EVENT, handleExpired);
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, handleExpired);
  }, [queryClient]);

  const adopt = useCallback(
    (next: StoredSession) => {
      saveSession(next);
      setSession(next);
      queryClient.clear();
    },
    [queryClient]
  );

  const login = useCallback(
    async (email: string, password: string): Promise<LoginOutcome> => {
      const { data } = await api.post<LoginPayload>('/auth/login', {
        email: email.trim(),
        password,
      });

      if (!('token' in data)) {
        return { kind: 'challenge' };
      }

      assertCustomerRole(data.user);
      adopt(storedSessionFor(data.token, data.refreshToken, data.user));
      return { kind: 'session' };
    },
    [adopt]
  );

  const logout = useCallback(() => {
    const current = loadSession();
    if (current?.token) {
      void api.post('/auth/logout', { refreshToken: current.refreshToken }).catch(() => {});
    }
    clearSession();
    setSession(null);
    queryClient.clear();
  }, [queryClient]);

  const value: AuthContextValue = { session, login, logout };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
