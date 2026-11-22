import { QueryClient } from '@tanstack/react-query';
import { ApiError } from '../lib/http';

/**
 * A 4xx is an answer, not an outage: retrying a 403 or a 404 only wastes the operator's time.
 * Network failures and 5xx get a couple of attempts before the error state appears.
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

/** Used by the browser entry point. Tests build their own client. */
export const queryClient = createQueryClient();
