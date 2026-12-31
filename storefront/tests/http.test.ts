import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ApiError, createApiClient } from '../src/lib/http';
import { safeNextPath } from '../src/lib/session';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

test('success envelope is unwrapped and page meta is kept', async () => {
  const client = createApiClient({
    baseUrl: 'https://example.test/api/v1',
    fetchImpl: async () =>
      jsonResponse({
        success: true,
        data: [{ id: 'p1' }],
        page: { nextCursor: 'c2', hasMore: true, limit: 12 },
      }),
  });

  const result = await client.get<Array<{ id: string }>>('/products?limit=12');

  assert.deepEqual(result.data, [{ id: 'p1' }]);
  assert.deepEqual(result.page, { nextCursor: 'c2', hasMore: true, limit: 12 });
});

test('bearer token is sent only when present', async () => {
  const captured: Array<Headers | null> = [];

  const signedIn = createApiClient({
    baseUrl: 'https://example.test/api/v1',
    getToken: () => 'tok-1',
    fetchImpl: async (_url, init) => {
      captured.push(new Headers(init?.headers));
      return jsonResponse({ success: true, data: {} });
    },
  });
  await signedIn.get('/cart');

  const guest = createApiClient({
    baseUrl: 'https://example.test/api/v1',
    fetchImpl: async (_url, init) => {
      captured.push(new Headers(init?.headers));
      return jsonResponse({ success: true, data: {} });
    },
  });
  await guest.get('/products');

  assert.equal(captured[0]?.get('Authorization'), 'Bearer tok-1');
  assert.equal(captured[1]?.get('Authorization'), null);
});

test('mutations carry X-CSRF-Token, GET requests do not', async () => {
  const captured: Array<{ method: string; headers: Headers }> = [];
  const client = createApiClient({
    baseUrl: 'https://example.test/api/v1',
    getCsrfToken: () => 'csrf-abc',
    fetchImpl: async (_url, init) => {
      captured.push({ method: init?.method ?? 'GET', headers: new Headers(init?.headers) });
      return jsonResponse({ success: true, data: {} });
    },
  });

  await client.get('/cart');
  await client.post('/cart/items', { productId: 'p1', quantity: 1 });
  await client.patch('/cart/items/l1', { quantity: 2 });
  await client.delete('/cart/items/l1');

  assert.equal(captured[0]?.headers.get('X-CSRF-Token'), null);
  for (const entry of captured.slice(1)) {
    assert.equal(entry.headers.get('X-CSRF-Token'), 'csrf-abc');
  }
});

test('mutation without a cached CSRF cookie bootstraps through a safe GET first', async () => {
  const calls: string[] = [];
  let cookie: string | null = null;
  const client = createApiClient({
    baseUrl: 'https://example.test/api/v1',
    getCsrfToken: () => cookie,
    fetchImpl: async (url, init) => {
      calls.push(`${init?.method ?? 'GET'} ${url}`);
      if ((init?.method ?? 'GET') === 'GET') {
        cookie = 'csrf-fresh';
      }
      return jsonResponse({ success: true, data: {} });
    },
  });

  // Simulate a browser by defining document so the bootstrap branch can run.
  const previousDocument = (globalThis as { document?: unknown }).document;
  (globalThis as { document?: unknown }).document = { cookie: '' };
  try {
    await client.post('/auth/login', { email: 'a@b.c', password: 'x' });
  } finally {
    (globalThis as { document?: unknown }).document = previousDocument;
  }

  assert.equal(calls[0], 'GET https://example.test/api/v1/products?limit=1');
  assert.equal(calls[1], 'POST https://example.test/api/v1/auth/login');
});

test('server error envelope becomes an ApiError with its code', async () => {
  const client = createApiClient({
    baseUrl: 'https://example.test/api/v1',
    fetchImpl: async () => jsonResponse({ success: false, error: 'Email already registered' }, 400),
  });

  await assert.rejects(
    () => client.post('/auth/register', {}),
    (error: unknown) => {
      assert.ok(error instanceof ApiError);
      assert.equal(error.status, 400);
      assert.equal(error.code, 'REQUEST_FAILED');
      assert.equal(error.message, 'Email already registered');
      return true;
    }
  );
});

test('401 with a token refreshes once and retries; failure fires onUnauthorized', async () => {
  let refreshed = 0;
  let expired = 0;
  let token = 'expired-token';
  const client = createApiClient({
    baseUrl: 'https://example.test/api/v1',
    getToken: () => token,
    refreshSession: async () => {
      refreshed += 1;
      token = 'fresh-token';
      return token;
    },
    onUnauthorized: () => {
      expired += 1;
    },
    fetchImpl: async (_url, init) => {
      const auth = new Headers(init?.headers).get('Authorization');
      if (auth === 'Bearer fresh-token') return jsonResponse({ success: true, data: { ok: true } });
      return jsonResponse({ success: false, error: 'Unauthorized' }, 401);
    },
  });

  const result = await client.get<{ ok: boolean }>('/cart');
  assert.deepEqual(result.data, { ok: true });
  assert.equal(refreshed, 1);
  assert.equal(expired, 0);

  const broken = createApiClient({
    baseUrl: 'https://example.test/api/v1',
    getToken: () => 'expired-token',
    refreshSession: async () => null,
    onUnauthorized: () => {
      expired += 1;
    },
    fetchImpl: async () => jsonResponse({ success: false, error: 'Unauthorized' }, 401),
  });

  await assert.rejects(() => broken.get('/cart'));
  assert.equal(expired, 1);
});

test('network failure is reported as status 0, not a crash', async () => {
  const client = createApiClient({
    baseUrl: 'https://example.test/api/v1',
    fetchImpl: async () => {
      throw new TypeError('fetch failed');
    },
  });

  await assert.rejects(
    () => client.get('/products'),
    (error: unknown) => {
      assert.ok(error instanceof ApiError);
      assert.equal(error.status, 0);
      assert.equal(error.code, 'NETWORK_ERROR');
      return true;
    }
  );
});

test('safeNextPath only allows internal paths', () => {
  assert.equal(safeNextPath('/keranjang'), '/keranjang');
  assert.equal(safeNextPath('/checkout?x=1'), '/checkout?x=1');
  assert.equal(safeNextPath('https://jahat.test'), '/');
  assert.equal(safeNextPath('//jahat.test'), '/');
  assert.equal(safeNextPath('/\\jahat.test'), '/');
  assert.equal(safeNextPath(null), '/');
});
