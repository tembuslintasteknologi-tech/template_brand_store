/**
 * Free shipping cross subsidy repository (PRC-005).
 *
 * The only file that touches `shipping_subsidy_plans` and `shipping_subsidy_events`. All math
 * lives in `subsidyEngine.ts`, so this layer stays a thin normalizer: DB rows arrive as strings
 * and JSON, the engine only ever sees numbers.
 *
 * Two rules keep the feature honest:
 * - A plan stores the accepted snapshot (`appliedMarkups`), so checkout applies the same
 *   percentages the seller approved. It never recomputes them while a customer pays.
 * - Monitoring reads the events ledger, not the plan projection, so profit or loss is measured
 *   with real absorbed shipping and real collected markup.
 */

import { and, asc, desc, eq, gte, inArray, lte, sql } from 'drizzle-orm';
import { db } from '../../db/index.js';
import {
  orderItems,
  orders,
  products,
  shippingSubsidyEvents,
  shippingSubsidyPlans,
  storeLocations,
} from '../../db/schema.js';
import { recordAdminAction } from '../admin/auditLog.js';
import { REVENUE_STATUSES } from '../finance/financeService.js';
import { roundMoney } from '../pricing/pricingEngine.js';
import { getStoreLocation } from '../config/storeLocations.js';
import {
  DEFAULT_MAX_MARKUP_PERCENT,
  SubsidyError,
  evaluateSubsidyPerformance,
  isUuid,
  normalizeSubsidyPlanInput,
  recommendSubsidyPlan,
  verdictFor,
  type DonorCandidate,
  type MarkupInput,
  type SubsidyMode,
  type SubsidyPerformance,
  type SubsidyRecommendation,
} from './subsidyEngine.js';

/** How far back the recommendation reads sales history. Long enough to smooth a slow week. */
export const RECOMMENDATION_WINDOW_DAYS = 30;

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
  verdict: ReturnType<typeof verdictFor>;
  isActive: boolean;
  createdBy: string | null;
  createdAt: Date;
  updatedAt: Date;
}

function toNumber(value: unknown, fallback = 0): number {
  if (value === null || value === undefined || value === '') return fallback;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function normalizeMarkupSnapshot(value: unknown): MarkupInput[] {
  if (!Array.isArray(value)) return [];
  const latest = new Map<string, MarkupInput>();
  for (const raw of value) {
    const productId = (raw as any)?.productId;
    const percent = Number((raw as any)?.markupPercent);
    if (!isUuid(productId) || !Number.isFinite(percent) || percent < 0 || percent > 100) continue;
    latest.set(productId, { productId, markupPercent: Math.round(percent * 100) / 100 });
  }
  return Array.from(latest.values());
}

export function normalizeSubsidyPlanRow(row: any): SubsidyPlan {
  return {
    id: row.id,
    branchId: row.branchId,
    name: row.name,
    targetProductId: row.targetProductId,
    targetProductTitle: row.targetProductTitle ?? null,
    mode: (row.mode as SubsidyMode) ?? 'cross_subsidy',
    shippingCost: roundMoney(toNumber(row.shippingCost)),
    maxMarkupPercent: toNumber(row.maxMarkupPercent, DEFAULT_MAX_MARKUP_PERCENT),
    appliedMarkups: normalizeMarkupSnapshot(row.appliedMarkups),
    expectedRecovery: roundMoney(toNumber(row.expectedRecovery)),
    unallocatedAmount: roundMoney(toNumber(row.unallocatedAmount)),
    verdict: verdictFor(roundMoney(toNumber(row.expectedRecovery) - toNumber(row.shippingCost))),
    isActive: row.isActive === true,
    createdBy: row.createdBy ?? null,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

const planSelection = {
  id: shippingSubsidyPlans.id,
  branchId: shippingSubsidyPlans.branchId,
  name: shippingSubsidyPlans.name,
  targetProductId: shippingSubsidyPlans.targetProductId,
  targetProductTitle: products.title,
  mode: shippingSubsidyPlans.mode,
  shippingCost: shippingSubsidyPlans.shippingCost,
  maxMarkupPercent: shippingSubsidyPlans.maxMarkupPercent,
  appliedMarkups: shippingSubsidyPlans.appliedMarkups,
  expectedRecovery: shippingSubsidyPlans.expectedRecovery,
  unallocatedAmount: shippingSubsidyPlans.unallocatedAmount,
  isActive: shippingSubsidyPlans.isActive,
  createdBy: shippingSubsidyPlans.createdBy,
  createdAt: shippingSubsidyPlans.createdAt,
  updatedAt: shippingSubsidyPlans.updatedAt,
};

function planQuery() {
  return db
    .select(planSelection)
    .from(shippingSubsidyPlans)
    .leftJoin(products, eq(shippingSubsidyPlans.targetProductId, products.id));
}

export async function listSubsidyPlans(branchId: string): Promise<SubsidyPlan[]> {
  const rows = await planQuery()
    .where(eq(shippingSubsidyPlans.branchId, branchId))
    .orderBy(desc(shippingSubsidyPlans.isActive), desc(shippingSubsidyPlans.createdAt));
  return rows.map(normalizeSubsidyPlanRow);
}

export async function getSubsidyPlan(
  branchId: string,
  planId: string
): Promise<SubsidyPlan | null> {
  if (!isUuid(planId)) return null;
  const [row] = await planQuery()
    .where(and(eq(shippingSubsidyPlans.id, planId), eq(shippingSubsidyPlans.branchId, branchId)))
    .limit(1);
  return row ? normalizeSubsidyPlanRow(row) : null;
}

export interface BranchSalesHistory {
  donors: DonorCandidate[];
  orderCount: number;
  windowDays: number;
}

/**
 * Donors come from the branch own order history. A product with zero sales is kept when it is
 * the free-shipping target, because the target must be eligible even on its first day, but it
 * never joins the cross subsidy pool on zero demand.
 */
export async function branchSalesHistory(input: {
  branchId: string;
  targetProductId?: string | null;
  days?: number;
  now?: Date;
}): Promise<BranchSalesHistory> {
  const now = input.now ?? new Date();
  const windowDays = Math.min(
    Math.max(Math.floor(input.days ?? RECOMMENDATION_WINDOW_DAYS), 7),
    180
  );
  const from = new Date(now.getTime() - windowDays * 24 * 60 * 60 * 1000);

  const rows = await db
    .select({
      productId: orderItems.productId,
      title: products.title,
      basePrice: products.basePrice,
      compareAtPrice: products.compareAtPrice,
      categoryId: products.categoryId,
      unitsSold: sql<number>`coalesce(sum(${orderItems.quantity}), 0)::int`,
      revenue: sql<string>`coalesce(sum(${orderItems.totalPrice}), 0)`,
    })
    .from(orderItems)
    .innerJoin(orders, eq(orderItems.orderId, orders.id))
    .innerJoin(products, eq(orderItems.productId, products.id))
    .where(
      and(
        eq(orderItems.sourceBranchId, input.branchId),
        inArray(orders.status, REVENUE_STATUSES),
        gte(orders.createdAt, from)
      )
    )
    .groupBy(
      orderItems.productId,
      products.title,
      products.basePrice,
      products.compareAtPrice,
      products.categoryId
    );

  const donors: DonorCandidate[] = rows.map((row) => ({
    productId: row.productId,
    title: row.title,
    basePrice: toNumber(row.basePrice),
    compareAtPrice: row.compareAtPrice == null ? null : toNumber(row.compareAtPrice),
    unitsSold: toNumber(row.unitsSold),
    revenue: roundMoney(toNumber(row.revenue)),
    categoryId: row.categoryId ?? null,
  }));

  if (input.targetProductId && isUuid(input.targetProductId)) {
    const existing = donors.find((donor) => donor.productId === input.targetProductId);
    if (!existing) {
      const [product] = await db
        .select({
          id: products.id,
          title: products.title,
          basePrice: products.basePrice,
          compareAtPrice: products.compareAtPrice,
          categoryId: products.categoryId,
        })
        .from(products)
        .where(eq(products.id, input.targetProductId))
        .limit(1);
      if (!product) {
        throw new SubsidyError(
          'TARGET_PRODUCT_NOT_FOUND',
          'Produk target gratis ongkir tidak ditemukan',
          404
        );
      }
      donors.push({
        productId: product.id,
        title: product.title,
        basePrice: toNumber(product.basePrice),
        compareAtPrice: product.compareAtPrice == null ? null : toNumber(product.compareAtPrice),
        unitsSold: 0,
        revenue: 0,
        categoryId: product.categoryId ?? null,
      });
    }
  }

  const [countRow] = await db
    .select({ orderCount: sql<number>`count(distinct ${orders.id})::int` })
    .from(orders)
    .innerJoin(orderItems, eq(orderItems.orderId, orders.id))
    .where(
      and(
        eq(orderItems.sourceBranchId, input.branchId),
        inArray(orders.status, REVENUE_STATUSES),
        gte(orders.createdAt, from)
      )
    );

  return {
    donors,
    orderCount: toNumber(countRow?.orderCount),
    windowDays,
  };
}

export interface RecommendationInput {
  branchId: string;
  targetProductId?: string | null;
  mode: SubsidyMode;
  shippingCost: number;
  maxMarkupPercent?: number | null;
  manualMarkups?: MarkupInput[];
  days?: number;
  now?: Date;
}

/**
 * Reads the branch history once, then hands everything to the pure engine. The engine owns the
 * allocation, the price ceiling, and the verdict, so this function never adjusts a number.
 */
export async function buildSubsidyRecommendation(
  input: RecommendationInput
): Promise<SubsidyRecommendation & { windowDays: number; targetProductTitle: string | null }> {
  const branch = await getStoreLocation(input.branchId);
  if (!branch) {
    throw new SubsidyError('BRANCH_NOT_FOUND', `Cabang tidak ditemukan: ${input.branchId}`, 404);
  }

  const history = await branchSalesHistory({
    branchId: input.branchId,
    targetProductId: input.targetProductId ?? null,
    days: input.days,
    now: input.now,
  });

  const recommendation = recommendSubsidyPlan({
    mode: input.mode,
    targetProductId: input.targetProductId ?? null,
    shippingCost: input.shippingCost,
    maxMarkupPercent: input.maxMarkupPercent ?? DEFAULT_MAX_MARKUP_PERCENT,
    donors: history.donors,
    orderCount: history.orderCount,
    manualMarkups: input.manualMarkups ?? [],
  });

  const targetProductTitle = input.targetProductId
    ? (history.donors.find((donor) => donor.productId === input.targetProductId)?.title ?? null)
    : null;

  return { ...recommendation, windowDays: history.windowDays, targetProductTitle };
}

interface PlanSnapshot {
  mode: SubsidyMode;
  targetProductId: string;
  shippingCost: number;
  maxMarkupPercent: number;
  appliedMarkups: MarkupInput[];
  expectedRecovery: number;
  unallocatedAmount: number;
  verdict: ReturnType<typeof verdictFor>;
}

/**
 * Turns validated input into the snapshot that will be frozen into the row. Manual markups are
 * re-checked against the branch assortment so a typo cannot silently mark up nothing.
 */
async function buildPlanSnapshot(
  branchId: string,
  raw: unknown
): Promise<{
  normalized: ReturnType<typeof normalizeSubsidyPlanInput>;
  snapshot: PlanSnapshot;
}> {
  const normalized = normalizeSubsidyPlanInput(raw);

  const recommendation = await buildSubsidyRecommendation({
    branchId,
    targetProductId: normalized.targetProductId,
    mode: normalized.mode,
    shippingCost: normalized.shippingCost,
    maxMarkupPercent: normalized.maxMarkupPercent,
    manualMarkups: normalized.mode === 'manual' ? normalized.appliedMarkups : [],
  });

  if (normalized.mode === 'manual') {
    const applied = new Set(recommendation.donors.map((donor) => donor.productId));
    const missing = normalized.appliedMarkups
      .map((markup) => markup.productId)
      .filter((productId) => !applied.has(productId));
    if (missing.length > 0) {
      throw new SubsidyError(
        'MARKUP_PRODUCT_NOT_FOUND',
        'Produk yang dimarkup manual harus punya riwayat penjualan di cabang ini atau menjadi produk target'
      );
    }
  }

  return {
    normalized,
    snapshot: {
      mode: normalized.mode,
      targetProductId: normalized.targetProductId,
      shippingCost: normalized.shippingCost,
      maxMarkupPercent: normalized.maxMarkupPercent,
      appliedMarkups: recommendation.donors.map((donor) => ({
        productId: donor.productId,
        markupPercent: donor.markupPercent,
      })),
      expectedRecovery: recommendation.expectedRecovery,
      unallocatedAmount: recommendation.unallocatedAmount,
      verdict: recommendation.verdict,
    },
  };
}

async function assertTargetIsFree(branchId: string, targetProductId: string, planId?: string) {
  const [existing] = await db
    .select({ id: shippingSubsidyPlans.id })
    .from(shippingSubsidyPlans)
    .where(
      and(
        eq(shippingSubsidyPlans.branchId, branchId),
        eq(shippingSubsidyPlans.targetProductId, targetProductId)
      )
    )
    .limit(1);

  if (existing && existing.id !== planId) {
    throw new SubsidyError(
      'SUBSIDY_PLAN_EXISTS',
      'Produk ini sudah punya rencana gratis ongkir di cabang tersebut. Ubah rencana yang ada.',
      409
    );
  }
}

export async function createSubsidyPlan(input: {
  branchId: string;
  actorId: string;
  body: unknown;
}): Promise<SubsidyPlan> {
  const { normalized, snapshot } = await buildPlanSnapshot(input.branchId, input.body);
  await assertTargetIsFree(input.branchId, normalized.targetProductId);

  const [row] = await db
    .insert(shippingSubsidyPlans)
    .values({
      branchId: input.branchId,
      name: normalized.name,
      targetProductId: normalized.targetProductId,
      mode: snapshot.mode,
      shippingCost: snapshot.shippingCost.toFixed(2),
      maxMarkupPercent: snapshot.maxMarkupPercent.toFixed(2),
      appliedMarkups: snapshot.appliedMarkups as any,
      expectedRecovery: snapshot.expectedRecovery.toFixed(2),
      unallocatedAmount: snapshot.unallocatedAmount.toFixed(2),
      verdict: snapshot.verdict,
      isActive: normalized.isActive,
      createdBy: isUuid(input.actorId) ? input.actorId : null,
    })
    .returning();

  await recordAdminAction({
    actorId: input.actorId,
    action: 'subsidy.plan_create',
    targetType: 'shipping_subsidy_plan',
    targetId: row.id,
    metadata: {
      branchId: input.branchId,
      targetProductId: normalized.targetProductId,
      mode: snapshot.mode,
      expectedRecovery: snapshot.expectedRecovery,
      unallocatedAmount: snapshot.unallocatedAmount,
    },
  });

  return normalizeSubsidyPlanRow({ ...row, targetProductTitle: undefined });
}

export async function updateSubsidyPlan(input: {
  branchId: string;
  planId: string;
  actorId: string;
  body: unknown;
}): Promise<SubsidyPlan> {
  const current = await getSubsidyPlan(input.branchId, input.planId);
  if (!current) {
    throw new SubsidyError('SUBSIDY_PLAN_NOT_FOUND', 'Rencana gratis ongkir tidak ditemukan', 404);
  }

  // A patch only carries the fields it changes, so the current row fills the rest before the
  // snapshot is rebuilt. Rebuilding keeps stored markups consistent with the new numbers.
  const merged = {
    name: current.name,
    targetProductId: current.targetProductId,
    mode: current.mode,
    shippingCost: current.shippingCost,
    maxMarkupPercent: current.maxMarkupPercent,
    appliedMarkups: current.appliedMarkups,
    isActive: current.isActive,
    ...(input.body as Record<string, unknown>),
  };

  const { normalized, snapshot } = await buildPlanSnapshot(input.branchId, merged);
  await assertTargetIsFree(input.branchId, normalized.targetProductId, current.id);

  const [row] = await db
    .update(shippingSubsidyPlans)
    .set({
      name: normalized.name,
      targetProductId: normalized.targetProductId,
      mode: snapshot.mode,
      shippingCost: snapshot.shippingCost.toFixed(2),
      maxMarkupPercent: snapshot.maxMarkupPercent.toFixed(2),
      appliedMarkups: snapshot.appliedMarkups as any,
      expectedRecovery: snapshot.expectedRecovery.toFixed(2),
      unallocatedAmount: snapshot.unallocatedAmount.toFixed(2),
      verdict: snapshot.verdict,
      isActive: normalized.isActive,
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(shippingSubsidyPlans.id, current.id),
        eq(shippingSubsidyPlans.branchId, input.branchId)
      )
    )
    .returning();

  await recordAdminAction({
    actorId: input.actorId,
    action: 'subsidy.plan_update',
    targetType: 'shipping_subsidy_plan',
    targetId: current.id,
    metadata: {
      branchId: input.branchId,
      targetProductId: normalized.targetProductId,
      mode: snapshot.mode,
      isActive: normalized.isActive,
      expectedRecovery: snapshot.expectedRecovery,
    },
  });

  return normalizeSubsidyPlanRow({ ...row, targetProductTitle: current.targetProductTitle });
}

export async function deleteSubsidyPlan(input: {
  branchId: string;
  planId: string;
  actorId: string;
}): Promise<{ id: string }> {
  const current = await getSubsidyPlan(input.branchId, input.planId);
  if (!current) {
    throw new SubsidyError('SUBSIDY_PLAN_NOT_FOUND', 'Rencana gratis ongkir tidak ditemukan', 404);
  }

  await db
    .delete(shippingSubsidyPlans)
    .where(
      and(
        eq(shippingSubsidyPlans.id, current.id),
        eq(shippingSubsidyPlans.branchId, input.branchId)
      )
    );

  await recordAdminAction({
    actorId: input.actorId,
    action: 'subsidy.plan_delete',
    targetType: 'shipping_subsidy_plan',
    targetId: current.id,
    metadata: { branchId: input.branchId, targetProductId: current.targetProductId },
  });

  return { id: current.id };
}

/**
 * Picks the plan that applies to a cart. Only plans whose target is in the cart qualify, and the
 * oldest one wins, so two plans can never fight over the same order.
 */
export async function resolveActiveSubsidyPlan(
  branchId: string | null,
  productIds: string[]
): Promise<SubsidyPlan | null> {
  if (!branchId || !isUuid(branchId) || productIds.length === 0) return null;

  const rows = await planQuery()
    .where(
      and(eq(shippingSubsidyPlans.branchId, branchId), eq(shippingSubsidyPlans.isActive, true))
    )
    .orderBy(asc(shippingSubsidyPlans.createdAt), asc(shippingSubsidyPlans.id));

  const wanted = new Set(productIds);
  const match = rows.find((row) => wanted.has(row.targetProductId));
  return match ? normalizeSubsidyPlanRow(match) : null;
}

export interface SubsidyEventInput {
  planId: string | null;
  branchId: string | null;
  orderId: string;
  targetProductId: string | null;
  mode: string;
  shippingAbsorbed: number;
  markupCollected: number;
  markups: MarkupInput[];
}

/** Writes the real per-order numbers that monitoring is allowed to read. */
export async function recordSubsidyEvent(input: SubsidyEventInput): Promise<void> {
  await db.insert(shippingSubsidyEvents).values({
    planId: input.planId,
    branchId: input.branchId,
    orderId: input.orderId,
    targetProductId: input.targetProductId,
    mode: input.mode,
    shippingAbsorbed: roundMoney(Math.max(0, input.shippingAbsorbed)).toFixed(2),
    markupCollected: roundMoney(Math.max(0, input.markupCollected)).toFixed(2),
    netAmount: roundMoney(input.markupCollected - input.shippingAbsorbed).toFixed(2),
    markupSnapshot: input.markups as any,
  });
}

export interface SubsidyPlanPerformance extends SubsidyPerformance {
  planId: string | null;
  planName: string | null;
  mode: string;
}

export interface SubsidyBranchPerformance extends SubsidyPerformance {
  branchId: string | null;
  branchName: string | null;
  plans: SubsidyPlanPerformance[];
}

export interface SubsidyMonitoringReport {
  from: string;
  to: string;
  activePlanCount: number;
  branches: SubsidyBranchPerformance[];
  totals: SubsidyPerformance;
}

function resolveWindow(from?: string | null, to?: string | null, now = new Date()) {
  const parse = (value: string | null | undefined, fallback: Date) => {
    if (!value) return fallback;
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? fallback : parsed;
  };
  const end = parse(to, now);
  const start = parse(
    from,
    new Date(end.getTime() - RECOMMENDATION_WINDOW_DAYS * 24 * 60 * 60 * 1000)
  );
  return { from: start, to: end };
}

/**
 * Super admin view. It never approves a plan, it only reports whether the seller decision made
 * or lost money, per branch and per plan, from the real ledger.
 */
export async function subsidyMonitoringReport(
  input: {
    from?: string | null;
    to?: string | null;
    now?: Date;
  } = {}
): Promise<SubsidyMonitoringReport> {
  const range = resolveWindow(input.from, input.to, input.now ?? new Date());

  const rows = await db
    .select({
      branchId: shippingSubsidyEvents.branchId,
      branchName: storeLocations.name,
      planId: shippingSubsidyEvents.planId,
      planName: shippingSubsidyPlans.name,
      mode: shippingSubsidyEvents.mode,
      orderCount: sql<number>`count(*)::int`,
      shippingAbsorbed: sql<string>`coalesce(sum(${shippingSubsidyEvents.shippingAbsorbed}), 0)`,
      markupCollected: sql<string>`coalesce(sum(${shippingSubsidyEvents.markupCollected}), 0)`,
    })
    .from(shippingSubsidyEvents)
    .leftJoin(storeLocations, eq(shippingSubsidyEvents.branchId, storeLocations.id))
    .leftJoin(shippingSubsidyPlans, eq(shippingSubsidyEvents.planId, shippingSubsidyPlans.id))
    .where(
      and(
        gte(shippingSubsidyEvents.createdAt, range.from),
        lte(shippingSubsidyEvents.createdAt, range.to)
      )
    )
    .groupBy(
      shippingSubsidyEvents.branchId,
      storeLocations.name,
      shippingSubsidyEvents.planId,
      shippingSubsidyPlans.name,
      shippingSubsidyEvents.mode
    );

  const [activeRow] = await db
    .select({ total: sql<number>`count(*)::int` })
    .from(shippingSubsidyPlans)
    .where(eq(shippingSubsidyPlans.isActive, true));

  const branchMap = new Map<string, SubsidyBranchPerformance>();
  for (const row of rows) {
    const key = row.branchId ?? 'unknown';
    const plan: SubsidyPlanPerformance = {
      planId: row.planId,
      planName: row.planName,
      mode: row.mode,
      ...evaluateSubsidyPerformance({
        shippingAbsorbed: toNumber(row.shippingAbsorbed),
        markupCollected: toNumber(row.markupCollected),
        orderCount: toNumber(row.orderCount),
      }),
    };

    const branch = branchMap.get(key) ?? {
      branchId: row.branchId,
      branchName: row.branchName,
      shippingAbsorbed: 0,
      markupCollected: 0,
      netAmount: 0,
      netPerOrder: 0,
      recoveryPercent: 0,
      orderCount: 0,
      verdict: verdictFor(0),
      plans: [],
    };

    branch.plans.push(plan);
    branchMap.set(key, branch);
  }

  const branches = Array.from(branchMap.values()).map((branch) => {
    const shippingAbsorbed = roundMoney(
      branch.plans.reduce((sum, plan) => sum + plan.shippingAbsorbed, 0)
    );
    const markupCollected = roundMoney(
      branch.plans.reduce((sum, plan) => sum + plan.markupCollected, 0)
    );
    const orderCount = branch.plans.reduce((sum, plan) => sum + plan.orderCount, 0);
    branch.plans.sort((a, b) => b.netAmount - a.netAmount);
    return {
      ...branch,
      ...evaluateSubsidyPerformance({ shippingAbsorbed, markupCollected, orderCount }),
    };
  });

  branches.sort((a, b) => b.netAmount - a.netAmount);

  const totals = evaluateSubsidyPerformance({
    shippingAbsorbed: branches.reduce((sum, branch) => sum + branch.shippingAbsorbed, 0),
    markupCollected: branches.reduce((sum, branch) => sum + branch.markupCollected, 0),
    orderCount: branches.reduce((sum, branch) => sum + branch.orderCount, 0),
  });

  return {
    from: range.from.toISOString(),
    to: range.to.toISOString(),
    activePlanCount: toNumber(activeRow?.total),
    branches,
    totals,
  };
}
