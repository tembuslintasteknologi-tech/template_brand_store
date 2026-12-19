/**
 * Catalog media upload endpoints (CAT-004).
 *
 * `POST /api/v1/admin/uploads` takes one multipart request per product gallery. The whole batch is
 * validated before anything is written, then every file is stored and the caller receives the
 * stable public URLs to save on the product.
 *
 * `GET /api/v1/uploads/<key>` serves the bytes. It is public on purpose: product images appear on
 * the storefront, and the key is a random UUID, so it is unguessable and immutable. When
 * `STORAGE_PUBLIC_URL` is configured, uploads return that origin instead and this proxy stays as a
 * fallback for local development.
 */

import { Hono } from 'hono';
import { authMiddleware, adminOnlyMiddleware } from '../middleware/auth.js';
import {
  StorageError,
  buildObjectKey,
  deleteObject,
  getObject,
  kindForMimeType,
  publicUrlFor,
  putObject,
  uploadLimits,
  validateUploadBatch,
  type UploadCandidate,
  type UploadKind,
} from '../services/storage/storageService.js';

export const uploadAdminRoutes = new Hono();
uploadAdminRoutes.use('*', authMiddleware, adminOnlyMiddleware);

export const uploadPublicRoutes = new Hono();

function fail(c: any, err: any) {
  if (err instanceof StorageError) {
    return c.json(
      { success: false, error: { code: err.code, message: err.message } },
      err.status as any
    );
  }
  return c.json(
    { success: false, error: { code: 'UPLOAD_FAILED', message: err?.message ?? 'upload failed' } },
    500
  );
}

function collectFiles(body: Record<string, unknown>): File[] {
  const files: File[] = [];
  for (const value of Object.values(body)) {
    if (value instanceof File) {
      files.push(value);
    } else if (Array.isArray(value)) {
      for (const entry of value) {
        if (entry instanceof File) files.push(entry);
      }
    }
  }
  return files;
}

function singleField(body: Record<string, unknown>, key: string): string | undefined {
  const value = body[key];
  if (typeof value === 'string') return value;
  if (Array.isArray(value)) {
    const first = value.find((entry) => typeof entry === 'string');
    return typeof first === 'string' ? first : undefined;
  }
  return undefined;
}

// POST /api/v1/admin/uploads - multipart upload of product images and video (CAT-004)
uploadAdminRoutes.post('/uploads', async (c) => {
  try {
    const contentType = c.req.header('Content-Type') ?? '';
    if (!contentType.includes('multipart/form-data')) {
      return c.json(
        {
          success: false,
          error: { code: 'INVALID_CONTENT_TYPE', message: 'Gunakan multipart/form-data' },
        },
        415
      );
    }

    let body: Record<string, unknown>;
    try {
      body = (await c.req.parseBody({ all: true })) as Record<string, unknown>;
    } catch {
      return c.json(
        {
          success: false,
          error: { code: 'INVALID_MULTIPART', message: 'Body multipart tidak bisa dibaca' },
        },
        400
      );
    }

    const files = collectFiles(body);
    const kindHint = singleField(body, 'kind');
    if (kindHint !== undefined && kindHint !== 'image' && kindHint !== 'video') {
      return c.json(
        {
          success: false,
          error: { code: 'INVALID_KIND', message: 'kind harus image atau video' },
        },
        400
      );
    }

    const productId = singleField(body, 'productId') ?? null;
    const limits = uploadLimits();

    const candidates: UploadCandidate[] = files.map((file) => ({
      // The MIME type decides the kind. `kind` is only a hint from the console and must agree.
      kind: (kindForMimeType(file.type) ?? kindHint ?? 'image') as UploadKind,
      mimeType: file.type,
      size: file.size,
      fileName: file.name,
    }));

    validateUploadBatch(candidates, limits);

    const stored: Array<{
      key: string;
      url: string;
      contentType: string;
      size: number;
      kind: UploadKind;
      fileName: string;
    }> = [];

    for (let index = 0; index < files.length; index += 1) {
      const file = files[index];
      const candidate = candidates[index];
      const key = buildObjectKey({ kind: candidate.kind, mimeType: file.type, productId });
      const bytes = new Uint8Array(await file.arrayBuffer());
      const result = await putObject({ key, body: bytes, contentType: file.type });

      stored.push({
        key: result.key,
        url: result.url,
        contentType: file.type,
        size: result.size,
        kind: candidate.kind,
        fileName: file.name,
      });
    }

    return c.json(
      {
        success: true,
        data: {
          files: stored,
          images: stored.filter((item) => item.kind === 'image').map((item) => item.url),
          videoUrl: stored.find((item) => item.kind === 'video')?.url ?? null,
          limits,
        },
      },
      201
    );
  } catch (err: any) {
    return fail(c, err);
  }
});

// DELETE /api/v1/admin/uploads?key=products/... - remove one stored object (CAT-004)
uploadAdminRoutes.delete('/uploads', async (c) => {
  try {
    const key = c.req.query('key');
    if (!key) {
      return c.json(
        { success: false, error: { code: 'KEY_REQUIRED', message: 'Query key wajib diisi' } },
        400
      );
    }

    await deleteObject(key);
    return c.json({ success: true, data: { key, deleted: true } });
  } catch (err: any) {
    return fail(c, err);
  }
});

// GET /api/v1/uploads/<key> - public read-through proxy with Range support (CAT-004)
uploadPublicRoutes.get('/uploads/*', async (c) => {
  try {
    const url = new URL(c.req.url);
    const prefix = '/api/v1/uploads/';
    const key = decodeURIComponent(
      url.pathname.slice(url.pathname.indexOf(prefix) + prefix.length)
    );

    const range = c.req.header('Range');
    const object = await getObject({ key, range });

    const etag = object.etag?.replace(/^W\//, '');
    const ifNoneMatch = c.req.header('If-None-Match');
    if (etag && ifNoneMatch && (ifNoneMatch === etag || ifNoneMatch === `W/${etag}`)) {
      return c.body(null, 304, {
        ETag: etag,
        'Cache-Control': 'public, max-age=31536000, immutable',
      });
    }

    const headers: Record<string, string> = {
      'Content-Type': object.contentType,
      'Cache-Control': 'public, max-age=31536000, immutable',
      'Accept-Ranges': 'bytes',
      'X-Content-Type-Options': 'nosniff',
    };
    if (etag) headers.ETag = etag;
    if (object.contentLength !== undefined && !object.contentRange) {
      headers['Content-Length'] = object.contentLength.toString();
    }
    if (object.contentRange) headers['Content-Range'] = object.contentRange;
    if (object.lastModified) headers['Last-Modified'] = object.lastModified.toUTCString();

    return c.body(object.body as any, (object.contentRange ? 206 : 200) as any, headers);
  } catch (err: any) {
    return fail(c, err);
  }
});

export { publicUrlFor };
