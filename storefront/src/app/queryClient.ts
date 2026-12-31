import { QueryClient } from '@tanstack/react-query';
import { ApiError } from '../lib/http';

/**
 * 4xx adalah jawaban server, bukan gangguan jaringan. Retry hanya untuk error jaringan dan 5xx.
 */
export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        refetchOnWindowFocus: false,
        retry: (failureCount, error) => {
          if (error instanceof ApiError && error.status >= 400 && error.status < 500) return false;
          return failureCount < 2;
        },
      },
      mutations: { retry: false },
    },
  });
}

export const queryClient = createQueryClient();
