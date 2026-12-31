import { describe, it, after } from 'node:test';
import assert from 'node:assert';
import { Hono } from 'hono';
import {
  authMiddleware,
  signAccessToken,
  signJwt,
  signRefreshToken,
  verifyAccessToken,
} from '../middleware/auth.js';
import { issueTokenPair, rotateTokenPair, revokeSession } from '../services/tokenService.js';
import { productionConfigIssues } from '../config/productionGuard.js';
import { closeRedis } from '../config/redis.js';

after(async () => {
  await closeRedis();
});

function probeApp() {
  const app = new Hono();
  app.use('/protected/*', authMiddleware);
  app.get('/protected/me', (c) => c.json({ success: true, user: c.get('user') }));
  return app;
}

async function call(token: string) {
  return probeApp().request('/protected/me', {
    headers: { Authorization: `Bearer ${token}` },
  });
}

describe('token login tidak bisa dipalsukan', () => {
  it('menolak token mock lama tanpa tanda tangan', async () => {
    for (const forged of [
      'mock-super-admin-token',
      'mock-admin-token',
      'mock-branch-admin-token-branch-1',
      'mock-customer-token-1',
    ]) {
      const res = await call(forged);
      assert.strictEqual(res.status, 401, forged);
    }
  });

  it('menolak JWT tanpa typ access', async () => {
    const token = signJwt({ id: 'user-1', role: 'admin' });
    const res = await call(token);
    assert.strictEqual(res.status, 401);
  });

  it('menolak refresh token sebagai bearer access', async () => {
    const res = await call(signRefreshToken({ id: 'user-1', role: 'admin' }));
    assert.strictEqual(res.status, 401);
  });

  it('signAccessToken tetap menghasilkan token dengan typ access', () => {
    const token = signAccessToken({ id: 'user-1', role: 'admin' });
    assert.strictEqual(verifyAccessToken(token).typ, 'access');
  });

  it('menerima token dari issueTokenPair dan membawa identitas lengkap', async () => {
    const pair = issueTokenPair({
      id: 'user-9',
      email: 'owner@tembus.id',
      role: 'super_admin',
      branchId: null,
    });
    const res = await call(pair.token);
    assert.strictEqual(res.status, 200);
    const body = (await res.json()) as any;
    assert.strictEqual(body.user.id, 'user-9');
    assert.strictEqual(body.user.role, 'super_admin');

    const claims = verifyAccessToken(pair.token);
    assert.strictEqual(claims.exp - claims.iat, 900);
    assert.strictEqual(pair.expiresIn, 900);
    assert.strictEqual(pair.refreshExpiresIn, 604800);
  });

  it('rotasi refresh token sekali pakai dan menolak replay', async () => {
    const pair = issueTokenPair({ id: 'user-9', email: 'owner@tembus.id', role: 'admin' });
    const rotated = await rotateTokenPair(pair.refreshToken);
    assert.notStrictEqual(rotated.pair.refreshToken, pair.refreshToken);
    assert.strictEqual(rotated.pair.tokenType, 'Bearer');
    assert.strictEqual((await call(rotated.pair.token)).status, 200);

    await assert.rejects(() => rotateTokenPair(pair.refreshToken), /reuse detected/i);
    const replay = await rotateTokenPair(rotated.pair.refreshToken);
    assert.ok(replay.pair.token);
  });

  it('logout mencabut access token', async () => {
    const pair = issueTokenPair({ id: 'user-9', email: 'owner@tembus.id', role: 'admin' });
    await revokeSession(pair.token, pair.refreshToken);
    assert.strictEqual((await call(pair.token)).status, 401);
    await assert.rejects(() => rotateTokenPair(pair.refreshToken), /reuse detected/i);
  });

  it('menolak token yang ditandatangani secret lain', async () => {
    const foreign = signJwt(
      { id: 'user-1', role: 'super_admin', typ: 'access' },
      '900s',
      'secret-palsu'
    );
    const res = await call(foreign);
    assert.strictEqual(res.status, 401);
  });

  it('token kedaluwarsa ditolak', async () => {
    const expired = signJwt({ id: 'user-1', role: 'admin', typ: 'access' }, -30);
    const res = await call(expired);
    assert.strictEqual(res.status, 401);
  });
});

describe('production config guard', () => {
  it('tidak membatasi development', () => {
    assert.deepStrictEqual(productionConfigIssues({ NODE_ENV: 'development' }), []);
  });

  it('menolak secret default dan CORS wildcard di production', () => {
    const issues = productionConfigIssues({
      NODE_ENV: 'production',
      JWT_SECRET: 'super-secret-brand-store-key-change-in-production',
      JWT_REFRESH_SECRET: 'super-secret-refresh-key',
      CORS_ORIGIN: '*',
    });
    assert.ok(issues.some((issue) => issue.includes('JWT_SECRET')));
    assert.ok(issues.some((issue) => issue.includes('JWT_REFRESH_SECRET')));
    assert.ok(issues.some((issue) => issue.includes('TOTP_ENCRYPTION_KEY')));
    assert.ok(issues.some((issue) => issue.includes('CORS_ORIGIN')));
    assert.ok(issues.some((issue) => issue.includes('REDIS_URL')));
  });

  it('menolak placeholder .env.example di production', () => {
    const issues = productionConfigIssues({
      NODE_ENV: 'production',
      JWT_SECRET: 'super_secret_jwt_key_change_in_production',
      JWT_REFRESH_SECRET: 'super_secret_refresh_key_change_in_production',
      TOTP_ENCRYPTION_KEY: 'c'.repeat(64),
      CORS_ORIGIN: 'https://console.tembus.id',
      REDIS_URL: 'redis://redis:6379',
    });
    assert.ok(issues.some((issue) => issue.includes('JWT_SECRET')));
    assert.ok(issues.some((issue) => issue.includes('JWT_REFRESH_SECRET')));
  });

  it('menerima konfigurasi production yang lengkap dan berbeda', () => {
    assert.deepStrictEqual(
      productionConfigIssues({
        NODE_ENV: 'production',
        JWT_SECRET: 'a'.repeat(40),
        JWT_REFRESH_SECRET: 'b'.repeat(40),
        TOTP_ENCRYPTION_KEY: 'c'.repeat(64),
        CORS_ORIGIN: 'https://console.tembus.id',
        REDIS_URL: 'redis://redis:6379',
      }),
      []
    );
  });
});
