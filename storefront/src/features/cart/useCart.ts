import { useQuery } from '@tanstack/react-query';
import { api } from '../../lib/session';
import { useAuth } from '../../auth/useAuth';
import type { CartView } from '../../types/api';

export function cartQueryKey(userId: string | null) {
  return ['cart', userId ?? 'guest'] as const;
}

export function useCart() {
  const { session } = useAuth();
  const userId = session?.user.id ?? null;

  return useQuery({
    queryKey: cartQueryKey(userId),
    queryFn: async () => {
      const { data } = await api.get<CartView>('/cart');
      return data;
    },
    enabled: Boolean(session),
    staleTime: 10_000,
  });
}
