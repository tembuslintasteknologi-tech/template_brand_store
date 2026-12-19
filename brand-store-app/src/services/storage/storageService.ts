/**
 * Object storage for catalog media (CAT-004).
 *
 * Every upload goes through the API: the admin console posts multipart, the service validates
 * type and size, then writes to an S3-compatible bucket. Reads come back through
 * `GET /api/v1/uploads/<key>` unless `STORAGE_PUBLIC_URL` points at a bucket or CDN origin, so a
 * stored product never depends on a presigned URL that expires.
 *
 * The storage behaviour is deliberately narrow: one bucket, path-style addressing (required by
 * local S3 mocks such as s3mock and MinIO), and no object ACLs. Bucket policy, not per-object
 * ACLs, decides who may read directly.
 */

import { randomUUID } from 'node:crypto';
import {
  S3Client,
  HeadBucketCommand,
  CreateBucketCommand,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
} from '@aws-sdk/client-s3';
import { unifiedConfig } from '../../config/unifiedConfig.js';

export type UploadKind = 'image' | 'video';

export const UPLOAD_PROXY_PREFIX = '/api/v1/uploads';

export const IMAGE_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/avif',
] as const;

export const VIDEO_MIME_TYPES = ['video/mp4', 'video/webm', 'video/quicktime'] as const;

const EXTENSION_BY_MIME: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'image/avif': '.avif',
  'video/mp4': '.mp4',
  'video/webm': '.webm',
  'video/quicktime': '.mov',
};

const KEY_PREFIXES = ['products/', 'uploads/'];

export class StorageError extends Error {
  constructor(
    message: string,
    public readonly status: number = 500,
    public readonly code: string = 'STORAGE_ERROR'
  ) {
    super(message);
    this.name = 'StorageError';
  }
}

export interface UploadLimits {
  maxImageBytes: number;
  maxVideoBytes: number;
  maxImages: number;
  maxVideos: number;
}

export interface UploadCandidate {
  kind: UploadKind;
  mimeType: string;
  size: number;
  fileName?: string;
}

export interface UploadVerdict {
  images: number;
  videos: number;
}

export interface StoredObject {
  body: ReadableStream<Uint8Array>;
  contentType: string;
  contentLength?: number;
  contentRange?: string;
  etag?: string;
  lastModified?: Date;
}

export function uploadLimits(): UploadLimits {
  return {
    maxImageBytes: unifiedConfig.storage.maxImageBytes,
    maxVideoBytes: unifiedConfig.storage.maxVideoBytes,
    maxImages: unifiedConfig.storage.maxImagesPerProduct,
    maxVideos: unifiedConfig.storage.maxVideosPerProduct,
  };
}

export function kindForMimeType(mimeType: string): UploadKind | null {
  if ((IMAGE_MIME_TYPES as readonly string[]).includes(mimeType)) return 'image';
  if ((VIDEO_MIME_TYPES as readonly string[]).includes(mimeType)) return 'video';
  return null;
}

/**
 * Validates a batch before a single byte is written. Rejecting the whole batch is intentional:
 * a half-uploaded gallery leaves the product in a state the admin did not ask for.
 */
export function validateUploadBatch(
  candidates: UploadCandidate[],
  limits: UploadLimits = uploadLimits()
): UploadVerdict {
  if (!Array.isArray(candidates) || candidates.length === 0) {
    throw new StorageError('Tidak ada file yang diunggah', 400, 'EMPTY_UPLOAD');
  }

  let images = 0;
  let videos = 0;

  for (const candidate of candidates) {
    const kind = kindForMimeType(candidate.mimeType);
    if (!kind) {
      throw new StorageError(
        `Tipe file tidak didukung: ${candidate.mimeType || 'tidak diketahui'}`,
        415,
        'UNSUPPORTED_MEDIA_TYPE'
      );
    }
    if (candidate.kind && candidate.kind !== kind) {
      throw new StorageError(
        `File ${candidate.fileName ?? 'tanpa nama'} bukan ${candidate.kind}`,
        415,
        'KIND_MISMATCH'
      );
    }
    if (!Number.isFinite(candidate.size) || candidate.size <= 0) {
      throw new StorageError(
        `File ${candidate.fileName ?? 'tanpa nama'} kosong`,
        400,
        'EMPTY_FILE'
      );
    }

    if (kind === 'image') {
      images += 1;
      if (candidate.size > limits.maxImageBytes) {
        throw new StorageError(
          `Gambar ${candidate.fileName ?? 'tanpa nama'} melebihi ${Math.round(limits.maxImageBytes / 1024)} KB`,
          413,
          'FILE_TOO_LARGE'
        );
      }
    } else {
      videos += 1;
      if (candidate.size > limits.maxVideoBytes) {
        throw new StorageError(
          `Video ${candidate.fileName ?? 'tanpa nama'} melebihi ${Math.round(limits.maxVideoBytes / (1024 * 1024))} MB`,
          413,
          'FILE_TOO_LARGE'
        );
      }
    }
  }

  if (images > limits.maxImages) {
    throw new StorageError(
      `Maksimal ${limits.maxImages} gambar per produk, dikirim ${images}`,
      400,
      'TOO_MANY_IMAGES'
    );
  }
  if (videos > limits.maxVideos) {
    throw new StorageError(
      `Maksimal ${limits.maxVideos} video per produk, dikirim ${videos}`,
      400,
      'TOO_MANY_VIDEOS'
    );
  }

  return { images, videos };
}

/**
 * Builds the object key. A product-scoped key keeps every asset of one product together, which
 * makes a future "delete product, delete media" job a single prefix delete.
 */
export function buildObjectKey(params: {
  kind: UploadKind;
  mimeType: string;
  productId?: string | null;
  now?: Date;
}): string {
  const extension = EXTENSION_BY_MIME[params.mimeType];
  if (!extension) {
    throw new StorageError(
      `Tipe file tidak didukung: ${params.mimeType}`,
      415,
      'UNSUPPORTED_MEDIA_TYPE'
    );
  }

  const now = params.now ?? new Date();
  const year = now.getUTCFullYear().toString();
  const month = (now.getUTCMonth() + 1).toString().padStart(2, '0');
  const folder = params.kind === 'image' ? 'images' : 'videos';
  const name = `${randomUUID()}${extension}`;

  if (
    params.productId &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(params.productId)
  ) {
    return `products/${params.productId.toLowerCase()}/${folder}/${name}`;
  }

  return `uploads/${folder}/${year}/${month}/${name}`;
}

/** Rejects traversal and anything outside the two prefixes this service owns. */
export function isSafeObjectKey(key: string): boolean {
  if (!key || key.length > 512) return false;
  if (key.startsWith('/') || key.includes('\\') || key.includes('\0')) return false;
  if (key.split('/').some((segment) => segment === '' || segment === '.' || segment === '..')) {
    return false;
  }
  return KEY_PREFIXES.some((prefix) => key.startsWith(prefix));
}

export function publicUrlFor(key: string): string {
  const base = unifiedConfig.storage.publicBaseUrl.replace(/\/+$/, '');
  return base ? `${base}/${key}` : `${UPLOAD_PROXY_PREFIX}/${key}`;
}

let cachedClient: S3Client | null = null;

function endpointUrl(): string {
  const { endpoint, port, useSsl } = unifiedConfig.storage;
  if (/^https?:\/\//i.test(endpoint)) return endpoint.replace(/\/+$/, '');
  return `${useSsl ? 'https' : 'http'}://${endpoint}:${port}`;
}

export function storageClient(): S3Client {
  if (!cachedClient) {
    cachedClient = new S3Client({
      endpoint: endpointUrl(),
      region: unifiedConfig.storage.region,
      forcePathStyle: true,
      credentials: {
        accessKeyId: unifiedConfig.storage.accessKey,
        secretAccessKey: unifiedConfig.storage.secretKey,
      },
    });
  }
  return cachedClient;
}

/** Test seam: drops the memoised client after env or config changes. */
export function resetStorageClient(): void {
  cachedClient = null;
  bucketReady = null;
}

let bucketReady: Promise<void> | null = null;

/**
 * Creates the bucket on first use. Local S3 mocks start empty, and a missing bucket must not be
 * reported as an outage; production provisions the bucket up front and this is a cheap HEAD.
 */
export function ensureBucket(): Promise<void> {
  if (!bucketReady) {
    bucketReady = (async () => {
      const client = storageClient();
      const Bucket = unifiedConfig.storage.bucket;
      try {
        await client.send(new HeadBucketCommand({ Bucket }));
        return;
      } catch (err: any) {
        if (err?.$metadata?.httpStatusCode !== 404) throw mapStorageError(err);
      }
      await client.send(
        new CreateBucketCommand({
          Bucket,
          ...(unifiedConfig.storage.region === 'us-east-1'
            ? {}
            : {
                CreateBucketConfiguration: {
                  LocationConstraint: unifiedConfig.storage.region as any,
                },
              }),
        })
      );
    })().catch((err) => {
      bucketReady = null;
      throw err instanceof StorageError ? err : mapStorageError(err);
    });
  }
  return bucketReady;
}

export async function isStorageHealthy(): Promise<boolean> {
  try {
    await storageClient().send(new HeadBucketCommand({ Bucket: unifiedConfig.storage.bucket }));
    return true;
  } catch {
    return false;
  }
}

export async function putObject(params: {
  key: string;
  body: Uint8Array;
  contentType: string;
}): Promise<{ key: string; url: string; size: number }> {
  if (!isSafeObjectKey(params.key)) {
    throw new StorageError('Object key tidak valid', 400, 'INVALID_KEY');
  }

  await ensureBucket();

  try {
    await storageClient().send(
      new PutObjectCommand({
        Bucket: unifiedConfig.storage.bucket,
        Key: params.key,
        Body: params.body,
        ContentType: params.contentType,
        CacheControl: 'public, max-age=31536000, immutable',
      })
    );
  } catch (err) {
    throw mapStorageError(err);
  }

  return { key: params.key, url: publicUrlFor(params.key), size: params.body.byteLength };
}

export async function getObject(params: { key: string; range?: string }): Promise<StoredObject> {
  if (!isSafeObjectKey(params.key)) {
    throw new StorageError('Object key tidak valid', 400, 'INVALID_KEY');
  }

  try {
    const result = await storageClient().send(
      new GetObjectCommand({
        Bucket: unifiedConfig.storage.bucket,
        Key: params.key,
        ...(params.range ? { Range: params.range } : {}),
      })
    );

    if (!result.Body) {
      throw new StorageError('Object tidak punya isi', 502, 'EMPTY_OBJECT');
    }

    return {
      body: result.Body.transformToWebStream() as ReadableStream<Uint8Array>,
      contentType: result.ContentType ?? 'application/octet-stream',
      contentLength: result.ContentLength,
      contentRange: result.ContentRange,
      etag: result.ETag,
      lastModified: result.LastModified,
    };
  } catch (err) {
    throw err instanceof StorageError ? err : mapStorageError(err);
  }
}

export async function deleteObject(key: string): Promise<void> {
  if (!isSafeObjectKey(key)) {
    throw new StorageError('Object key tidak valid', 400, 'INVALID_KEY');
  }

  try {
    await storageClient().send(
      new DeleteObjectCommand({ Bucket: unifiedConfig.storage.bucket, Key: key })
    );
  } catch (err) {
    throw mapStorageError(err);
  }
}

function mapStorageError(err: any): StorageError {
  if (err instanceof StorageError) return err;

  const status = err?.$metadata?.httpStatusCode;
  const name = err?.name ?? '';

  if (name === 'NoSuchKey' || name === 'NotFound' || status === 404) {
    return new StorageError('File tidak ditemukan', 404, 'NOT_FOUND');
  }
  if (status === 403) {
    return new StorageError('Akses ke object storage ditolak', 502, 'STORAGE_FORBIDDEN');
  }

  return new StorageError(
    `Object storage gagal: ${err?.message ?? 'unknown error'}`,
    502,
    'STORAGE_UNAVAILABLE'
  );
}
