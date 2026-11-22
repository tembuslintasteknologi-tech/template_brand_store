import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  emptyPlanForm,
  formFromPlan,
  parseAmountInput,
  recommendationRequest,
  validatePlanForm,
} from '../src/lib/subsidy';
import type { SubsidyPlan } from '../src/types/subsidy';

const PRODUCT = '3f0c1a2b-4d5e-4f60-8a9b-0c1d2e3f4a5b';
const DONOR = '7a1b2c3d-4e5f-4a6b-9c8d-1e2f3a4b5c6d';

test('parseAmountInput reads Indonesian formatting the way an operator types it', () => {
  assert.equal(parseAmountInput('1.500.000'), 1_500_000);
  assert.equal(parseAmountInput('12,5'), 12.5);
  assert.equal(parseAmountInput('Rp 18.000'), 18_000);
  assert.equal(parseAmountInput('  2500  '), 2500);
  assert.equal(parseAmountInput('-4.000'), -4000);
});

test('parseAmountInput refuses what it cannot read instead of guessing zero', () => {
  assert.equal(parseAmountInput(''), null);
  assert.equal(parseAmountInput('   '), null);
  assert.equal(parseAmountInput('dua ribu'), null);
  assert.equal(parseAmountInput('12a'), null);
  assert.equal(parseAmountInput('.'), null);
});

test('a filled form turns into the payload the backend expects', () => {
  const form = {
    ...emptyPlanForm(),
    name: 'Gratis ongkir kopi',
    targetProductId: PRODUCT,
    shippingCost: '18.000',
    maxMarkupPercent: '15',
  };

  const { errors, payload } = validatePlanForm(form);

  assert.deepEqual(errors, {});
  assert.ok(payload);
  assert.equal(payload.shippingCost, 18_000);
  assert.equal(payload.maxMarkupPercent, 15);
  assert.equal(payload.mode, 'cross_subsidy');
  assert.deepEqual(payload.appliedMarkups, []);
  assert.equal(payload.isActive, true);
});

test('validation names every field that is missing or out of range', () => {
  const { errors, payload } = validatePlanForm({
    ...emptyPlanForm(),
    name: 'ab',
    shippingCost: '-1',
    maxMarkupPercent: '150',
  });

  assert.equal(payload, null);
  assert.ok(errors.name);
  assert.ok(errors.targetProductId);
  assert.ok(errors.shippingCost);
  assert.ok(errors.maxMarkupPercent);
});

test('manual mode demands at least one donor and rejects a broken row', () => {
  const base = {
    ...emptyPlanForm(),
    name: 'Markup manual',
    targetProductId: PRODUCT,
    shippingCost: '10000',
    mode: 'manual' as const,
  };

  const missing = validatePlanForm(base);
  assert.ok(missing.errors.manualMarkups);

  const broken = validatePlanForm({
    ...base,
    manualMarkups: [{ productId: 'bukan-uuid', productLabel: 'x', markupPercent: '200' }],
  });
  // Row errors are keyed per row, so the editor can point at the exact field that is wrong.
  assert.ok(broken.errors['manualMarkups.0.productId']);
  assert.ok(broken.errors['manualMarkups.0.markupPercent']);
  assert.equal(broken.payload, null);
});

test('a manual donor row is rounded to two decimals before it is sent', () => {
  const result = validatePlanForm({
    ...emptyPlanForm(),
    name: 'Markup manual',
    targetProductId: PRODUCT,
    shippingCost: '10000',
    mode: 'manual',
    manualMarkups: [{ productId: DONOR, productLabel: 'Donor', markupPercent: '7,126' }],
  });

  assert.deepEqual(result.errors, {});
  assert.deepEqual(result.payload?.appliedMarkups, [{ productId: DONOR, markupPercent: 7.13 }]);
});

test('the recommendation request only carries manual rows in manual mode', () => {
  const form = {
    ...emptyPlanForm(),
    targetProductId: PRODUCT,
    shippingCost: '18000',
    maxMarkupPercent: '20',
    manualMarkups: [{ productId: DONOR, productLabel: 'Donor', markupPercent: '5' }],
  };

  const cross = recommendationRequest(form);
  assert.ok(cross);
  assert.deepEqual(cross.manualMarkups, []);
  assert.equal(cross.shippingCost, 18_000);
  assert.equal(cross.days, 30);

  const manual = recommendationRequest({ ...form, mode: 'manual' });
  assert.ok(manual);
  assert.deepEqual(manual.manualMarkups, [{ productId: DONOR, markupPercent: 5 }]);
});

test('the recommendation request refuses an incomplete form', () => {
  assert.equal(recommendationRequest(emptyPlanForm()), null);
  assert.equal(
    recommendationRequest({ ...emptyPlanForm(), targetProductId: PRODUCT, shippingCost: '-5' }),
    null
  );
});

test('editing a plan hydrates the form without losing its snapshotted markups', () => {
  const plan: SubsidyPlan = {
    id: 'plan-1',
    branchId: 'branch-1',
    name: 'Gratis ongkir teh',
    targetProductId: PRODUCT,
    targetProductTitle: 'Teh Melati',
    mode: 'manual',
    shippingCost: 18_000,
    maxMarkupPercent: 15,
    appliedMarkups: [{ productId: DONOR, markupPercent: 6.5 }],
    expectedRecovery: 18_000,
    unallocatedAmount: 0,
    verdict: 'break_even',
    isActive: true,
    createdBy: null,
    createdAt: '2026-03-01T00:00:00.000Z',
    updatedAt: '2026-03-01T00:00:00.000Z',
  };

  const form = formFromPlan(plan);

  assert.equal(form.name, plan.name);
  assert.equal(form.shippingCost, '18000');
  assert.equal(form.maxMarkupPercent, '15');
  assert.equal(form.targetProductLabel, 'Teh Melati');
  assert.deepEqual(form.manualMarkups, [
    { productId: DONOR, productLabel: DONOR, markupPercent: '6.5' },
  ]);
});
