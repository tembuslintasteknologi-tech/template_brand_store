import test from 'node:test';
import assert from 'node:assert/strict';
import { Hono } from 'hono';
import { authMiddleware, requireRole } from '../middleware/auth.js';
import { SUPER_ADMIN_ROLE } from '../services/branch/branchScope.js';
import { openSecret } from '../services/auth/secretBox.js';
import {
  defaultStoredGatewayConfig,
  gatewayConfigUpdateSchema,
  mergeGatewayConfig,
  parseStoredGatewayConfig,
  redactGatewayConfig,
  resolveRuntimeGatewayConfig,
} from '../services/payment/gatewayConfig.js';
import {
  ConfigError,
  isProtectedSettingKey,
  validateSetting,
} from '../services/config/settings.js';
import { AdminUserError } from '../services/admin/users.js';
import { createBranchAccount, createBranchAccountSchema } from '../services/admin/branchAccounts.js';
import { testTokens } from './helpers/authTokens.js';

const TEST_KEY = 'a'.repeat(64);
const ORIGINAL_KEY = process.env.TOTP_ENCRYPTION_KEY;

function withTestKey<T>(fn: () => T): T {
  process.env.TOTP_ENCRYPTION_KEY = TEST_KEY;
  try {
    return fn();
  } finally {
    if (ORIGINAL_KEY === undefined) delete process.env.TOTP_ENCRYPTION_KEY;
    else process.env.TOTP_ENCRYPTION_KEY = ORIGINAL_KEY;
  }
}

test('super_admin role guard accepts only the owner role', async () => {
  const probe = new Hono();
  probe.use('*', authMiddleware, requireRole(SUPER_ADMIN_ROLE));
  probe.get('/', (c) => c.json({ ok: true }));

  const call = (token: string) =>
    probe.request('/', { headers: { Authorization: `Bearer ${token}` } });

  assert.equal((await call(testTokens.superAdmin)).status, 200);
  assert.equal((await call(testTokens.admin)).status, 403);
  assert.equal((await call(testTokens.branchAdmin('branch-1'))).status, 403);
  assert.equal((await call(testTokens.customer)).status, 403);
});

test('gateway config rejects unknown gateway and short keys', () => {
  assert.equal(gatewayConfigUpdateSchema.safeParse({ activeGateway: 'paypal' }).success, false);
  assert.equal(gatewayConfigUpdateSchema.safeParse({ midtrans: { serverKey: 'short' } }).success, false);
  assert.equal(gatewayConfigUpdateSchema.safeParse({ xendit: { apiKey: 'short' } }).success, false);
  assert.equal(gatewayConfigUpdateSchema.safeParse({ activeGateway: 'manual_bank' }).success, true);
});

test('gateway config encrypts secrets, redacts them, and clears with null', () => {
  withTestKey(() => {
    const base = defaultStoredGatewayConfig();
    const now = new Date('2026-12-30T00:00:00.000Z');
    const next = mergeGatewayConfig(
      base,
      {
        activeGateway: 'midtrans',
        midtrans: { serverKey: 'SB-Mid-server-secret-value', isProduction: true },
        xendit: { apiKey: 'xnd_production_secret_value' },
      },
      'owner-1',
      now
    );

    const encrypted = next.midtrans.serverKeyEncrypted ?? '';
    assert.ok(encrypted.startsWith('v1:'));
    assert.equal(encrypted.includes('SB-Mid-server-secret-value'), false);
    assert.equal(next.midtrans.serverKeyHint, '****alue');
    assert.equal(next.xendit.apiKeyHint, '****alue');
    assert.equal(next.updatedBy, 'owner-1');
    assert.equal(next.updatedAt, now.toISOString());

    const runtime = resolveRuntimeGatewayConfig(next);
    assert.equal(runtime.midtrans?.serverKey, 'SB-Mid-server-secret-value');
    assert.equal(runtime.midtrans?.isProduction, true);
    assert.equal(runtime.xendit?.apiKey, 'xnd_production_secret_value');

    const redacted = redactGatewayConfig(next);
    assert.equal(redacted.midtrans.serverKeyConfigured, true);
    assert.equal(redacted.xendit.apiKeyConfigured, true);
    assert.equal(JSON.stringify(redacted).includes('secret_value'), false);
    assert.equal(JSON.stringify(redacted).includes('v1:'), false);

    const cleared = mergeGatewayConfig(
      next,
      { midtrans: { serverKey: null }, xendit: { apiKey: null } },
      'owner-1',
      now
    );
    assert.equal(cleared.midtrans.serverKeyEncrypted, undefined);
    assert.equal(cleared.xendit.apiKeyEncrypted, undefined);
  });
});

test('stored gateway config tolerates legacy or corrupt payloads', () => {
  const parsed = parseStoredGatewayConfig({ activeGateway: 'unknown', midtrans: 'broken' });
  assert.equal(parsed.activeGateway, 'midtrans');
  assert.equal(parsed.midtrans.isProduction, defaultStoredGatewayConfig().midtrans.isProduction);
  assert.equal(parsed.xendit.apiKeyEncrypted, undefined);
  assert.throws(() => openSecret('not-a-sealed-secret'));
});

test('generic settings cannot read or write the payment gateway key', () => {
  assert.equal(isProtectedSettingKey('payment.gateways'), true);
  assert.throws(
    () => validateSetting('payment.gateways', { activeGateway: 'manual_bank' }),
    (err: unknown) => err instanceof ConfigError && err.status === 403
  );
});

test('branch admin account creation validates shape before touching the database', async () => {
  assert.equal(
    createBranchAccountSchema.safeParse({
      email: 'branch@example.com',
      fullName: 'Admin Cabang',
      password: 'password-panjang-sekali',
      branchId: 'not-a-uuid',
    }).success,
    false
  );

  await assert.rejects(
    () =>
      createBranchAccount('admin-1', {
        email: 'branch@example.com',
        fullName: 'Admin Cabang',
        password: '123',
        branchId: '11111111-1111-4111-8111-111111111111',
      }),
    (err: unknown) => err instanceof AdminUserError && err.status === 400
  );
});

