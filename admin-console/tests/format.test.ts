import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  formatCurrency,
  formatInteger,
  formatPercent,
  rangeForDays,
  toNumber,
  truncateMiddle,
} from '../src/lib/format';

test('formatCurrency keeps whole rupiah short and adds cents only when needed', () => {
  assert.match(formatCurrency(18000), /18\.000/);
  assert.match(formatCurrency(1500.5), /1\.500,5/);
  assert.match(formatCurrency('2500000'), /2\.500\.000/);
  assert.match(formatCurrency(0), /Rp/);
});

test('formatCurrency reads a nullish value as zero instead of NaN', () => {
  assert.doesNotMatch(formatCurrency(null), /NaN/);
  assert.doesNotMatch(formatCurrency(undefined), /NaN/);
});

test('formatInteger groups thousands and drops decimals', () => {
  assert.equal(formatInteger(1234567), '1.234.567');
  assert.equal(formatInteger(12.9), '13');
});

test('formatPercent trims trailing zeros but keeps the asked digits', () => {
  assert.equal(formatPercent(93.456), '93,5%');
  assert.equal(formatPercent(100), '100%');
});

test('toNumber falls back for empty and broken input', () => {
  assert.equal(toNumber('', 7), 7);
  assert.equal(toNumber('abc', 3), 3);
  assert.equal(toNumber('12.5'), 12.5);
});

test('rangeForDays ends today and covers the requested number of days', () => {
  const now = new Date('2026-03-15T10:30:00.000Z');
  const range = rangeForDays(7, now);

  assert.equal(range.to, now.toISOString());
  const from = new Date(range.from);
  assert.equal(from.getHours(), 0);
  assert.equal(from.getMinutes(), 0);
  const spanDays = Math.round((now.getTime() - from.getTime()) / 86_400_000);
  assert.ok(spanDays >= 5 && spanDays <= 7, `unexpected span ${spanDays}`);
});

test('truncateMiddle keeps both ends of a long id', () => {
  assert.equal(truncateMiddle('abcdefghijklmnopqrstuvwxyz', 4), 'abcd…wxyz');
  assert.equal(truncateMiddle('short', 4), 'short');
});
