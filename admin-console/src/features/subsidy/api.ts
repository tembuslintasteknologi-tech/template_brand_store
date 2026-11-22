import { useQuery } from '@tanstack/react-query';
import { api } from '../../lib/session';
import type { ProductSummary } from '../../types/api';
import type {
  BranchPerformancePayload,
  MonitoringReport,
  SubsidyPlan,
  SubsidyPlan as Plan,
  SubsidyRecommendation,
} from '../../types/subsidy';

const BRANCH_ROOT = '/branch/subsidy';

function windowQuery(range: { from: string; to: string }): string {
  return `?from=${encodeURIComponent(range.from)}&to=${encodeURIComponent(range.to)}`;
}

export function useSubsidyPlans(enabled = true) {
  return useQuery({
    queryKey: ['subsidy', 'plans'],
    enabled,
    queryFn: async () => (await api.get<SubsidyPlan[]>(`${BRANCH_ROOT}/plans`)).data,
  });
}

export function useSubsidyPerformance(
  range: { from: string; to: string },
  enabled = true
) {
  return useQuery({
    queryKey: ['subsidy', 'performance', range.from, range.to],
    enabled,
    queryFn: async () =>
      (await api.get<BranchPerformancePayload>(`${BRANCH_ROOT}/performance${windowQuery(range)}`))
        .data,
    placeholderData: (previous) => previous,
  });
}

export function useSubsidyMonitoring(range: { from: string; to: string }) {
  return useQuery({
    queryKey: ['subsidy', 'monitoring', range.from, range.to],
    queryFn: async () =>
      (await api.get<MonitoringReport>(`/admin/subsidy/monitoring${windowQuery(range)}`)).data,
    placeholderData: (previous) => previous,
  });
}

export interface RecommendationRequest {
  targetProductId: string;
  mode: string;
  shippingCost: number;
  maxMarkupPercent: number;
  days: number;
  manualMarkups: Array<{ productId: string; markupPercent: number }>;
}

export async function requestRecommendation(
  input: RecommendationRequest
): Promise<SubsidyRecommendation> {
  return (await api.post<SubsidyRecommendation>(`${BRANCH_ROOT}/plans/recommendation`, input)).data;
}

export async function createPlan(payload: unknown): Promise<Plan> {
  return (await api.post<Plan>(`${BRANCH_ROOT}/plans`, payload)).data;
}

export async function updatePlan(id: string, payload: unknown): Promise<Plan> {
  return (await api.patch<Plan>(`${BRANCH_ROOT}/plans/${id}`, payload)).data;
}

export async function deletePlan(id: string): Promise<{ id: string }> {
  return (await api.delete<{ id: string }>(`${BRANCH_ROOT}/plans/${id}`)).data;
}

export function useProductSearch(term: string) {
  const search = term.trim();
  return useQuery({
    queryKey: ['products', 'search', search],
    enabled: search.length >= 2,
    staleTime: 60_000,
    queryFn: async () =>
      (await api.get<ProductSummary[]>(`/products?limit=20&search=${encodeURIComponent(search)}`))
        .data,
  });
}
