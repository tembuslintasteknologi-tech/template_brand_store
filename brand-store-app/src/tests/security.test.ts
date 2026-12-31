import { describe, it, after } from 'node:test';
import assert from 'node:assert';
import { Hono } from 'hono';
import {
  correlationIdMiddleware,
  securityHeadersMiddleware,
  rateLimiter,
  consumeRateLimit,
  RATE_LIMITS,
  clientIp,
  resolveClientIp,
} from '../middleware/security.js';
import { closeRedis } from '../config/redis.js';

after(async () => {
  await closeRedis();
});

describe('correlationIdMiddleware', () => {
  it('generates a correlation id and mirrors it into response headers', async () => {
    const app = new Hono();
    app.use('*', correlationIdMiddleware());
    app.get('/test', (c) => c.json({ requestId: c.get('requestId') }));

    const res = await app.request('/test');
    const body = (await res.json()) as any;

    assert.strictEqual(res.status, 200);
    assert.ok(res.headers.get('x-correlation-id'));
    assert.strictEqual(res.headers.get('x-correlation-id'), body.requestId);
    assert.strictEqual(res.headers.get('x-request-id'), body.requestId);
  });

  it('reuses an inbound correlation id', async () => {
    const app = new Hono();
    app.use('*', correlationIdMiddleware());
    app.get('/test', (c) => c.json({ requestId: c.get('requestId') }));

    const res = await app.request('/test', { headers: { 'x-correlation-id': 'abc-123' } });
    const body = (await res.json()) as any;

    assert.strictEqual(res.headers.get('x-correlation-id'), 'abc-123');
    assert.strictEqual(body.requestId, 'abc-123');
  });

  it('ignores an oversized inbound correlation id', async () => {
    const app = new Hono();
    app.use('*', correlationIdMiddleware());
    app.get('/test', (c) => c.json({ requestId: c.get('requestId') }));

    const huge = 'x'.repeat(500);
    const res = await app.request('/test', { headers: { 'x-correlation-id': huge } });
    const body = (await res.json()) as any;

    assert.notStrictEqual(body.requestId, huge);
  });
});

describe('securityHeadersMiddleware', () => {
  it('sets hardening headers', async () => {
    const app = new Hono();
    app.use('*', securityHeadersMiddleware());
    app.get('/test', (c) => c.text('ok'));

    const res = await app.request('/test');
    assert.strictEqual(res.headers.get('x-content-type-options'), 'nosniff');
    assert.strictEqual(res.headers.get('x-frame-options'), 'DENY');
    assert.strictEqual(res.headers.get('referrer-policy'), 'no-referrer');
    assert.match(res.headers.get('content-security-policy') || '', /frame-ancestors 'none'/);
  });
});

describe('rate limit rules', () => {
  it('matches the documented per-scope limits', () => {
    assert.strictEqual(RATE_LIMITS.auth.limit, 5);
    assert.strictEqual(RATE_LIMITS.api.limit, 100);
    assert.strictEqual(RATE_LIMITS.search.limit, 30);
    assert.strictEqual(RATE_LIMITS.webhook.limit, 1000);
  });

  it('derives the client ip from forwarding headers', async () => {
    const app = new Hono();
    app.get('/ip', (c) => c.json({ ip: clientIp(c) }));

    const res = await app.request('/ip', {
      headers: { 'x-forwarded-for': '203.0.113.9, 10.0.0.1' },
    });
    const body = (await res.json()) as any;
    assert.strictEqual(body.ip, '203.0.113.9');
  });

  it('ignores spoofed forwarding headers from an untrusted remote', () => {
    assert.strictEqual(
      resolveClientIp({
        remoteAddress: '198.51.100.5',
        forwardedFor: '1.2.3.4',
        cfConnectingIp: '5.6.7.8',
        xRealIp: '9.9.9.9',
        trustProxy: '',
      }),
      '198.51.100.5'
    );
    assert.strictEqual(
      resolveClientIp({
        remoteAddress: '198.51.100.5',
        forwardedFor: '1.2.3.4',
        trustProxy: '10.0.0.0/8',
      }),
      '198.51.100.5'
    );
  });

  it('uses the rightmost untrusted address from a trusted proxy chain', () => {
    assert.strictEqual(
      resolveClientIp({
        remoteAddress: '10.0.0.2',
        forwardedFor: '1.2.3.4, 203.0.113.9, 10.0.0.1',
        trustProxy: '10.0.0.0/8',
      }),
      '203.0.113.9'
    );
    assert.strictEqual(
      resolveClientIp({
        remoteAddress: '::ffff:10.0.0.2',
        forwardedFor: '203.0.113.9',
        trustProxy: '10.0.0.2',
      }),
      '203.0.113.9'
    );
    assert.strictEqual(
      resolveClientIp({
        remoteAddress: '10.0.0.2',
        forwardedFor: 'not-an-ip, 203.0.113.9',
        trustProxy: '10.0.0.0/8',
      }),
      '203.0.113.9'
    );
  });

  it('supports wildcard trust only when explicitly configured', () => {
    assert.strictEqual(
      resolveClientIp({
        remoteAddress: '198.51.100.5',
        forwardedFor: '203.0.113.9, 10.0.0.1',
        trustProxy: '*',
      }),
      '203.0.113.9'
    );
  });

  it('clientIp reads the Bun connection address and rejects spoofing', async () => {
    const app = new Hono();
    app.get('/ip', (c) => c.json({ ip: clientIp(c) }));
    const previous = process.env.TRUST_PROXY;
    try {
      process.env.TRUST_PROXY = '';
      const untrusted = await app.request(
        '/ip',
        { headers: { 'x-forwarded-for': '203.0.113.9' } },
        { requestIP: () => ({ address: '198.51.100.5' }) }
      );
      assert.strictEqual(((await untrusted.json()) as any).ip, '198.51.100.5');

      process.env.TRUST_PROXY = '10.0.0.0/8';
      const trusted = await app.request(
        '/ip',
        { headers: { 'x-forwarded-for': '1.2.3.4, 203.0.113.9' } },
        { requestIP: () => ({ address: '10.0.0.2' }) }
      );
      assert.strictEqual(((await trusted.json()) as any).ip, '203.0.113.9');
    } finally {
      if (previous === undefined) delete process.env.TRUST_PROXY;
      else process.env.TRUST_PROXY = previous;
    }
  });

  it('429s once the window limit is exhausted', async () => {
    const app = new Hono();
    app.use('/limited/*', rateLimiter('auth', { limit: 2, windowSeconds: 30 }));
    app.get('/limited/ping', (c) => c.json({ success: true }));

    const headers = { 'x-forwarded-for': `198.51.100.${Math.floor(Math.random() * 200) + 1}` };

    const first = await app.request('/limited/ping', { headers });
    const second = await app.request('/limited/ping', { headers });
    const third = await app.request('/limited/ping', { headers });

    assert.strictEqual(first.status, 200);
    assert.strictEqual(second.status, 200);
    assert.strictEqual(third.status, 429);

    const body = (await third.json()) as any;
    assert.strictEqual(body.error.code, 'RATE_LIMITED');
    assert.ok(third.headers.get('retry-after'));
  });

  it('counts requests through the shared Redis store', async () => {
    const identifier = `unit-test-${Date.now()}-${Math.random()}`;
    const first = await consumeRateLimit('search', identifier, { limit: 2, windowSeconds: 30 });
    const second = await consumeRateLimit('search', identifier, { limit: 2, windowSeconds: 30 });
    const third = await consumeRateLimit('search', identifier, { limit: 2, windowSeconds: 30 });

    assert.ok(first && second && third, 'Redis must be reachable for this assertion');
    assert.strictEqual(first.allowed, true);
    assert.strictEqual(second.allowed, true);
    assert.strictEqual(third.allowed, false);
    assert.strictEqual(third.remaining, 0);
  });
});
