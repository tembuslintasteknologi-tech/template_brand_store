import { describe, it } from 'node:test';
import assert from 'node:assert';
import { Hono } from 'hono';
import { csrfMiddleware, DEFAULT_CSRF_COOKIE, DEFAULT_CSRF_HEADER } from '../middleware/csrf.js';

function appWith(options: Parameters<typeof csrfMiddleware>[0] = {}) {
  const app = new Hono();
  app.use('*', csrfMiddleware(options));
  app.get('/form', (c) => c.text('form'));
  app.post('/transfer', (c) => c.text('success'));
  app.post('/webhooks/logistics', (c) => c.text('hook'));
  return app;
}

function cookieFrom(res: Response): string | null {
  const raw = res.headers.get('set-cookie');
  if (!raw) return null;
  const match = raw.match(new RegExp(`${DEFAULT_CSRF_COOKIE}=([^;]+)`));
  return match ? match[1] : null;
}

describe('csrfMiddleware', () => {
  it('issues a readable CSRF cookie on a safe request', async () => {
    const res = await appWith().request('/form');
    const token = cookieFrom(res);
    assert.ok(token && token.length === 64, 'expected a 32-byte hex token');
    assert.doesNotMatch(res.headers.get('set-cookie') ?? '', /HttpOnly/i);
  });

  it('does not rotate an existing cookie on a safe request', async () => {
    const res = await appWith().request('/form', {
      headers: { Cookie: `${DEFAULT_CSRF_COOKIE}=abc` },
    });
    assert.strictEqual(res.headers.get('set-cookie'), null);
  });

  it('allows a stateless request that never received a CSRF cookie', async () => {
    const res = await appWith().request('/transfer', { method: 'POST' });
    assert.strictEqual(res.status, 200);
  });

  it('rejects a cookie-bearing POST without the header token', async () => {
    const res = await appWith().request('/transfer', {
      method: 'POST',
      headers: { Cookie: `${DEFAULT_CSRF_COOKIE}=token-value` },
    });
    assert.strictEqual(res.status, 403);
    const body = (await res.json()) as any;
    assert.strictEqual(body.code, 'CSRF_TOKEN_MISSING');
  });

  it('rejects a cookie-bearing POST whose header does not match', async () => {
    const res = await appWith().request('/transfer', {
      method: 'POST',
      headers: { Cookie: `${DEFAULT_CSRF_COOKIE}=token-value`, [DEFAULT_CSRF_HEADER]: 'other' },
    });
    assert.strictEqual(res.status, 403);
    const body = (await res.json()) as any;
    assert.strictEqual(body.code, 'CSRF_TOKEN_MISMATCH');
  });

  it('allows a cookie-bearing POST with a matching double submit token', async () => {
    const res = await appWith().request('/transfer', {
      method: 'POST',
      headers: {
        Cookie: `${DEFAULT_CSRF_COOKIE}=token-value`,
        [DEFAULT_CSRF_HEADER]: 'token-value',
      },
    });
    assert.strictEqual(res.status, 200);
    assert.strictEqual(await res.text(), 'success');
  });

  it('skips the check for Authorization Bearer clients', async () => {
    const res = await appWith().request('/transfer', {
      method: 'POST',
      headers: {
        Cookie: `${DEFAULT_CSRF_COOKIE}=token-value`,
        Authorization: 'Bearer api-token',
      },
    });
    assert.strictEqual(res.status, 200);
  });

  it('skips the check for exempt webhook paths', async () => {
    const res = await appWith({ exemptPaths: [/^\/webhooks\//] }).request('/webhooks/logistics', {
      method: 'POST',
      headers: { Cookie: `${DEFAULT_CSRF_COOKIE}=token-value` },
    });
    assert.strictEqual(res.status, 200);
  });
});
