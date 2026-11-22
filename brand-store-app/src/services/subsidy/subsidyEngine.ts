/**
 * Free shipping cross subsidy engine.
 *
 * A branch can decide that one product ships for free. The shipping cost does not disappear, so
 * the brand covers it from somewhere. Two honest ways exist and the seller picks one:
 * - `absorb_on_target`: the free shipping product itself is marked up.
 * - `cross_subsidy`: other products of the same branch are marked up, weighted by what actually
 *   sold, so the burden lands on lines that move instead of on a product nobody buys.
 * - `manual`: the seller sets the markup percentages per product and the engine only checks them
 *   against the price ceiling.
 *
 * The recommendation never invents demand. It reads `unitsSold` and `revenue` from the branch own
 * order history, converts a donor share into a percentage of its price, and refuses to push a
 * price above `compareAtPrice` because that struck-through price is the ceiling the store already
 * advertises. Money that cannot be recovered under the ceiling is reported as `unallocatedAmount`
 * instead of being hidden inside a bigger percentage.
 *
 * Everything here is pure and deterministic. No clock, no database, no network.
 */

import { roundMoney } from '../pricing/pricingEngine.js';

export const SUBSIDY_MODES = ['absorb_on_target', 'cross_subsidy', 'manual'] as const;
export type SubsidyMode = (typeof SUBSIDY_MODES)[number];

/** Policy default. A plan may raise or lower it, per branch, without a code change. */
export const DEFAULT_MAX_MARKUP_PERCENT = 15;

/** One cent. Below this a difference is rounding noise, not profit or loss. */
export const SUBSIDY_EPSILON = 0.01;

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export class SubsidyError extends Error {
  readonly code: string;
  readonly status: number;

  constructor(code: string, message: string, status = 400) {
    super(message);
    this.name = 'SubsidyError';
    this.code = code;
    this.status = status;
  }
}

export function isUuid(value: unknown): value is string {
  return typeof value === 'string' && UUID_PATTERN.test(value);
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function roundPercent(value: number): number {
  return Math.round(value * 100) / 100;
}

/** One product that may carry part of the shipping cost. */
export interface DonorCandidate {
  productId: string;
  title: string;
  basePrice: number;
  compareAtPrice?: number | null;
  unitsSold: number;
  revenue: number;
  categoryId?: string | null;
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
  /** True when the price ceiling stopped the allocation before it covered its share. */
  clipped: boolean;
}

export type SubsidyVerdict = 'profitable' | 'break_even' | 'loss';

export interface SubsidyRecommendation {
  mode: SubsidyMode;
  targetProductId: string | null;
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
}

export interface MarkupInput {
  productId: string;
  markupPercent: number;
}

/** A cart line as the order layer sees it, before and after the subsidy markup. */
export interface SubsidyLine {
  productId: string;
  unitPrice: number;
  quantity: number;
}

export interface MarkedUpLine extends SubsidyLine {
  markupPercent: number;
  markupAmountPerUnit: number;
}

export interface MarkupApplication {
  lines: MarkedUpLine[];
  markupCollected: number;
}

export function normalizeSubsidyMode(value: unknown): SubsidyMode | null {
  const mode = String(value ?? '').trim();
  return (SUBSIDY_MODES as readonly string[]).includes(mode) ? (mode as SubsidyMode) : null;
}

/**
 * Highest markup a product can take before its price crosses the struck-through price. Without a
 * `compareAtPrice` the plan ceiling is the only limit.
 */
export function markupCeilingPercent(input: {
  basePrice: number;
  compareAtPrice?: number | null;
  maxMarkupPercent?: number | null;
}): number {
  const planCeiling =
    input.maxMarkupPercent == null || !Number.isFinite(Number(input.maxMarkupPercent))
      ? DEFAULT_MAX_MARKUP_PERCENT
      : clamp(Number(input.maxMarkupPercent), 0, 100);

  const base = Number(input.basePrice);
  const compare = input.compareAtPrice == null ? null : Number(input.compareAtPrice);
  if (!Number.isFinite(base) || base <= 0) return 0;
  if (compare == null || !Number.isFinite(compare) || compare <= base) return planCeiling;

  const headroom = ((compare - base) / base) * 100;
  return roundPercent(Math.min(planCeiling, headroom));
}

/**
 * Revenue share per donor, normalized to one. When a branch has no revenue yet the shares fall
 * back to equal weight so a brand new store still gets a usable suggestion.
 */
export function donorRevenueShares(donors: DonorCandidate[]): Map<string, number> {
  const valid = donors.filter((donor) => Number.isFinite(donor.revenue) && donor.revenue > 0);
  const shares = new Map<string, number>();

  if (valid.length === 0) {
    for (const donor of donors) {
      shares.set(donor.productId, donors.length > 0 ? 1 / donors.length : 0);
    }
    return shares;
  }

  const total = valid.reduce((sum, donor) => sum + donor.revenue, 0);
  for (const donor of donors) {
    const revenue = Number.isFinite(donor.revenue) && donor.revenue > 0 ? donor.revenue : 0;
    shares.set(donor.productId, total > 0 ? revenue / total : 0);
  }
  return shares;
}

function isHistoricalDonor(donor: DonorCandidate): boolean {
  return Number.isFinite(donor.unitsSold) && donor.unitsSold > 0;
}

function expectedUnits(donor: DonorCandidate, orderCount: number, usedHistory: boolean): number {
  if (usedHistory && orderCount > 0) {
    const units = donor.unitsSold / orderCount;
    if (Number.isFinite(units) && units > 0) return units;
  }
  // Without usable history, one unit per order is the only assumption that is not invented data.
  return 1;
}

function buildAllocation(input: {
  donor: DonorCandidate;
  /** The percentage actually applied, already clamped. */
  markupPercent: number;
  /** The percentage the allocation wanted before the ceiling cut it down. */
  requestedMarkupPercent: number;
  ceilingPercent: number;
  revenueShare: number;
  expectedUnits: number;
}): DonorAllocation {
  const currentPrice = Number.isFinite(input.donor.basePrice) ? input.donor.basePrice : 0;
  const markupPercent = roundPercent(clamp(input.markupPercent, 0, input.ceilingPercent));
  const markupAmountPerUnit = roundMoney((currentPrice * markupPercent) / 100);
  const newPrice = roundMoney(currentPrice + markupAmountPerUnit);

  return {
    productId: input.donor.productId,
    title: input.donor.title,
    currentPrice,
    markupPercent,
    markupAmountPerUnit,
    newPrice,
    revenueShare: Math.round(input.revenueShare * 10000) / 10000,
    expectedUnitsPerOrder: Math.round(input.expectedUnits * 100) / 100,
    expectedRecoveryPerOrder: roundMoney(markupAmountPerUnit * input.expectedUnits),
    // Compare against what was requested, not against the applied value, otherwise every
    // allocation would look unclipped by comparing the clamped number with itself.
    clipped: markupPercent + 1e-9 < roundPercent(input.requestedMarkupPercent),
  };
}

/**
 * Splits one shipping cost across donors. Each pass gives a donor its revenue-weighted share, the
 * price ceiling clips it, and whatever is left is offered again to donors that still have room.
 * The loop is bounded, so a pathological input cannot spin.
 */
export function allocateCrossSubsidy(input: {
  shippingCost: number;
  donors: DonorCandidate[];
  orderCount?: number;
  maxMarkupPercent?: number | null;
}): { allocations: DonorAllocation[]; expectedRecovery: number; unallocatedAmount: number } {
  const shippingCost = Math.max(0, Number(input.shippingCost) || 0);
  const orderCount = Math.max(0, Number(input.orderCount) || 0);
  const usedHistory = orderCount > 0 && input.donors.some(isHistoricalDonor);

  const eligible = usedHistory ? input.donors.filter(isHistoricalDonor) : [...input.donors];
  if (shippingCost <= 0 || eligible.length === 0) {
    return { allocations: [], expectedRecovery: 0, unallocatedAmount: shippingCost };
  }

  const shares = donorRevenueShares(eligible);
  const ceilings = new Map<string, number>();
  const units = new Map<string, number>();
  for (const donor of eligible) {
    ceilings.set(
      donor.productId,
      markupCeilingPercent({
        basePrice: donor.basePrice,
        compareAtPrice: donor.compareAtPrice ?? null,
        maxMarkupPercent: input.maxMarkupPercent ?? DEFAULT_MAX_MARKUP_PERCENT,
      })
    );
    units.set(donor.productId, expectedUnits(donor, orderCount, usedHistory));
  }

  // Pass zero: the revenue share is turned into "this share of the shipping cost per order",
  // then into a percentage of the donor price for the expected units per order.
  const markupPercent = new Map<string, number>();
  // Keeps the requested percentage so `clipped` stays truthful after the ceiling cuts it.
  const requestedPercent = new Map<string, number>();
  let recovery = 0;

  for (const donor of eligible) {
    const share = shares.get(donor.productId) ?? 0;
    const price = Number(donor.basePrice);
    const perOrderUnits = units.get(donor.productId) ?? 1;
    const ceiling = ceilings.get(donor.productId) ?? 0;
    const raw =
      price > 0 && perOrderUnits > 0 ? ((shippingCost * share) / (price * perOrderUnits)) * 100 : 0;
    const applied = roundPercent(clamp(raw, 0, ceiling));
    markupPercent.set(donor.productId, applied);
    requestedPercent.set(donor.productId, roundPercent(raw));
    recovery += roundMoney((price * applied * perOrderUnits) / 100);
  }

  // Later passes: give the leftover to donors that still have ceiling room, proportional to the
  // room they have left in money terms. Zero room means zero weight.
  for (let pass = 0; pass < 8; pass += 1) {
    const unallocated = roundMoney(shippingCost - recovery);
    if (unallocated <= SUBSIDY_EPSILON) break;

    let totalRoom = 0;
    const rooms = new Map<string, number>();
    for (const donor of eligible) {
      const price = Number(donor.basePrice);
      const perOrderUnits = units.get(donor.productId) ?? 1;
      const ceiling = ceilings.get(donor.productId) ?? 0;
      const applied = markupPercent.get(donor.productId) ?? 0;
      const roomMoney = ((ceiling - applied) / 100) * price * perOrderUnits;
      const room = Number.isFinite(roomMoney) && roomMoney > 0 ? roomMoney : 0;
      rooms.set(donor.productId, room);
      totalRoom += room;
    }
    if (totalRoom <= SUBSIDY_EPSILON) break;

    let gained = 0;
    for (const donor of eligible) {
      const price = Number(donor.basePrice);
      const perOrderUnits = units.get(donor.productId) ?? 1;
      if (price <= 0 || perOrderUnits <= 0) continue;
      const room = rooms.get(donor.productId) ?? 0;
      if (room <= 0) continue;
      const additionMoney = Math.min((unallocated * room) / totalRoom, room);
      const additionPercent = (additionMoney / (price * perOrderUnits)) * 100;
      const ceiling = ceilings.get(donor.productId) ?? 0;
      const next = roundPercent(
        clamp((markupPercent.get(donor.productId) ?? 0) + additionPercent, 0, ceiling)
      );
      const previous = markupPercent.get(donor.productId) ?? 0;
      markupPercent.set(donor.productId, next);
      requestedPercent.set(
        donor.productId,
        roundPercent((requestedPercent.get(donor.productId) ?? previous) + additionPercent)
      );
      gained += roundMoney(((next - previous) / 100) * price * perOrderUnits);
    }
    recovery = roundMoney(recovery + gained);
    if (gained <= SUBSIDY_EPSILON) break;
  }

  const allocations = eligible.map((donor) =>
    buildAllocation({
      donor,
      markupPercent: markupPercent.get(donor.productId) ?? 0,
      requestedMarkupPercent: requestedPercent.get(donor.productId) ?? 0,
      ceilingPercent: ceilings.get(donor.productId) ?? 0,
      revenueShare: shares.get(donor.productId) ?? 0,
      expectedUnits: units.get(donor.productId) ?? 1,
    })
  );

  allocations.sort(
    (a, b) =>
      b.expectedRecoveryPerOrder - a.expectedRecoveryPerOrder ||
      b.markupPercent - a.markupPercent ||
      a.title.localeCompare(b.title) ||
      a.productId.localeCompare(b.productId)
  );

  const expectedRecovery = roundMoney(
    allocations.reduce((sum, allocation) => sum + allocation.expectedRecoveryPerOrder, 0)
  );

  return {
    allocations,
    expectedRecovery,
    unallocatedAmount: roundMoney(Math.max(0, shippingCost - expectedRecovery)),
  };
}

export function verdictFor(netAmount: number): SubsidyVerdict {
  if (netAmount > SUBSIDY_EPSILON) return 'profitable';
  if (netAmount < -SUBSIDY_EPSILON) return 'loss';
  return 'break_even';
}

function manualAllocations(input: {
  donors: DonorCandidate[];
  manualMarkups: MarkupInput[];
  maxMarkupPercent?: number | null;
  orderCount: number;
}): DonorAllocation[] {
  const orderCount = Math.max(0, Number(input.orderCount) || 0);
  const usedHistory = orderCount > 0 && input.donors.some(isHistoricalDonor);
  const shares = donorRevenueShares(input.donors);
  const byId = new Map(input.donors.map((donor) => [donor.productId, donor]));
  const latest = new Map<string, number>();

  for (const markup of input.manualMarkups) {
    if (!isUuid(markup.productId)) continue;
    const percent = Number(markup.markupPercent);
    if (!Number.isFinite(percent)) continue;
    latest.set(markup.productId, percent);
  }

  const allocations: DonorAllocation[] = [];
  for (const [productId, percent] of latest) {
    const donor = byId.get(productId);
    if (!donor) continue;
    allocations.push(
      buildAllocation({
        donor,
        markupPercent: percent,
        requestedMarkupPercent: percent,
        ceilingPercent: markupCeilingPercent({
          basePrice: donor.basePrice,
          compareAtPrice: donor.compareAtPrice ?? null,
          maxMarkupPercent: input.maxMarkupPercent ?? DEFAULT_MAX_MARKUP_PERCENT,
        }),
        revenueShare: shares.get(productId) ?? 0,
        expectedUnits: expectedUnits(donor, orderCount, usedHistory),
      })
    );
  }

  allocations.sort(
    (a, b) =>
      b.expectedRecoveryPerOrder - a.expectedRecoveryPerOrder ||
      a.title.localeCompare(b.title) ||
      a.productId.localeCompare(b.productId)
  );
  return allocations;
}

export interface RecommendSubsidyInput {
  mode: SubsidyMode;
  targetProductId?: string | null;
  shippingCost: number;
  maxMarkupPercent?: number | null;
  donors: DonorCandidate[];
  orderCount?: number;
  manualMarkups?: MarkupInput[];
}

/**
 * Builds the recommendation the seller sees before accepting it. The result is a proposal only:
 * nothing is stored until the seller accepts it, and the plan keeps the accepted snapshot so the
 * order layer never has to recompute a percentage while a customer is checking out.
 */
export function recommendSubsidyPlan(input: RecommendSubsidyInput): SubsidyRecommendation {
  const shippingCost = Math.max(0, Number(input.shippingCost) || 0);
  const orderCount = Math.max(0, Number(input.orderCount) || 0);
  const maxMarkupPercent =
    input.maxMarkupPercent == null ? DEFAULT_MAX_MARKUP_PERCENT : Number(input.maxMarkupPercent);
  const targetProductId = isUuid(input.targetProductId) ? input.targetProductId : null;
  const usedHistory = orderCount > 0 && input.donors.some(isHistoricalDonor);

  let allocations: DonorAllocation[] = [];
  let unallocatedAmount = shippingCost;
  let reason = '';

  if (input.mode === 'manual') {
    allocations = manualAllocations({
      donors: input.donors,
      manualMarkups: input.manualMarkups ?? [],
      maxMarkupPercent,
      orderCount,
    });
    const recovery = roundMoney(
      allocations.reduce((sum, row) => sum + row.expectedRecoveryPerOrder, 0)
    );
    unallocatedAmount = roundMoney(Math.max(0, shippingCost - recovery));
    reason =
      allocations.length === 0
        ? 'Belum ada markup manual yang cocok dengan produk cabang ini.'
        : 'Markup manual dipakai apa adanya, lalu dijepit di plafon harga.';
  } else if (input.mode === 'absorb_on_target') {
    if (!targetProductId) {
      reason = 'Produk target gratis ongkir belum dipilih.';
    } else {
      const target = input.donors.find((donor) => donor.productId === targetProductId);
      if (!target) {
        reason = 'Produk target tidak punya riwayat penjualan di cabang ini.';
      } else {
        const result = allocateCrossSubsidy({
          shippingCost,
          donors: [target],
          orderCount,
          maxMarkupPercent,
        });
        allocations = result.allocations;
        unallocatedAmount = result.unallocatedAmount;
        reason =
          allocations.length > 0
            ? 'Beban ongkir ditanggung produk target sendiri.'
            : 'Harga produk target sudah menyentuh plafon, beban tidak bisa ditutup dari produk itu.';
      }
    }
  } else {
    const pool = targetProductId
      ? input.donors.filter((donor) => donor.productId !== targetProductId)
      : input.donors;
    if (pool.length === 0) {
      reason = 'Tidak ada produk lain yang bisa menjadi penopang ongkir.';
    } else {
      const result = allocateCrossSubsidy({
        shippingCost,
        donors: pool,
        orderCount,
        maxMarkupPercent,
      });
      allocations = result.allocations;
      unallocatedAmount = result.unallocatedAmount;
      reason =
        allocations.length > 0
          ? 'Beban ongkir dibagi ke produk lain sesuai porsi penjualannya.'
          : 'Semua produk penopang sudah menyentuh plafon harga.';
    }
  }

  const expectedRecovery = roundMoney(
    allocations.reduce((sum, allocation) => sum + allocation.expectedRecoveryPerOrder, 0)
  );
  const netAmount = roundMoney(expectedRecovery - shippingCost);

  if (!reason) {
    reason = 'Rekomendasi dihitung dari riwayat penjualan cabang.';
  }

  return {
    mode: input.mode,
    targetProductId,
    shippingCost,
    maxMarkupPercent: Number.isFinite(maxMarkupPercent)
      ? clamp(maxMarkupPercent, 0, 100)
      : DEFAULT_MAX_MARKUP_PERCENT,
    donors: allocations,
    expectedRecovery,
    unallocatedAmount,
    netAmount,
    verdict: verdictFor(netAmount),
    basis: {
      donorCount: allocations.length,
      orderCount,
      usedHistory,
      hasComparablePrice: allocations.some((allocation) => allocation.clipped),
    },
    reason,
  };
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

/**
 * Turns real order numbers into the profit or loss the super admin is allowed to read. The super
 * admin never approves a plan, so this is the only view that tells whether a seller decision paid
 * off.
 */
export function evaluateSubsidyPerformance(input: {
  shippingAbsorbed: number;
  markupCollected: number;
  orderCount?: number;
}): SubsidyPerformance {
  const shippingAbsorbed = roundMoney(Math.max(0, Number(input.shippingAbsorbed) || 0));
  const markupCollected = roundMoney(Math.max(0, Number(input.markupCollected) || 0));
  const orderCount = Math.max(0, Math.floor(Number(input.orderCount) || 0));
  const netAmount = roundMoney(markupCollected - shippingAbsorbed);

  return {
    shippingAbsorbed,
    markupCollected,
    netAmount,
    netPerOrder: orderCount > 0 ? roundMoney(netAmount / orderCount) : 0,
    recoveryPercent:
      shippingAbsorbed > 0 ? Math.round((markupCollected / shippingAbsorbed) * 10000) / 100 : 0,
    orderCount,
    verdict: verdictFor(netAmount),
  };
}

/**
 * Applies the accepted snapshot to cart lines. Percentages are applied per unit and rounded once,
 * so the amount the customer pays and the amount recorded as collected are the same number.
 */
export function applySubsidyMarkups(
  lines: SubsidyLine[],
  markups: MarkupInput[]
): MarkupApplication {
  const percentByProduct = new Map<string, number>();
  for (const markup of markups) {
    const percent = Number(markup.markupPercent);
    if (!isUuid(markup.productId) || !Number.isFinite(percent) || percent <= 0) continue;
    percentByProduct.set(markup.productId, clamp(percent, 0, 100));
  }

  let markupCollected = 0;
  const marked: MarkedUpLine[] = lines.map((line) => {
    const percent = percentByProduct.get(line.productId) ?? 0;
    const unitPrice = Number(line.unitPrice);
    if (percent <= 0 || !Number.isFinite(unitPrice) || unitPrice <= 0) {
      return { ...line, markupPercent: 0, markupAmountPerUnit: 0 };
    }
    const newUnit = roundMoney(unitPrice * (1 + percent / 100));
    const perUnit = roundMoney(newUnit - unitPrice);
    markupCollected = roundMoney(markupCollected + perUnit * line.quantity);
    return {
      ...line,
      unitPrice: newUnit,
      markupPercent: percent,
      markupAmountPerUnit: perUnit,
    };
  });

  return { lines: marked, markupCollected };
}

export interface SubsidyPlanInput {
  name: string;
  targetProductId: string;
  mode: SubsidyMode;
  shippingCost: number;
  maxMarkupPercent: number;
  appliedMarkups: MarkupInput[];
  isActive: boolean;
}

function normalizeMarkups(value: unknown): MarkupInput[] {
  if (value == null) return [];
  if (!Array.isArray(value)) {
    throw new SubsidyError('INVALID_MARKUPS', 'appliedMarkups harus berupa array');
  }

  const latest = new Map<string, MarkupInput>();
  for (const raw of value) {
    const productId = (raw as any)?.productId;
    const percent = Number((raw as any)?.markupPercent);
    if (!isUuid(productId)) {
      throw new SubsidyError(
        'INVALID_PRODUCT_ID',
        'Setiap markup harus menunjuk produk yang valid'
      );
    }
    if (!Number.isFinite(percent) || percent < 0 || percent > 100) {
      throw new SubsidyError('INVALID_MARKUP', 'Markup harus angka 0 sampai 100 persen');
    }
    latest.set(productId, { productId, markupPercent: roundPercent(percent) });
  }
  return Array.from(latest.values());
}

/** Validates raw request input once, so the repository only writes normalized values. */
export function normalizeSubsidyPlanInput(raw: unknown): SubsidyPlanInput {
  const body = (raw ?? {}) as Record<string, unknown>;
  const name = String(body.name ?? '').trim();
  if (name.length < 1 || name.length > 150) {
    throw new SubsidyError('INVALID_NAME', 'Nama rencana wajib 1 sampai 150 karakter');
  }

  if (!isUuid(body.targetProductId)) {
    throw new SubsidyError('INVALID_PRODUCT_ID', 'Produk target gratis ongkir tidak valid');
  }

  const mode = normalizeSubsidyMode(body.mode);
  if (!mode) {
    throw new SubsidyError(
      'INVALID_MODE',
      `Mode subsidi harus salah satu dari: ${SUBSIDY_MODES.join(', ')}`
    );
  }

  const shippingCost = Number(body.shippingCost ?? 0);
  if (!Number.isFinite(shippingCost) || shippingCost < 0 || shippingCost > 100_000_000) {
    throw new SubsidyError('INVALID_SHIPPING_COST', 'Biaya ongkir harus angka 0 sampai 100 juta');
  }

  const maxMarkupPercent =
    body.maxMarkupPercent == null ? DEFAULT_MAX_MARKUP_PERCENT : Number(body.maxMarkupPercent);
  if (!Number.isFinite(maxMarkupPercent) || maxMarkupPercent < 0 || maxMarkupPercent > 100) {
    throw new SubsidyError('INVALID_MAX_MARKUP', 'Plafon markup harus angka 0 sampai 100 persen');
  }

  const isActive =
    body.isActive == null ? true : body.isActive === true || body.isActive === 'true';

  return {
    name,
    targetProductId: body.targetProductId,
    mode,
    shippingCost: roundMoney(shippingCost),
    maxMarkupPercent: roundPercent(maxMarkupPercent),
    appliedMarkups: normalizeMarkups(body.appliedMarkups),
    isActive,
  };
}
