import { test } from 'node:test';
import assert from 'node:assert/strict';
import { commonBranches, requiredProducts } from '../src/features/checkout/branches';
import { cleanAddress, hasErrors, validateAddress, emptyAddress } from '../src/features/checkout/validation';
import type { BranchAvailabilityResult, CartLine } from '../src/types/api';

function line(overrides: Partial<CartLine>): CartLine {
  return {
    id: 'l1',
    productId: 'p1',
    variantId: null,
    quantity: 1,
    addedAt: '2026-01-01T00:00:00.000Z',
    title: 'Produk',
    slug: 'produk-a',
    variantName: null,
    unitPrice: 10000,
    lineTotal: 10000,
    ...overrides,
  };
}

function branch(
  branchId: string,
  name: string,
  available: number,
  city = 'Bandung'
): BranchAvailabilityResult['branches'][number] {
  return {
    branchId,
    code: branchId,
    name,
    city,
    available,
    stockStatus: available > 5 ? 'in_stock' : 'low_stock',
    distanceKm: null,
    ondemandAvailable: true,
    availableModes: ['ondemand'],
  };
}

function result(slug: string, branches: BranchAvailabilityResult['branches']): BranchAvailabilityResult {
  return { productId: 'p', productSlug: slug, branches, reason: null };
}

test('requiredProducts merges duplicate lines of the same product', () => {
  const products = requiredProducts([
    line({ id: 'l1', productId: 'p1', slug: 'kopi', quantity: 2 }),
    line({ id: 'l2', productId: 'p1', slug: 'kopi', quantity: 3 }),
    line({ id: 'l3', productId: 'p2', slug: 'teh', quantity: 1 }),
  ]);

  assert.deepEqual(products, [
    { productId: 'p1', slug: 'kopi', quantity: 5 },
    { productId: 'p2', slug: 'teh', quantity: 1 },
  ]);
});

test('requiredProducts skips lines without slug', () => {
  assert.deepEqual(requiredProducts([line({ slug: null })]), []);
});

test('commonBranches intersects branches that stock every product in full', () => {
  const products = [
    { productId: 'p1', slug: 'kopi', quantity: 3 },
    { productId: 'p2', slug: 'teh', quantity: 2 },
  ];
  const results = [
    result('kopi', [branch('b1', 'Cabang Bandung', 3), branch('b2', 'Cabang Jakarta', 2)]),
    result('teh', [branch('b1', 'Cabang Bandung', 2), branch('b2', 'Cabang Jakarta', 10), branch('b3', 'Cabang Solo', 5)]),
  ];

  const common = commonBranches(products, results);
  assert.deepEqual(
    common.map((item) => item.branchId),
    ['b1']
  );
});

test('commonBranches returns empty when no branch covers all products', () => {
  const products = [
    { productId: 'p1', slug: 'kopi', quantity: 3 },
    { productId: 'p2', slug: 'teh', quantity: 2 },
  ];
  const results = [
    result('kopi', [branch('b1', 'Cabang Bandung', 3)]),
    result('teh', [branch('b2', 'Cabang Jakarta', 2)]),
  ];

  assert.deepEqual(commonBranches(products, results), []);
});

test('commonBranches returns empty when a product has no availability result', () => {
  const products = [{ productId: 'p1', slug: 'kopi', quantity: 1 }];
  assert.deepEqual(commonBranches(products, []), []);
});

test('address validation flags empty required fields', () => {
  const errors = validateAddress(emptyAddress());
  assert.equal(hasErrors(errors), true);
  assert.ok(errors.recipientName);
  assert.ok(errors.phone);
  assert.ok(errors.addressLine);
  assert.ok(errors.city);
  assert.ok(errors.province);
  assert.ok(errors.postalCode);
});

test('address validation checks postal code format and phone length', () => {
  const errors = validateAddress({
    recipientName: 'Siti',
    phone: '0812',
    addressLine: 'Jl Melati 1',
    city: 'Bandung',
    province: 'Jawa Barat',
    postalCode: '4012',
  });

  assert.equal(errors.recipientName, undefined);
  assert.ok(errors.phone);
  assert.ok(errors.postalCode);
});

test('a complete address passes and cleanAddress trims whitespace', () => {
  const address = {
    recipientName: ' Siti ',
    phone: ' 08123456789 ',
    addressLine: ' Jl Melati 1 ',
    city: ' Bandung ',
    province: ' Jawa Barat ',
    postalCode: ' 40115 ',
  };
  assert.equal(hasErrors(validateAddress(address)), false);
  assert.deepEqual(cleanAddress(address), {
    recipientName: 'Siti',
    phone: '08123456789',
    addressLine: 'Jl Melati 1',
    city: 'Bandung',
    province: 'Jawa Barat',
    postalCode: '40115',
  });
});
