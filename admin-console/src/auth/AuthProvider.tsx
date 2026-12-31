import { useCallback, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import type { LoginPayload, LoginReady, SessionUser } from '../types/api';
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

const CONSOLE_ROLES = new Set(['super_admin', 'admin', 'branch_admin']);

function assertConsoleRole(user: SessionUser): void {
  if (!CONSOLE_ROLES.has(user.role)) {
    throw new ApiError(
      'Akun ini bukan admin. Console hanya untuk super admin, admin pusat, dan admin cabang.',
      403,
      'ROLE_NOT_ALLOWED'
    );
  }
}

function storedSessionFor(
  token: string,
  refreshToken: string | undefined,
  user: SessionUser,
  mustChangePassword: boolean
): StoredSession {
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
    mustChangePassword,
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<StoredSession | null>(() => loadSession());

  // A 401 from any request drops the session instead of leaving a dead token in place.
  useEffect(() => {
    const handleExpired = () => {
      clearSession();
      setSession(null);
    };
    window.addEventListener(SESSION_EXPIRED_EVENT, handleExpired);
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, handleExpired);
  }, []);

  const adopt = useCallback((next: StoredSession) => {
    saveSession(next);
    setSession(next);
  }, []);

  const login = useCallback(
    async (email: string, password: string): Promise<LoginOutcome> => {
      const { data } = await api.post<LoginPayload>('/auth/login', {
        email: email.trim(),
        password,
      });

      if ('requires2fa' in data && data.requires2fa) {
        return {
          kind: 'challenge',
          challengeToken: data.challengeToken,
          expiresIn: data.expiresIn,
        };
      }

      const ready = data as LoginReady;
      assertConsoleRole(ready.user);
      adopt(
        storedSessionFor(ready.token, ready.refreshToken, ready.user, ready.mustChangePassword === true)
      );
      return { kind: 'session' };
    },
    [adopt]
  );

  const verifyTwoFactor = useCallback(
    async (challengeToken: string, code: string) => {
      const { data } = await api.post<{
        token: string;
        refreshToken?: string;
        user: SessionUser;
        mustChangePassword?: boolean;
        usedRecoveryCode: boolean;
        recoveryCodesRemaining: number;
      }>('/auth/2fa/verify', { challengeToken, code: code.trim() });

      const previous = loadSession();
      assertConsoleRole(data.user);
      adopt(
        storedSessionFor(
          data.token,
          data.refreshToken,
          data.user,
          data.mustChangePassword === true || previous?.mustChangePassword === true
        )
      );
    },
    [adopt]
  );

  const changePassword = useCallback(
    async (currentPassword: string, newPassword: string) => {
      await api.post('/auth/change-password', { currentPassword, newPassword });
      setSession((current) => {
        if (!current) return current;
        const next = { ...current, mustChangePassword: false };
        saveSession(next);
        return next;
      });
    },
    []
  );

  const logout = useCallback(() => {
    const current = loadSession();
    if (current?.token) {
      void api.post('/auth/logout', { refreshToken: current.refreshToken }).catch(() => {});
    }
    clearSession();
    setSession(null);
  }, []);

  const value: AuthContextValue = {
    session,
    mustChangePassword: session?.mustChangePassword === true,
    login,
    verifyTwoFactor,
    changePassword,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
