import type { ReactNode } from 'react';
import { useCapabilities } from '../features/permissions/api';
import { ErrorState, LoadingBlock } from '../components/ui/States';
import { AccessDeniedPanel } from '../pages/NoAccessPage';

interface RequireCapabilityProps {
  allow: (capabilities: ReturnType<typeof useCapabilities>['capabilities']) => boolean;
  what: string;
  children: ReactNode;
}

/**
 * Hides nothing that the server would allow, and explains every refusal instead of redirecting
 * silently. A 403 from the server is still possible, because scopes can change between requests.
 */
export function RequireCapability({ allow, what, children }: RequireCapabilityProps) {
  const { capabilities, isLoading, error, refetch } = useCapabilities();

  if (isLoading) {
    return (
      <div className="py-10">
        <LoadingBlock label="Memeriksa izin akun" />
      </div>
    );
  }

  if (error) {
    return <ErrorState error={error} title="Izin akun gagal dibaca" onRetry={refetch} />;
  }

  if (!allow(capabilities)) {
    return <AccessDeniedPanel what={what} />;
  }

  return <>{children}</>;
}
