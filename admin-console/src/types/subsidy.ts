export const SUBSIDY_MODES = ['absorb_on_target', 'cross_subsidy', 'manual'] as const;

export type SubsidyMode = (typeof SUBSIDY_MODES)[number];

export type SubsidyVerdict = 'profitable' | 'break_even' | 'loss';

export interface MarkupInput {
  productId: string;
  markupPercent: number;
}

export interface DonorAllocation {
  productId: string;
  title: string;
  currentPrice: number;
  markupPercent: number;
  markupAmountPerUnit: number;
  newPrice: number;
  revenueShare: number;
  expectedUnitsPerOrder: number;
  expectedRecoveryPerOrder: number;
  clipped: boolean;
}

export interface SubsidyRecommendation {
  mode: SubsidyMode;
  targetProductId: string | null;
  targetProductTitle?: string | null;
  shippingCost: number;
  maxMarkupPercent: number;
  donors: DonorAllocation[];
  expectedRecovery: number;
  unallocatedAmount: number;
  netAmount: number;
  verdict: SubsidyVerdict;
  basis: {
    donorCount: number;
    orderCount: number;
    usedHistory: boolean;
    hasComparablePrice: boolean;
  };
  reason: string;
  windowDays?: number;
}

export interface SubsidyPlan {
  id: string;
  branchId: string;
  name: string;
  targetProductId: string;
  targetProductTitle: string | null;
  mode: SubsidyMode;
  shippingCost: number;
  maxMarkupPercent: number;
  appliedMarkups: MarkupInput[];
  expectedRecovery: number;
  unallocatedAmount: number;
  verdict: SubsidyVerdict;
  isActive: boolean;
  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface SubsidyPerformance {
  shippingAbsorbed: number;
  markupCollected: number;
  netAmount: number;
  netPerOrder: number;
  recoveryPercent: number;
  orderCount: number;
  verdict: SubsidyVerdict;
}

export interface PlanPerformance extends SubsidyPerformance {
  planId: string | null;
  planName: string | null;
  mode: string;
}

export interface BranchPerformance extends SubsidyPerformance {
  branchId: string | null;
  branchName: string | null;
  plans: PlanPerformance[];
}

export interface MonitoringReport {
  from: string;
  to: string;
  activePlanCount: number;
  branches: BranchPerformance[];
  totals: SubsidyPerformance;
}

export interface BranchPerformancePayload {
  from: string;
  to: string;
  branch: BranchPerformance | null;
  totals: SubsidyPerformance | null;
}
