import { useQuery } from '@tanstack/react-query';
import { api } from '../../lib/session';
import type { AdminAlert, ChartSeries, DashboardPayload } from '../../types/api';

export function useDashboardSummary() {
  return useQuery({
    queryKey: ['admin', 'dashboard'],
    queryFn: async () => (await api.get<DashboardPayload>('/admin/dashboard')).data,
  });
}

export function useChartSeries(days: number) {
  return useQuery({
    queryKey: ['admin', 'dashboard', 'charts', days],
    queryFn: async () => (await api.get<ChartSeries>(`/admin/dashboard/charts?days=${days}`)).data,
    placeholderData: (previous) => previous,
  });
}

export function useAlerts() {
  return useQuery({
    queryKey: ['admin', 'alerts'],
    queryFn: async () =>
      (await api.get<{ alerts: AdminAlert[]; count: number }>('/admin/alerts')).data,
  });
}
