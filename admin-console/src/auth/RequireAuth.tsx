import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from './useAuth';
import { LoadingBlock } from '../components/ui/States';

/** Keeps the console behind a session and remembers where the visitor wanted to go. */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { session } = useAuth();
  const location = useLocation();

  if (!session) {
    return <Navigate to="/login" replace state={{ from: `${location.pathname}${location.search}` }} />;
  }

  return <>{children}</>;
}

export function SessionLoading() {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-16">
      <LoadingBlock label="Menyiapkan sesi" />
    </div>
  );
}
