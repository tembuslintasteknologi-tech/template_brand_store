import { useQuery } from '@tanstack/react-query';
import { api } from '../../lib/session';
import type { SiteConfig } from '../../types/api';

export const SITE_CONFIG_QUERY_KEY = ['site-config'] as const;

export function useSiteConfig() {
  return useQuery({
    queryKey: SITE_CONFIG_QUERY_KEY,
    queryFn: async () => {
      const { data } = await api.get<SiteConfig>('/site-config');
      return data;
    },
    staleTime: 5 * 60_000,
  });
}

export const FALLBACK_BRAND_NAME = 'TEMBUS Store';
