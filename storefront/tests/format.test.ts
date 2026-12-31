import { test } from 'node:test';
import assert from 'node:assert/strict';
import { discountPercent, formatCurrency, formatInteger, toNumber } from '../src/lib/format';

test('formatCurrency renders rupiah without decimals for whole amounts', () => {
  const formatted = formatCurrency('15000');
  assert.match(formatted, /15\.000/);
  assert.doesNotMatch(formatted, /,00/);
});

test('formatCurrency keeps decimals for fractional amounts', () => {
  const formatted = formatCurrency(15000.5);
  assert.match(formatted, /15\.000,5/);
});

test('toNumber handles invalid values with a fallback', () => {
  assert.equal(toNumber('abc', 7), 7);
  assert.equal(toNumber(null, 3), 3);
  assert.equal(toNumber('2500'), 2500);
  assert.equal(toNumber(0), 0);
});

test('discountPercent only reports a discount when compareAt is higher', () => {
  assert.equal(discountPercent('80000', '100000'), 20);
  assert.equal(discountPercent('100000', '100000'), null);
  assert.equal(discountPercent('120000', '100000'), null);
  assert.equal(discountPercent('0', '100000'), null);
});

test('formatInteger separates thousands', () => {
  assert.match(formatInteger(1200), /1\.200/);
});
