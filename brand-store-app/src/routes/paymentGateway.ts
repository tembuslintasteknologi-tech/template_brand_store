import { Hono } from 'hono';
import { authMiddleware, requireRole } from '../middleware/auth.js';
import { SUPER_ADMIN_ROLE } from '../services/branch/branchScope.js';
import {
  GatewayConfigError,
  getGatewayConfig,
  putGatewayConfig,
} from '../services/payment/gatewayConfig.js';

/** Payment gateway connectivity is owned by super_admin only. */
export const paymentGatewayAdminRoutes = new Hono();
paymentGatewayAdminRoutes.use('*', authMiddleware, requireRole(SUPER_ADMIN_ROLE));

function actorId(c: any): string {
  return (c.get('user') as { id: string }).id;
}

function fail(c: any, err: any) {
  if (err instanceof GatewayConfigError) {
    return c.json(
      { success: false, error: { code: err.code, message: err.message } },
      err.status as any
    );
  }
  return c.json(
    { success: false, error: { code: 'GATEWAY_CONFIG_FAILED', message: err?.message ?? 'failed' } },
    500
  );
}

// GET /api/v1/admin/payment-gateway - redacted gateway configuration
paymentGatewayAdminRoutes.get('/', async (c) => {
  try {
    return c.json({ success: true, data: await getGatewayConfig() });
  } catch (err: any) {
    return fail(c, err);
  }
});

// PATCH /api/v1/admin/payment-gateway - update active gateway, mode, and credentials
paymentGatewayAdminRoutes.patch('/', async (c) => {
  try {
    const body = await c.req.json().catch(() => ({}));
    const data = await putGatewayConfig(actorId(c), body);
    return c.json({ success: true, data });
  } catch (err: any) {
    return fail(c, err);
  }
});
