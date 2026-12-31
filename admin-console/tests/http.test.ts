import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ApiError, createApiClient, defaultBaseUrl } from '../src/lib/http';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

test('a success envelope is unwrapped and the page meta is kept', async () => {
  const client = createApiClient({
    baseUrl: 'https://example.test/api/v1',
    fetchImpl: async () =>
      jsonResponse({
        success: true,
        data: [{ id: 'a' }],
        page: { nextCursor: 'c2', hasMore: true, limit: 20 },
      }),
  });

  const result = await client.get<Array<{ id: string }>>('/items');

  assert.deepEqual(result.data, [{ id: 'a' }]);
  assert.deepEqual(result.page, { nextCursor: 'c2', hasMore: true, limit: 20 });
});

test('the bearer token and branch header ride along only when present', async () => {
  const captured: { headers: Headers | null } = { headers: null };
  const client = createApiClient({
    baseUrl: 'https://example.test/api/v1',
    getToken: () => 'tok-1',
    getBranchId: () => 'branch-9',
    fetchImpl: async (_url, init) => {
      captured.headers = new Headers(init?.headers);
      return jsonResponse({ success: true, data: {} });
    },
  });

  await client.get('/me');

  assert.ok(captured.headers);
  assert.equal(captured.headers.get('Authorization'), 'Bearer tok-1');
  assert.equal(captured.headers.get('X-Branch-Id'), 'branch-9');
});

test('an anonymous request sends no authorization header', async () => {
  const captured: { headers: Headers | null } = { headers: null };
  const client = createApiClient({
    baseUrl: 'https://example.test/api/v1',
    fetchImpl: async (_url, init) => {
      captured.headers = new Headers(init?.headers);
      return jsonResponse({ success: true, data: {} });
    },
  });

  await client.get('/public');

  assert.ok(captured.headers);
  assert.equal(captured.headers.get('Authorization'), null);
  assert.equal(captured.headers.get('X-Branch-Id'), null);
});

test('the server error envelope becomes an ApiError with its code', async () => {
  const client = createApiClient({
    baseUrl: 'https://example.test/api/v1',
    fetchImpl: async () =>
      jsonResponse({ success: false, error: { code: 'FORBIDDEN', message: 'Tidak boleh' } }, 403),
  });

  await assert.rejects(
    () => client.get('/admin/dashboard'),
    (error: unknown) => {
      assert.ok(error instanceof ApiError);
      assert.equal(error.status, 403);
      assert.equal(error.code, 'FORBIDDEN');
      assert.equal(error.message, 'Tidak boleh');
      return true;
    }
  );
});

test('a 401 fires onUnauthorized only when a token was actually sent', async () => {
  let expired = 0;

  const anonymous = createApiClient({
    baseUrl: 'https://example.test/api/v1',
    getToken: () => null,
    onUnauthorized: () => {
      expired += 1;
    },
    fetchImpl: async () =>
      jsonResponse({ success: false, error: { code: 'UNAUTHORIZED', message: 'Masuk dulu' } }, 401),
  });

  await assert.rejects(() => anonymous.post('/auth/login', { email: 'a', password: 'b' }));
  assert.equal(expired, 0);

  const signedIn = createApiClient({
    baseUrl: 'https://example.test/api/v1',
    getToken: () => 'tok-2',
    onUnauthorized: () => {
      expired += 1;
    },
    fetchImpl: async () =>
      jsonResponse({ success: false, error: { code: 'UNAUTHORIZED', message: 'Sesi habis' } }, 401),
  });

  await assert.rejects(() => signedIn.get('/me'));
  assert.equal(expired, 1);
});

test('a network failure is reported as status 0, not as a crash', async () => {
  const client = createApiClient({
    baseUrl: 'https://example.test/api/v1',
    fetchImpl: async () => {
      throw new TypeError('fetch failed');
    },
  });

  await assert.rejects(
    () => client.get('/me'),
    (error: unknown) => {
      assert.ok(error instanceof ApiError);
      assert.equal(error.status, 0);
      assert.equal(error.code, 'NETWORK_ERROR');
      return true;
    }
  );
});

test('a non-JSON error body still becomes a readable ApiError', async () => {
  const client = createApiClient({
    baseUrl: 'https://example.test/api/v1',
    fetchImpl: async () => new Response('<html>bad gateway</html>', { status: 502 }),
  });

  await assert.rejects(
    () => client.get('/me'),
    (error: unknown) => {
      assert.ok(error instanceof ApiError);
      assert.equal(error.status, 502);
      assert.equal(error.code, 'INVALID_RESPONSE');
      return true;
    }
  );
});

test('a mutation echoes the CSRF cookie in the header', async () => {
  const captured: { headers: Headers | null } = { headers: null };
  const client = createApiClient({
    baseUrl: 'https://example.test/api/v1',
    getCsrfToken: () => 'csrf-abc',
    fetchImpl: async (_url, init) => {
      captured.headers = new Headers(init?.headers);
      return jsonResponse({ success: true, data: {} });
    },
  });

  await client.post('/auth/login', { email: 'a', password: 'b' });

  assert.ok(captured.headers);
  assert.equal(captured.headers.get('X-CSRF-Token'), 'csrf-abc');
});

test('a read never needs the CSRF header', async () => {
  const captured: { headers: Headers | null } = { headers: null };
  let calls = 0;
  const client = createApiClient({
    baseUrl: 'https://example.test/api/v1',
    getCsrfToken: () => {
      calls += 1;
      return 'csrf-abc';
    },
    fetchImpl: async (_url, init) => {
      captured.headers = new Headers(init?.headers);
      return jsonResponse({ success: true, data: {} });
    },
  });

  await client.get('/public');

  assert.ok(captured.headers);
  assert.equal(captured.headers.get('X-CSRF-Token'), null);
  assert.equal(calls, 0);
});

test('the default base url is the relative API prefix under plain Node', () => {
  assert.equal(defaultBaseUrl(), '/api/v1');
});

test('a 401 refreshes the session once and retries the request', async () => {
  let token = 'expired';
  let expired = 0;
  let calls = 0;
  const seen: Array<string | null> = [];

  const client = createApiClient({
    baseUrl: 'https://example.test/api/v1',
    getToken: () => token,
    onUnauthorized: () => {
      expired += 1;
    },
    refreshSession: async () => {
      token = 'fresh';
      return token;
    },
    fetchImpl: async (_url, init) => {
      calls += 1;
      seen.push(new Headers(init?.headers).get('Authorization'));
      if (calls === 1) {
        return jsonResponse({ success: false, error: { code: 'UNAUTHORIZED', message: 'Habis' } }, 401);
      }
      return jsonResponse({ success: true, data: { ok: true } });
    },
  });

  const result = await client.get<{ ok: boolean }>('/me');
  assert.equal(result.data.ok, true);
  assert.equal(calls, 2);
  assert.deepEqual(seen, ['Bearer expired', 'Bearer fresh']);
  assert.equal(expired, 0);
});

test('a failed refresh keeps the 401 and fires onUnauthorized', async () => {
  let expired = 0;
  const client = createApiClient({
    baseUrl: 'https://example.test/api/v1',
    getToken: () => 'expired',
    onUnauthorized: () => {
      expired += 1;
    },
    refreshSession: async () => null,
    fetchImpl: async () =>
      jsonResponse({ success: false, error: { code: 'UNAUTHORIZED', message: 'Habis' } }, 401),
  });

  await assert.rejects(() => client.get('/me'), (error: unknown) => error instanceof ApiError && error.status === 401);
  assert.equal(expired, 1);
});
