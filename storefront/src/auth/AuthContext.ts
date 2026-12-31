import { createContext } from 'react';
import type { StoredSession } from '../lib/session';

export type LoginOutcome = { kind: 'session' } | { kind: 'challenge' };

export interface AuthContextValue {
  session: StoredSession | null;
  login: (email: string, password: string) => Promise<LoginOutcome>;
  logout: () => void;
}

export const AuthContext = createContext<AuthContextValue | null>(null);
