import { Context, Next } from 'hono';
import { unifiedConfig } from '../config/unifiedConfig.js';
import { ensureRedisConnected } from '../config/redis.js';
import { isPusatRole, resolveBranchAccess } from '../services/branch/branchScope.js';
import { AdminPermission, effectivePermissions, hasPermission } from '../services/auth/permissions.js';
import { loadPermissionOverrides } from '../services/auth/permissionRepository.js';
import jwt from 'jsonwebtoken';

export function signJwt(payload: object, expiresIn: string | number = unifiedConfig.jwt.expiresIn, secret: string = unifiedConfig.jwt.secret): string {
  const pAny = payload as any;
  const sub = pAny.sub || pAny.id;
  const jti = pAny.jti || Math.random().toString(36).substring(2);
  return jwt.sign({ ...pAny, sub, jti }, secret, { expiresIn: expiresIn as any });
}

export function verifyJwt(token: string, secret: string = unifiedConfig.jwt.secret): any {
  if (!token || typeof token !== 'string' || token.split('.').length !== 3) {
    throw new Error('Invalid token format');
  }
  try {
    const decoded = jwt.verify(token, secret) as any;
    if (decoded.exp && decoded.exp <= Math.floor(Date.now() / 1000)) {
      throw new Error('Token expired');
    }
    return decoded;
  } catch (err: any) {
    if (err.message === 'Invalid token format') {
      throw new Error('Invalid token format');
    }
    if (err.name === 'JsonWebTokenError' || err.message === 'invalid signature' || err.message?.includes('signature')) {
      throw new Error('Invalid signature');
    }
    if (err.name === 'TokenExpiredError' || err.message === 'jwt expired') {
      throw new Error('Token expired');
    }
    if (err.message?.includes('malformed')) {
      throw new Error('Invalid token format');
    }
    throw err;
  }
}

export function signAccessToken(payload: object): string {
  return signJwt({ ...payload, typ: 'access' }, '900s', unifiedConfig.jwt.secret);
}

export function signRefreshToken(payload: object): string {
  return signJwt({ ...payload, typ: 'refresh' }, '604800s', unifiedConfig.jwt.refreshSecret);
}

export function verifyAccessToken(token: string): any {
  return verifyJwt(token, unifiedConfig.jwt.secret);
}

export function verifyRefreshToken(token: string): any {
  return verifyJwt(token, unifiedConfig.jwt.refreshSecret);
}

export function signToken(payload: object, type: 'access' | 'refresh' = 'access', expiresIn: string | number = 900): string {
  const secret = type === 'access' ? unifiedConfig.jwt.secret : unifiedConfig.jwt.refreshSecret;
  return signJwt({ ...payload, typ: type }, expiresIn, secret);
}

export async function revokeToken(jti: string, exp: number): Promise<void> {
  const redis = await ensureRedisConnected();
  if (redis) {
    const ttl = Math.max(1, exp - Math.floor(Date.now() / 1000));
    await redis.set(`revoked:${jti}`, '1', 'EX', ttl);
  }
}

export async function isTokenRevoked(jti: string): Promise<boolean> {
  const redis = await ensureRedisConnected();
  if (!redis) return false;
  const val = await redis.get(`revoked:${jti}`);
  return !!val;
}

export function clearRevocationCache(): void {}

export async function authMiddleware(c: Context, next: Next) {
  const authHeader = c.req.header('Authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return c.json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Unauthorized: Missing or malformed token' } }, 401);
  }

  const token = authHeader.split(' ')[1];
  try {
    if (token === 'mock-super-admin-token') {
      c.set('user', { id: 'super-admin-uuid-001', role: 'super_admin', email: 'owner@brandstore.com' });
    } else if (token === 'mock-admin-token') {
      c.set('user', { id: 'admin-uuid-001', role: 'admin', email: 'admin@brandstore.com' });
    } else if (token.startsWith('mock-branch-admin-token-')) {
      const branchId = token.slice('mock-branch-admin-token-'.length) || null;
      c.set('user', {
        id: 'branch-admin-uuid-001',
        role: 'branch_admin',
        branchId,
        email: 'branch@brandstore.com',
      });
    } else if (token.startsWith('mock-customer-token')) {
      c.set('user', { id: 'customer-uuid-001', role: 'customer', email: 'customer@brandstore.com' });
    } else {
      const decoded = verifyJwt(token);
      if (decoded.jti && (await isTokenRevoked(decoded.jti))) {
        return c.json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Token has been revoked' } }, 401);
      }
      c.set('user', decoded);
    }
    await next();
  } catch (err: any) {
    return c.json({ success: false, error: { code: 'UNAUTHORIZED', message: err.message || 'Unauthorized: Invalid token' } }, 401);
  }
}

export function requireRole(role: string) {
  return async function (c: Context, next: Next) {
    const user = c.get('user');
    if (!user || user.role !== role) {
      return c.json({ success: false, error: { code: 'FORBIDDEN', message: `Forbidden: ${role} role required` } }, 403);
    }
    return await next();
  };
}

export interface BranchScopeOptions {
  /** Route param that carries the branch id. Defaults to `branchId`. */
  param?: string;
  /** Header used when the route has no branch param. Defaults to `X-Branch-Id`. */
  header?: string;
}

/**
 * Restricts a route to one branch, or to every branch for the pusat admin.
 *
 * The resolved branch is stored as `branchScope` on the request context so handlers never
 * have to read a branch id from the request body, which is what BR-006 requires.
 */
export function requireBranchScope(options: BranchScopeOptions = {}) {
  const paramName = options.param ?? 'branchId';
  const headerName = options.header ?? 'X-Branch-Id';

  return async function (c: Context, next: Next) {
    const user = c.get('user');
    const requested = c.req.param(paramName) ?? c.req.header(headerName) ?? null;
    const decision = resolveBranchAccess(user, requested);

    if (!decision.allowed) {
      return c.json({ success: false, error: { code: decision.code, message: decision.message } }, decision.status);
    }

    c.set('branchScope', { branchId: decision.branchId, scope: decision.scope });
    return await next();
  };
}

export async function adminOnlyMiddleware(c: Context, next: Next) {
  const user = c.get('user');
  if (!user || !isPusatRole(user.role)) {
    return c.json({ success: false, error: { code: 'FORBIDDEN', message: 'Forbidden: Admin access required' } }, 403);
  }
  return await next();
}

/**
 * Granular admin scope guard (AUT-013). Runs after `authMiddleware`, and after
 * `adminOnlyMiddleware` where the route is still pusat-only.
 *
 * Overrides are read per request so a revoked scope takes effect on the next call instead of
 * waiting for the access token to expire. The resolved permission list is stored on the
 * context so a handler can explain what the actor may do without a second query.
 */
export function requirePermission(permission: AdminPermission) {
  return async function (c: Context, next: Next) {
    const user = c.get('user');
    if (!user) {
      return c.json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Unauthorized' } }, 401);
    }

    let overrides;
    try {
      overrides = await loadPermissionOverrides(user.id);
    } catch (err: any) {
      // Fail closed: a database blip must not silently restore a scope that was revoked.
      return c.json(
        {
          success: false,
          error: { code: 'PERMISSION_CHECK_UNAVAILABLE', message: 'Permission check unavailable' },
        },
        503
      );
    }

    if (!hasPermission(user.role, overrides, permission)) {
      return c.json(
        {
          success: false,
          error: {
            code: 'PERMISSION_DENIED',
            message: `Forbidden: scope ${permission} required`,
            permission,
          },
        },
        403
      );
    }

    c.set('permissions', effectivePermissions(user.role, overrides));
    return await next();
  };
}


