import { z } from 'zod';

export const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  fullName: z.string().min(2),
  phone: z.string().optional(),
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string(),
});

/**
 * Media URL accepted on product payloads (CAT-004). Two shapes only: an absolute http(s) URL,
 * because that is what a bucket or CDN origin returns, or the absolute path of the API proxy
 * (`/api/v1/uploads/...`) used when no public origin is configured.
 */
export const mediaUrlSchema = z
  .string()
  .trim()
  .min(1)
  .max(2048)
  .refine(
    // `(?!\/)` rejects protocol-relative `//host` URLs, which are not an absolute local path.
    (value) => /^https?:\/\/[^\s]+$/i.test(value) || /^\/(?!\/)[A-Za-z0-9._\-/]+$/.test(value),
    { message: 'URL media harus http(s) absolut atau path absolut' }
  );

export const productSchema = z.object({
  title: z.string().min(3),
  slug: z.string().min(3),
  description: z.string().optional(),
  categoryId: z.string().uuid().optional(),
  basePrice: z.number().positive(),
  compareAtPrice: z.number().positive().optional(),
  sku: z.string().optional(),
  stock: z.number().int().nonnegative(),
  status: z.enum(['draft', 'published', 'archived']).default('draft'),
  // A gallery asset is either an absolute http(s) URL (bucket or CDN origin) or the API proxy
  // path returned by POST /admin/uploads. Anything else, including `javascript:`, is rejected
  // before it can reach an `<img src>` or `<video src>`.
  images: z.array(mediaUrlSchema).max(10).optional(),
  videoUrl: mediaUrlSchema.nullable().optional(),
});

export const orderSchema = z.object({
  items: z.array(z.object({
    productId: z.string().uuid(),
    // PRC-002: an optional variant picks the SKU price instead of the product base price.
    variantId: z.string().uuid().optional(),
    quantity: z.number().int().positive(),
    // BR-009: cart items carry the branch the customer picked. Absent means the legacy pusat
    // pool, which keeps old clients working until the storefront always sends a branch.
    branchId: z.string().uuid().optional(),
    fulfillmentMode: z.enum(['ondemand', 'aggregator']).optional(),
  })).min(1),
  shippingAddress: z.object({
    recipientName: z.string(),
    phone: z.string(),
    addressLine: z.string(),
    city: z.string(),
    province: z.string(),
    postalCode: z.string(),
    // BR-010: optional so a client that knows the pin can send it. `user_addresses` has no
    // coordinate column yet, so this is the only source for the ondemand distance check.
    latitude: z.number().min(-90).max(90).optional(),
    longitude: z.number().min(-180).max(180).optional(),
  }),
});

/**
 * BR-010 checkout body. It is the order body plus the shipping selection. `selectedMode` and
 * `selectedService` stay plain strings here so the service can answer with its own error codes
 * (SHIPPING_SERVICE_REQUIRED, SHIPPING_SERVICE_NOT_AVAILABLE) instead of a zod blob.
 */
export const checkoutSchema = orderSchema.extend({
  branchId: z.string().uuid().optional(),
  addressId: z.string().uuid().optional(),
  selectedMode: z.string().optional(),
  selectedService: z.string().optional(),
  weightGrams: z.number().int().positive().optional(),
});
