import { createContext } from 'react';
import type { StoredSession } from '../lib/session';

export type LoginOutcome =
  | { kind: 'session' }
  | { kind: 'challenge'; challengeToken: string; expiresIn: number };

export interface AuthContextValue {
  session: StoredSession | null;
  mustChangePassword: boolean;
  login: (email: string, password: string) => Promise<LoginOutcome>;
  verifyTwoFactor: (challengeToken: string, code: string) => Promise<void>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>;
  logout: () => void;
}

export const AuthContext = createContext<AuthContextValue | null>(null);
