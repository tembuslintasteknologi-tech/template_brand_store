/**
 * PRC-005: free shipping cross subsidy.
 *
 * The engine is pure, so every allocation, ceiling, and verdict rule is tested without a
 * database. The repository normalizer is tested with raw string rows, and the route guards are
 * tested through the real app to prove a customer cannot configure a branch plan.
 */

import { describe, it, after } from 'node:test';
import assert from 'node:assert';
import { createApp } from '../app.js';
import { closeRedis } from '../config/redis.js';
import { closeDatabase } from '../db/index.js';
import {
  DEFAULT_MAX_MARKUP_PERCENT,
  SUBSIDY_MODES,
  SubsidyError,
  allocateCrossSubsidy,
  applySubsidyMarkups,
  donorRevenueShares,
  evaluateSubsidyPerformance,
  markupCeilingPercent,
  normalizeSubsidyPlanInput,
  recommendSubsidyPlan,
  verdictFor,
  type DonorCandidate,
} from '../services/subsidy/subsidyEngine.js';
import { normalizeSubsidyPlanRow } from '../services/subsidy/subsidyRepository.js';
import { testTokens } from './helpers/authTokens.js';
import {
  ADMIN_PERMISSIONS,
  ROLE_PERMISSION_DEFAULTS,
  effectivePermissions,
} from '../services/auth/permissions.js';

const app = createApp();

let ipSeed = 1700;
function ip(): string {
  ipSeed += 1;
  return `10.46.${Math.floor(ipSeed / 250)}.${(ipSeed % 250) + 1}`;
}

function request(path: string, init: RequestInit = {}) {
  const headers = new Headers(init.headers);
  headers.set('x-forwarded-for', ip());
  return app.request(path, { ...init, headers });
}

function bearer(token: string): Record<string, string> {
  return { Authorization: `Bearer ${token}` };
}

after(async () => {
  await closeRedis();
  await closeDatabase();
});

function donor(overrides: Partial<DonorCandidate> = {}): DonorCandidate {
  return {
    productId: '11111111-1111-4111-8111-111111111111',
    title: 'Produk',
    basePrice: 100000,
    compareAtPrice: null,
    unitsSold: 10,
    revenue: 500000,
    ...overrides,
  };
}

describe('subsidy markup ceiling', () => {
  it('uses the plan ceiling when there is no struck-through price', () => {
    assert.strictEqual(markupCeilingPercent({ basePrice: 100000 }), DEFAULT_MAX_MARKUP_PERCENT);
    assert.strictEqual(markupCeilingPercent({ basePrice: 100000, maxMarkupPercent: 9 }), 9);
  });

  it('never pushes a price above compareAtPrice', () => {
    assert.strictEqual(
      markupCeilingPercent({ basePrice: 100000, compareAtPrice: 110000, maxMarkupPercent: 15 }),
      10
    );
  });

  it('ignores a compareAtPrice that is not actually higher', () => {
    assert.strictEqual(
      markupCeilingPercent({ basePrice: 100000, compareAtPrice: 95000, maxMarkupPercent: 12 }),
      12
    );
  });

  it('returns zero for a price that cannot be marked up', () => {
    assert.strictEqual(markupCeilingPercent({ basePrice: 0 }), 0);
    assert.strictEqual(markupCeilingPercent({ basePrice: -5 }), 0);
  });
});

describe('subsidy revenue shares', () => {
  it('weights donors by revenue', () => {
    const shares = donorRevenueShares([
      donor({ productId: '11111111-1111-4111-8111-111111111111', revenue: 600 }),
      donor({ productId: '22222222-2222-4222-8222-222222222222', revenue: 400 }),
    ]);
    assert.strictEqual(shares.get('11111111-1111-4111-8111-111111111111'), 0.6);
    assert.strictEqual(shares.get('22222222-2222-4222-8222-222222222222'), 0.4);
  });

  it('falls back to equal weight when a branch has no revenue yet', () => {
    const shares = donorRevenueShares([
      donor({ productId: '11111111-1111-4111-8111-111111111111', revenue: 0 }),
      donor({ productId: '22222222-2222-4222-8222-222222222222', revenue: 0 }),
    ]);
    assert.strictEqual(shares.get('11111111-1111-4111-8111-111111111111'), 0.5);
    assert.strictEqual(shares.get('22222222-2222-4222-8222-222222222222'), 0.5);
  });
});

describe('cross subsidy allocation', () => {
  it('splits one shipping cost by revenue share and expected units', () => {
    const result = allocateCrossSubsidy({
      shippingCost: 10000,
      orderCount: 10,
      maxMarkupPercent: 100,
      donors: [
        donor({
          productId: '11111111-1111-4111-8111-111111111111',
          title: 'A',
          basePrice: 100000,
          unitsSold: 10,
          revenue: 600000,
        }),
        donor({
          productId: '22222222-2222-4222-8222-222222222222',
          title: 'B',
          basePrice: 50000,
          unitsSold: 20,
          revenue: 400000,
        }),
      ],
    });

    assert.strictEqual(result.expectedRecovery, 10000);
    assert.strictEqual(result.unallocatedAmount, 0);
    const byId = new Map(result.allocations.map((row) => [row.productId, row]));
    assert.strictEqual(byId.get('11111111-1111-4111-8111-111111111111')?.markupPercent, 6);
    assert.strictEqual(byId.get('22222222-2222-4222-8222-222222222222')?.markupPercent, 4);
  });

  it('clips at the price ceiling and reports the remainder as unallocated', () => {
    const result = allocateCrossSubsidy({
      shippingCost: 10000,
      orderCount: 10,
      maxMarkupPercent: 100,
      donors: [
        donor({
          basePrice: 100000,
          compareAtPrice: 102000,
          unitsSold: 10,
          revenue: 1000,
        }),
      ],
    });

    assert.strictEqual(result.allocations[0].markupPercent, 2);
    assert.strictEqual(result.allocations[0].clipped, true);
    assert.strictEqual(result.expectedRecovery, 2000);
    assert.strictEqual(result.unallocatedAmount, 8000);
  });

  it('redistributes the clipped remainder to donors that still have room', () => {
    const result = allocateCrossSubsidy({
      shippingCost: 10000,
      orderCount: 10,
      maxMarkupPercent: 15,
      donors: [
        donor({
          productId: '11111111-1111-4111-8111-111111111111',
          title: 'A',
          basePrice: 100000,
          compareAtPrice: 101000,
          unitsSold: 10,
          revenue: 500,
        }),
        donor({
          productId: '22222222-2222-4222-8222-222222222222',
          title: 'B',
          basePrice: 100000,
          compareAtPrice: null,
          unitsSold: 10,
          revenue: 500,
        }),
      ],
    });

    const byId = new Map(result.allocations.map((row) => [row.productId, row]));
    assert.strictEqual(byId.get('11111111-1111-4111-8111-111111111111')?.markupPercent, 1);
    assert.strictEqual(byId.get('22222222-2222-4222-8222-222222222222')?.markupPercent, 9);
    assert.strictEqual(result.expectedRecovery, 10000);
    assert.strictEqual(result.unallocatedAmount, 0);
  });

  it('returns everything as unallocated when there is no donor', () => {
    const result = allocateCrossSubsidy({ shippingCost: 5000, donors: [] });
    assert.deepStrictEqual(result.allocations, []);
    assert.strictEqual(result.unallocatedAmount, 5000);
  });
});

describe('subsidy recommendation', () => {
  const targetId = '11111111-1111-4111-8111-111111111111';
  const otherId = '22222222-2222-4222-8222-222222222222';

  it('puts the burden on the target itself in absorb_on_target', () => {
    const recommendation = recommendSubsidyPlan({
      mode: 'absorb_on_target',
      targetProductId: targetId,
      shippingCost: 5000,
      orderCount: 10,
      donors: [donor({ productId: targetId, unitsSold: 10 })],
    });

    assert.strictEqual(recommendation.donors.length, 1);
    assert.strictEqual(recommendation.donors[0].markupPercent, 5);
    assert.strictEqual(recommendation.expectedRecovery, 5000);
    assert.strictEqual(recommendation.verdict, 'break_even');
  });

  it('excludes the free product from the cross subsidy pool', () => {
    const recommendation = recommendSubsidyPlan({
      mode: 'cross_subsidy',
      targetProductId: targetId,
      shippingCost: 3000,
      orderCount: 10,
      donors: [
        donor({ productId: targetId, unitsSold: 10 }),
        donor({ productId: otherId, basePrice: 100000, unitsSold: 10 }),
      ],
    });

    assert.strictEqual(recommendation.donors.length, 1);
    assert.strictEqual(recommendation.donors[0].productId, otherId);
    assert.strictEqual(recommendation.donors[0].markupPercent, 3);
  });

  it('applies manual markups and clips them at the ceiling', () => {
    const recommendation = recommendSubsidyPlan({
      mode: 'manual',
      shippingCost: 5000,
      orderCount: 10,
      maxMarkupPercent: 15,
      donors: [donor({ productId: otherId, basePrice: 100000, unitsSold: 10 })],
      manualMarkups: [{ productId: otherId, markupPercent: 40 }],
    });

    assert.strictEqual(recommendation.donors[0].markupPercent, 15);
    assert.strictEqual(recommendation.expectedRecovery, 15000);
    assert.strictEqual(recommendation.verdict, 'profitable');
  });

  it('explains when the target is missing instead of inventing a plan', () => {
    const recommendation = recommendSubsidyPlan({
      mode: 'absorb_on_target',
      targetProductId: targetId,
      shippingCost: 5000,
      donors: [donor({ productId: otherId })],
    });

    assert.deepStrictEqual(recommendation.donors, []);
    assert.strictEqual(recommendation.expectedRecovery, 0);
    assert.strictEqual(recommendation.verdict, 'loss');
    assert.match(recommendation.reason.toLowerCase(), /target/);
  });
});

describe('subsidy performance', () => {
  it('classifies profit, break even, and loss', () => {
    assert.strictEqual(verdictFor(1), 'profitable');
    assert.strictEqual(verdictFor(0), 'break_even');
    assert.strictEqual(verdictFor(-1), 'loss');
  });

  it('turns real ledger numbers into a verdict', () => {
    const performance = evaluateSubsidyPerformance({
      shippingAbsorbed: 10000,
      markupCollected: 8500,
      orderCount: 10,
    });

    assert.strictEqual(performance.netAmount, -1500);
    assert.strictEqual(performance.netPerOrder, -150);
    assert.strictEqual(performance.recoveryPercent, 85);
    assert.strictEqual(performance.verdict, 'loss');
  });

  it('reports zero recovery when nothing was absorbed', () => {
    const performance = evaluateSubsidyPerformance({ shippingAbsorbed: 0, markupCollected: 0 });
    assert.strictEqual(performance.recoveryPercent, 0);
    assert.strictEqual(performance.verdict, 'break_even');
  });
});

describe('subsidy markup application', () => {
  it('marks up only the listed products and records the money collected', () => {
    const result = applySubsidyMarkups(
      [
        { productId: '11111111-1111-4111-8111-111111111111', unitPrice: 33333, quantity: 2 },
        { productId: '22222222-2222-4222-8222-222222222222', unitPrice: 10000, quantity: 3 },
      ],
      [{ productId: '11111111-1111-4111-8111-111111111111', markupPercent: 15 }]
    );

    assert.strictEqual(result.lines[0].unitPrice, 38332.95);
    assert.strictEqual(result.lines[0].markupAmountPerUnit, 4999.95);
    assert.strictEqual(result.lines[1].unitPrice, 10000);
    assert.strictEqual(result.lines[1].markupPercent, 0);
    assert.strictEqual(result.markupCollected, 9999.9);
  });

  it('ignores invalid product ids and non positive percentages', () => {
    const result = applySubsidyMarkups(
      [{ productId: '11111111-1111-4111-8111-111111111111', unitPrice: 1000, quantity: 1 }],
      [
        { productId: 'not-a-uuid', markupPercent: 20 },
        { productId: '11111111-1111-4111-8111-111111111111', markupPercent: 0 },
      ]
    );
    assert.strictEqual(result.markupCollected, 0);
  });
});

describe('subsidy plan input', () => {
  const valid = {
    name: 'Gratis ongkir kaos',
    targetProductId: '11111111-1111-4111-8111-111111111111',
    mode: 'cross_subsidy',
    shippingCost: 12000,
    maxMarkupPercent: 10,
    appliedMarkups: [],
    isActive: true,
  };

  it('accepts a complete payload and rounds money', () => {
    const normalized = normalizeSubsidyPlanInput(valid);
    assert.strictEqual(normalized.mode, 'cross_subsidy');
    assert.strictEqual(normalized.shippingCost, 12000);
    assert.strictEqual(normalized.maxMarkupPercent, 10);
    assert.deepStrictEqual(SUBSIDY_MODES.includes(normalized.mode), true);
  });

  it('rejects an unknown mode', () => {
    assert.throws(
      () => normalizeSubsidyPlanInput({ ...valid, mode: 'gratis_semua' }),
      (err: any) => err instanceof SubsidyError && err.code === 'INVALID_MODE'
    );
  });

  it('rejects an empty name', () => {
    assert.throws(
      () => normalizeSubsidyPlanInput({ ...valid, name: '   ' }),
      (err: any) => err instanceof SubsidyError && err.code === 'INVALID_NAME'
    );
  });

  it('keeps the last duplicate markup and rejects an impossible percentage', () => {
    const normalized = normalizeSubsidyPlanInput({
      ...valid,
      appliedMarkups: [
        { productId: '11111111-1111-4111-8111-111111111111', markupPercent: 5 },
        { productId: '11111111-1111-4111-8111-111111111111', markupPercent: 7.5 },
      ],
    });
    assert.deepStrictEqual(normalized.appliedMarkups, [
      { productId: '11111111-1111-4111-8111-111111111111', markupPercent: 7.5 },
    ]);

    assert.throws(
      () =>
        normalizeSubsidyPlanInput({
          ...valid,
          appliedMarkups: [
            { productId: '11111111-1111-4111-8111-111111111111', markupPercent: 140 },
          ],
        }),
      (err: any) => err instanceof SubsidyError && err.code === 'INVALID_MARKUP'
    );
  });
});

describe('subsidy plan row normalization', () => {
  it('converts string decimals and drops corrupt markup rows', () => {
    const row = normalizeSubsidyPlanRow({
      id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      branchId: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
      name: 'Rencana',
      targetProductId: '11111111-1111-4111-8111-111111111111',
      targetProductTitle: 'Kaos',
      mode: 'cross_subsidy',
      shippingCost: '12000.00',
      maxMarkupPercent: '10.50',
      appliedMarkups: [
        { productId: '11111111-1111-4111-8111-111111111111', markupPercent: 5 },
        { productId: 'bad', markupPercent: 9 },
        { productId: '22222222-2222-4222-8222-222222222222', markupPercent: 260 },
      ],
      expectedRecovery: '9000.00',
      unallocatedAmount: '3000.00',
      isActive: true,
      createdAt: new Date('2026-11-20T00:00:00.000Z'),
      updatedAt: new Date('2026-11-20T00:00:00.000Z'),
    });

    assert.strictEqual(row.shippingCost, 12000);
    assert.strictEqual(row.maxMarkupPercent, 10.5);
    assert.deepStrictEqual(row.appliedMarkups, [
      { productId: '11111111-1111-4111-8111-111111111111', markupPercent: 5 },
    ]);
    assert.strictEqual(row.expectedRecovery, 9000);
    assert.strictEqual(row.unallocatedAmount, 3000);
    assert.strictEqual(row.verdict, 'loss');
    assert.strictEqual(row.targetProductTitle, 'Kaos');
  });
});

describe('subsidy permissions', () => {
  it('adds both scopes to the permission catalog', () => {
    assert.ok((ADMIN_PERMISSIONS as readonly string[]).includes('subsidy.view'));
    assert.ok((ADMIN_PERMISSIONS as readonly string[]).includes('subsidy.manage'));
  });

  it('gives a branch admin the subsidy scopes by default', () => {
    const defaults = ROLE_PERMISSION_DEFAULTS.branch_admin;
    assert.ok(defaults.includes('subsidy.view'));
    assert.ok(defaults.includes('subsidy.manage'));

    const effective = effectivePermissions('branch_admin', []);
    assert.ok(effective.includes('subsidy.view'));
    assert.ok(effective.includes('subsidy.manage'));
  });

  it('keeps the scopes revocable inside the branch_admin ceiling', () => {
    const effective = effectivePermissions('branch_admin', [
      { permission: 'subsidy.manage', effect: 'revoke' },
    ]);
    assert.ok(effective.includes('subsidy.view'));
    assert.ok(!effective.includes('subsidy.manage'));
  });
});

describe('subsidy route guards', () => {
  it('rejects an unauthenticated plan read', async () => {
    const res = await request('/api/v1/branch/subsidy/plans');
    assert.strictEqual(res.status, 401);
  });

  it('rejects a customer token on the branch plan list', async () => {
    const res = await request('/api/v1/branch/subsidy/plans', {
      headers: bearer(testTokens.customer),
    });
    assert.strictEqual(res.status, 403);
  });

  it('rejects a branch admin that targets another branch', async () => {
    const res = await request('/api/v1/branch/subsidy/plans', {
      headers: {
        ...bearer(testTokens.branchAdmin('branch-jogja')),
        'X-Branch-Id': 'branch-bandung',
      },
    });
    assert.strictEqual(res.status, 403);
    const body = (await res.json()) as any;
    assert.strictEqual(body.error.code, 'BRANCH_SCOPE_MISMATCH');
  });

  it('keeps the super admin monitoring read-only and admin only', async () => {
    const anonymous = await request('/api/v1/admin/subsidy/monitoring');
    assert.strictEqual(anonymous.status, 401);

    const customer = await request('/api/v1/admin/subsidy/monitoring', {
      headers: bearer(testTokens.customer),
    });
    assert.strictEqual(customer.status, 403);

    const branchAdmin = await request('/api/v1/admin/subsidy/monitoring', {
      headers: bearer(testTokens.branchAdmin('branch-jogja')),
    });
    assert.strictEqual(branchAdmin.status, 403);
  });

  it('has no approval endpoint for the super admin', async () => {
    const res = await request('/api/v1/admin/subsidy/monitoring', {
      method: 'POST',
      headers: bearer(testTokens.admin),
      body: JSON.stringify({ planId: 'x', approve: true }),
    });
    assert.strictEqual(res.status, 404);
  });
});

