import { useQuery } from '@tanstack/react-query';
import { api } from '../../lib/session';

export interface BranchLowStockItem {
  variantId: string;
  name: string;
  sku: string | null;
  available: number;
  threshold: number;
  status: 'low_stock' | 'out_of_stock';
}

export interface BranchAnalyticsEntry {
  branchId: string;
  code: string | null;
  name: string;
  city: string | null;
  type: string;
  orderCount: number;
  itemCount: number;
  grossSales: number;
  refundedTotal: number;
  netSales: number;
  averageOrderValue: number;
  lowStockCount: number;
  lowStockItems: BranchLowStockItem[];
}

export interface BranchAnalyticsRollup {
  branchCount: number;
  orderCount: number;
  itemCount: number;
  grossSales: number;
  refundedTotal: number;
  netSales: number;
  averageOrderValue: number;
  unallocatedRefundTotal: number;
  unassignedSales: number;
  lowStockCount: number;
}

export interface BranchAnalyticsReport {
  reportType: 'branch_analytics';
  from: string;
  to: string;
  branches: BranchAnalyticsEntry[];
  rollup: BranchAnalyticsRollup;
}

export function useBranchAnalytics(range: { from: string; to: string }, enabled = true) {
  return useQuery({
    queryKey: ['admin', 'analytics', 'branches', range.from, range.to],
    enabled,
    queryFn: async () =>
      (
        await api.get<BranchAnalyticsReport>(
          `/admin/analytics/branches?from=${encodeURIComponent(range.from)}&to=${encodeURIComponent(range.to)}`
        )
      ).data,
  });
}
