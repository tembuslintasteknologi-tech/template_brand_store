import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { etag } from 'hono/etag';
import { compress } from 'hono/compress';
import { connect } from 'node:net';
import { unifiedConfig } from './config/unifiedConfig.js';
import {
  correlationIdMiddleware,
  securityHeadersMiddleware,
  rateLimiter,
  adminIpAllowlist,
} from './middleware/security.js';
import { csrfMiddleware } from './middleware/csrf.js';
import { sanitizationMiddleware } from './middleware/sanitization.js';
import { requestLogger } from './middleware/logging.js';
import { metricsMiddleware } from './middleware/metrics.js';
import { tracingMiddleware } from './middleware/tracing.js';
import { metricsRoutes } from './routes/metrics.js';
import { maintenanceMiddleware } from './middleware/maintenance.js';
import { authRoutes } from './routes/auth.js';
import { productRoutes } from './routes/products.js';
import { orderRoutes } from './routes/orders.js';
import { analyticsRoutes } from './routes/analytics.js';
import { adminRoutes } from './routes/admin.js';
import { configAdminRoutes, configPublicRoutes } from './routes/config.js';
import { contentAdminRoutes, contentPublicRoutes } from './routes/content.js';
import { notificationRoutes, notificationAdminRoutes } from './routes/notifications.js';
import { promoRoutes } from './routes/promos.js';
import { checkoutRoutes } from './routes/checkout.js';
import { shippingRoutes } from './routes/shipping.js';
import { paymentRoutes } from './routes/payments.js';
import { paymentGatewayAdminRoutes } from './routes/paymentGateway.js';
import { logisticsRoutes, logisticsWebhookRoutes } from './routes/logistics.js';
import { reviewAdminRoutes, reviewPublicRoutes } from './routes/reviews.js';
import { wishlistRoutes } from './routes/wishlist.js';
import { catalogAdminRoutes, catalogPublicRoutes } from './routes/catalog.js';
import { financeAdminRoutes } from './routes/finance.js';
import { adminBranchRoutes, branchRoutes } from './routes/branches.js';
import { flashSaleAdminRoutes, flashSaleRoutes } from './routes/flashSales.js';
import { loyaltyAdminRoutes, loyaltyRoutes } from './routes/loyalty.js';
import { referralAdminRoutes, referralRoutes } from './routes/referral.js';
import { walletAdminRoutes, walletRoutes } from './routes/wallet.js';
import { chatAdminRoutes, chatRoutes } from './routes/chat.js';
import { cartAdminRoutes, cartRoutes } from './routes/cart.js';
import { realtimeRoutes } from './routes/realtime.js';
import { pricingAdminRoutes, pricingPublicRoutes } from './routes/pricing.js';
import { subsidyAdminRoutes, subsidyBranchRoutes } from './routes/subsidy.js';
import { recommendationPublicRoutes } from './routes/recommendations.js';
import { uploadAdminRoutes, uploadPublicRoutes } from './routes/uploads.js';
import { isStorageHealthy } from './services/storage/storageService.js';
import { pingDatabase } from './db/index.js';
import { redisPing } from './config/redis.js';

export function checkTcp(host: string, port: number, timeoutMs = 500): Promise<boolean> {
  return new Promise((resolve) => {
    const socket = connect({ host, port });
    const done = (result: boolean) => {
      socket.removeAllListeners();
      socket.destroy();
      resolve(result);
    };
    socket.setTimeout(timeoutMs);
    socket.once('connect', () => done(true));
    socket.once('timeout', () => done(false));
    socket.once('error', () => done(false));
  });
}

export interface HealthReport {
  status: 'ok' | 'degraded';
  service: string;
  version: string;
  uptimeSeconds: number;
  checks: {
    database: 'up' | 'down';
    redis: 'up' | 'down';
    storage: 'up' | 'down';
  };
}

export async function buildHealthReport(): Promise<HealthReport> {
  const [database, redis, storage] = await Promise.all([
    pingDatabase(),
    redisPing(),
    // A bucket HEAD proves credentials, network and bucket existence. A raw TCP connect would
    // report "up" for a storage container that rejects every signed request.
    isStorageHealthy(),
  ]);

  const checks = {
    database: database ? ('up' as const) : ('down' as const),
    redis: redis ? ('up' as const) : ('down' as const),
    storage: storage ? ('up' as const) : ('down' as const),
  };

  const allUp = database && redis && storage;
  return {
    status: allUp ? 'ok' : 'degraded',
    service: 'brand-store-api',
    version: '2.0.0',
    uptimeSeconds: Math.round(process.uptime()),
    checks,
  };
}

export function createApp() {
  const app = new Hono();

  // Tracing dipasang sebelum middleware lain: span harus sudah terbuka ketika correlation ID,
  // metrik, dan logger menulis, dan trace ID harus tersedia untuk route.
  app.use('*', tracingMiddleware());
  app.use('*', correlationIdMiddleware());
  app.use('*', maintenanceMiddleware());
  app.use('*', metricsMiddleware());
  app.use('*', securityHeadersMiddleware());
  app.use(
    '*',
    cors({
      origin: unifiedConfig.cors.origin,
      allowMethods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowHeaders: [
        'Content-Type',
        'Authorization',
        'X-CSRF-Token',
        'X-Branch-Id',
        'x-correlation-id',
        'traceparent',
      ],
      exposeHeaders: [
        'x-correlation-id',
        'x-trace-id',
        'traceparent',
        'X-RateLimit-Limit',
        'X-RateLimit-Remaining',
      ],
    })
  );
  app.use('*', requestLogger());

  // Token-based CSRF for browser sessions (double submit cookie). Bearer clients and signed
  // provider callbacks are exempt inside the middleware; see the file header for the reasoning.
  app.use(
    '*',
    csrfMiddleware({
      exemptPaths: [
        /^\/webhooks\//,
        /^\/api\/v1\/payments\/webhooks\//,
        /^\/api\/v1\/banners\/[^/]+\/events$/,
      ],
    })
  );

  // Request bodies stay readable by handlers (the middleware reads a clone). Write boundaries
  // still call `sanitizePlainText` / `sanitizeRichText` directly, which is where data is enforced.
  app.use('*', sanitizationMiddleware({ richTextFields: ['description', 'content', 'html'] }));

  // Compression pays off on the JSON list endpoints mobile clients poll. Placed after the
  // logger so the logged byte count is the uncompressed payload.
  app.use('*', compress());

  // ETag only on anonymous read surfaces. Authenticated responses are deliberately excluded:
  // a shared cache keyed on ETag can replay one user's body to another.
  app.use('/health', etag());
  app.use('/api/v1/products', etag());
  app.use('/api/v1/products/*', etag());
  app.use('/api/v1/banners', etag());
  app.use('/api/v1/pages', etag());
  app.use('/api/v1/pages/*', etag());
  app.use('/api/v1/config', etag());
  app.use('/api/v1/catalog', etag());
  app.use('/api/v1/catalog/*', etag());

  app.get('/health', async (c) => {
    const report = await buildHealthReport();
    c.header('Cache-Control', 'no-store');
    return c.json({ success: true, data: report }, 200);
  });

  app.route('/metrics', metricsRoutes);

  app.use('/api/v1/*', rateLimiter('api'));
  app.use('/api/v1/admin/*', adminIpAllowlist());
  app.use('/api/v1/auth/login', rateLimiter('auth'));
  app.use('/api/v1/auth/register', rateLimiter('auth'));
  app.use('/api/v1/auth/refresh', rateLimiter('auth'));

  const api = new Hono();
  api.route('/auth', authRoutes);
  api.route('/products', productRoutes);
  api.route('/orders', orderRoutes);
  api.route('/promos', promoRoutes);
  api.route('/checkout', checkoutRoutes);
  api.route('/shipping', shippingRoutes);
  api.route('/payments', paymentRoutes);
  api.route('/admin/payment-gateway', paymentGatewayAdminRoutes);
  api.route('/logistics', logisticsRoutes);
  api.route('/admin', analyticsRoutes);
  api.route('/admin', adminRoutes);
  api.route('/admin', configAdminRoutes);
  api.route('/', configPublicRoutes);
  api.route('/', contentPublicRoutes);
  api.route('/admin', contentAdminRoutes);
  api.route('/notifications', notificationRoutes);
  api.route('/admin', notificationAdminRoutes);
  api.route('/wishlist', wishlistRoutes);
  api.route('/', reviewPublicRoutes);
  api.route('/admin', reviewAdminRoutes);
  api.route('/', catalogPublicRoutes);
  api.route('/admin', catalogAdminRoutes);
  api.route('/admin', financeAdminRoutes);
  api.route('/admin', adminBranchRoutes);
  api.route('/branch', branchRoutes);
api.route('/branch/subsidy', subsidyBranchRoutes);
api.route('/admin', subsidyAdminRoutes);
  api.route('/flash-sales', flashSaleRoutes);
  api.route('/admin', flashSaleAdminRoutes);
  api.route('/loyalty', loyaltyRoutes);
  api.route('/admin', loyaltyAdminRoutes);
  api.route('/referrals', referralRoutes);
  api.route('/admin', referralAdminRoutes);
  api.route('/wallet', walletRoutes);
  api.route('/admin', walletAdminRoutes);
  api.route('/chat', chatRoutes);
  api.route('/admin/chat', chatAdminRoutes);
  api.route('/cart', cartRoutes);
  api.route('/admin/cart-recovery', cartAdminRoutes);
  api.route('/realtime', realtimeRoutes);
  api.route('/', pricingPublicRoutes);
  api.route('/admin', pricingAdminRoutes);
  api.route('/', recommendationPublicRoutes);
  api.route('/admin', uploadAdminRoutes);
  api.route('/', uploadPublicRoutes);

  app.route('/api/v1', api);
  app.route('/webhooks/logistics', logisticsWebhookRoutes);

  app.notFound((c) =>
    c.json(
      {
        success: false,
        error: {
          code: 'NOT_FOUND',
          message: `No route matches ${c.req.method} ${c.req.path}`,
          requestId: c.get('requestId') ?? null,
        },
      },
      404
    )
  );

  app.onError((err, c) => {
    const requestId = c.get('requestId') ?? null;
    console.error('[error]', { requestId, path: c.req.path, message: err.message });
    return c.json(
      {
        success: false,
        error: { code: 'INTERNAL_ERROR', message: 'Internal Server Error', requestId },
      },
      500
    );
  });

  return app;
}

export const app = createApp();
