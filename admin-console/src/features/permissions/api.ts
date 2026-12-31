import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../lib/session';
import { capabilitiesFor, BRANCH_ADMIN_DEFAULTS, type Capabilities } from '../../lib/permissions';
import type { PermissionPayload } from '../../types/api';
import { useAuth } from '../../auth/useAuth';

/**
 * The catalog request is pusat-only, so it runs only for a pusat admin. A branch admin gets the
 * branch defaults instead, and the server still rejects anything that falls outside them.
 */
export function useCapabilities(): {
  capabilities: Capabilities;
  isLoading: boolean;
  error: unknown;
  refetch: () => void;
} {
  const { session } = useAuth();
  const role = session?.user.role;
  const isCenterAdmin = role === 'admin' || role === 'super_admin';

  const query = useQuery({
    queryKey: ['admin', 'permissions'],
    enabled: isCenterAdmin,
    staleTime: 5 * 60_000,
    queryFn: async () => (await api.get<PermissionPayload>('/admin/permissions')).data,
  });

  const effective = useMemo<readonly string[] | null>(() => {
    if (!session) return null;
    if (!isCenterAdmin) return BRANCH_ADMIN_DEFAULTS;
    return query.data?.me.effective ?? null;
  }, [session, isCenterAdmin, query.data]);

  const capabilities = useMemo(
    () => capabilitiesFor(session?.user ?? null, effective),
    [session, effective]
  );

  return {
    capabilities,
    isLoading: isCenterAdmin && query.isPending,
    error: query.error,
    refetch: () => {
      void query.refetch();
    },
  };
}

export type { Capabilities };
