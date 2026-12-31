/**
 * CAT-004: catalog media upload.
 *
 * The batch validator, key builder and key guard are pure, so the limit matrix is tested without
 * a bucket. The route guards are tested through the real app to prove that an upload needs an
 * admin token, that a non-multipart body is rejected before parsing, and that the public proxy
 * refuses a traversal key. The live upload against S3 is verified manually; see VERIFY-LOG.md.
 */

import { after, describe, it } from 'node:test';
import assert from 'node:assert';
import { createApp } from '../app.js';
import { closeRedis } from '../config/redis.js';
import { closeDatabase } from '../db/index.js';
import { unifiedConfig } from '../config/unifiedConfig.js';
import { mediaUrlSchema } from '../validators/schemas.js';
import { testTokens } from './helpers/authTokens.js';
import {
  StorageError,
  buildObjectKey,
  isSafeObjectKey,
  kindForMimeType,
  publicUrlFor,
  uploadLimits,
  validateUploadBatch,
  type UploadCandidate,
} from '../services/storage/storageService.js';

const app = createApp();

let ipSeed = 2300;
function ip(): string {
  ipSeed += 1;
  return `10.52.${Math.floor(ipSeed / 250)}.${(ipSeed % 250) + 1}`;
}

function request(path: string, init: RequestInit = {}) {
  const headers = new Headers(init.headers);
  headers.set('x-forwarded-for', ip());
  return app.request(path, { ...init, headers });
}

function image(size = 1024, name = 'foto.png'): UploadCandidate {
  return { kind: 'image', mimeType: 'image/png', size, fileName: name };
}

function video(size = 1024 * 1024, name = 'demo.mp4'): UploadCandidate {
  return { kind: 'video', mimeType: 'video/mp4', size, fileName: name };
}

after(async () => {
  await closeRedis();
  await closeDatabase();
});

describe('CAT-004 upload limits', () => {
  it('accepts a full gallery of 10 images plus 1 video', () => {
    const batch = [...Array.from({ length: 10 }, (_, i) => image(2048, `foto-${i}.png`)), video()];
    const verdict = validateUploadBatch(batch);
    assert.deepStrictEqual(verdict, { images: 10, videos: 1 });
  });

  it('rejects an 11th image instead of silently dropping it', () => {
    const batch = Array.from({ length: 11 }, (_, i) => image(2048, `foto-${i}.png`));
    assert.throws(
      () => validateUploadBatch(batch),
      (err: unknown) =>
        err instanceof StorageError && err.code === 'TOO_MANY_IMAGES' && err.status === 400
    );
  });

  it('rejects a second video', () => {
    assert.throws(
      () => validateUploadBatch([video(), video(2048, 'kedua.mp4')]),
      (err: unknown) => err instanceof StorageError && err.code === 'TOO_MANY_VIDEOS'
    );
  });

  it('rejects an unsupported MIME type with 415', () => {
    assert.throws(
      () => validateUploadBatch([{ kind: 'image', mimeType: 'application/pdf', size: 10 }]),
      (err: unknown) =>
        err instanceof StorageError && err.code === 'UNSUPPORTED_MEDIA_TYPE' && err.status === 415
    );
  });

  it('rejects a file whose declared kind disagrees with its MIME type', () => {
    assert.throws(
      () => validateUploadBatch([{ kind: 'video', mimeType: 'image/png', size: 10 }]),
      (err: unknown) => err instanceof StorageError && err.code === 'KIND_MISMATCH'
    );
  });

  it('rejects an oversized image and an oversized video with 413', () => {
    const limits = uploadLimits();
    assert.throws(
      () => validateUploadBatch([image(limits.maxImageBytes + 1)]),
      (err: unknown) =>
        err instanceof StorageError && err.code === 'FILE_TOO_LARGE' && err.status === 413
    );
    assert.throws(
      () => validateUploadBatch([video(limits.maxVideoBytes + 1)]),
      (err: unknown) =>
        err instanceof StorageError && err.code === 'FILE_TOO_LARGE' && err.status === 413
    );
  });

  it('rejects an empty batch and an empty file', () => {
    assert.throws(
      () => validateUploadBatch([]),
      (err: unknown) => err instanceof StorageError && err.code === 'EMPTY_UPLOAD'
    );
    assert.throws(
      () => validateUploadBatch([image(0)]),
      (err: unknown) => err instanceof StorageError && err.code === 'EMPTY_FILE'
    );
  });
});

describe('CAT-004 object keys', () => {
  it('groups assets under the product when a valid product id is given', () => {
    const key = buildObjectKey({
      kind: 'image',
      mimeType: 'image/png',
      productId: '9F863FA6-B0BE-4413-A223-02655560CF4C',
    });
    assert.match(
      key,
      /^products\/9f863fa6-b0be-4413-a223-02655560cf4c\/images\/[0-9a-f-]{36}\.png$/
    );
  });

  it('falls back to a dated uploads prefix for a free upload', () => {
    const key = buildObjectKey({
      kind: 'video',
      mimeType: 'video/mp4',
      now: new Date(Date.UTC(2026, 10, 22)),
    });
    assert.match(key, /^uploads\/videos\/2026\/11\/[0-9a-f-]{36}\.mp4$/);
  });

  it('refuses to build a key for an unsupported MIME type', () => {
    assert.throws(
      () => buildObjectKey({ kind: 'image', mimeType: 'image/svg+xml' }),
      (err: unknown) => err instanceof StorageError && err.code === 'UNSUPPORTED_MEDIA_TYPE'
    );
  });

  it('treats SVG as unsupported on purpose, because it can carry script', () => {
    assert.strictEqual(kindForMimeType('image/svg+xml'), null);
    assert.strictEqual(kindForMimeType('image/png'), 'image');
    assert.strictEqual(kindForMimeType('video/webm'), 'video');
  });
});

describe('CAT-004 key guard', () => {
  it('accepts keys inside the two owned prefixes', () => {
    assert.strictEqual(isSafeObjectKey('products/abc/images/x.png'), true);
    assert.strictEqual(isSafeObjectKey('uploads/videos/2026/11/x.mp4'), true);
  });

  it('rejects traversal, absolute paths, backslashes and foreign prefixes', () => {
    assert.strictEqual(isSafeObjectKey('products/../../etc/passwd'), false);
    assert.strictEqual(isSafeObjectKey('/products/a.png'), false);
    assert.strictEqual(isSafeObjectKey('products\\..\\a.png'), false);
    assert.strictEqual(isSafeObjectKey('secrets/a.png'), false);
    assert.strictEqual(isSafeObjectKey(''), false);
  });
});

describe('CAT-004 media URL schema', () => {
  it('accepts http(s) origins and the proxy absolute path', () => {
    assert.strictEqual(
      mediaUrlSchema.safeParse('/api/v1/uploads/uploads/images/2026/12/a.png').success,
      true
    );
    assert.strictEqual(mediaUrlSchema.safeParse('https://cdn.example.com/a.png').success, true);
  });

  it('rejects script, data and protocol-relative URLs', () => {
    assert.strictEqual(mediaUrlSchema.safeParse('javascript:alert(1)').success, false);
    assert.strictEqual(mediaUrlSchema.safeParse('data:text/html,x').success, false);
    assert.strictEqual(mediaUrlSchema.safeParse('//evil.example/a.png').success, false);
  });
});

describe('CAT-004 public URL', () => {
  it('uses the API proxy when no public origin is configured', () => {
    if (unifiedConfig.storage.publicBaseUrl) return; // env opted into a real origin
    assert.strictEqual(
      publicUrlFor('products/a/images/x.png'),
      '/api/v1/uploads/products/a/images/x.png'
    );
  });

  it('uses the configured origin, without a double slash', () => {
    const original = unifiedConfig.storage.publicBaseUrl;
    unifiedConfig.storage.publicBaseUrl = 'https://cdn.example.com/';
    try {
      assert.strictEqual(
        publicUrlFor('products/a/images/x.png'),
        'https://cdn.example.com/products/a/images/x.png'
      );
    } finally {
      unifiedConfig.storage.publicBaseUrl = original;
    }
  });
});

describe('CAT-004 route guards', () => {
  it('refuses an upload without an admin token', async () => {
    const res = await request('/api/v1/admin/uploads', { method: 'POST' });
    assert.strictEqual(res.status, 401);
  });

  it('refuses a non-multipart upload before parsing the body', async () => {
    const res = await request('/api/v1/admin/uploads', {
      method: 'POST',
      headers: { Authorization: `Bearer ${testTokens.admin}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ files: [] }),
    });
    assert.strictEqual(res.status, 415);
  });

  it('refuses a traversal key on the public proxy', async () => {
    const res = await request('/api/v1/uploads/products%2F..%2F..%2Fetc%2Fpasswd');
    assert.strictEqual(res.status, 400);
    const body = (await res.json()) as any;
    assert.strictEqual(body.error.code, 'INVALID_KEY');
  });
});

