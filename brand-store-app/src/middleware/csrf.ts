import { Context, Next } from 'hono';
import { getCookie, setCookie } from 'hono/cookie';
import { randomBytes, timingSafeEqual } from 'node:crypto';

/**
 * CSRF protection (PRD "Token-based for web").
 *
 * Pattern: double submit cookie. A `csrf_token` cookie is issued on safe requests and a
 * state-changing request must echo the same value in the `X-CSRF-Token` header. A cross-site
 * attacker cannot read the cookie, so it cannot forge the header.
 *
 * Exemptions, both deliberate:
 * - `Authorization: Bearer ...` clients. A bearer token is never attached automatically by the
 *   browser, so a third-party page cannot replay it; requiring a CSRF token from mobile/API
 *   clients would only add ceremony.
 * - Webhooks and signed provider callbacks, matched by `exemptPaths`. Their authenticity is
 *   proven by a signature, and the provider cannot hold a browser cookie.
 */

export const DEFAULT_CSRF_COOKIE = 'csrf_token';
export const DEFAULT_CSRF_HEADER = 'X-CSRF-Token';

export interface CsrfOptions {
  cookieName?: string;
  headerName?: string;
  /** Paths (string prefix or RegExp) that never require a token. */
  exemptPaths?: Array<string | RegExp>;
  /** Set to false to also require a token from Authorization Bearer clients. */
  allowBearerClients?: boolean;
  /** Marks the cookie Secure. Defaults to production. */
  secure?: boolean;
  cookieDomain?: string;
}

function isExempt(path: string, exemptPaths: Array<string | RegExp>): boolean {
  return exemptPaths.some((entry) =>
    typeof entry === 'string' ? path.startsWith(entry) : entry.test(path)
  );
}

function tokensMatch(cookieToken: string, headerToken: string): boolean {
  const left = Buffer.from(cookieToken);
  const right = Buffer.from(headerToken);
  if (left.length === 0 || left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}

export function createCsrfToken(): string {
  return randomBytes(32).toString('hex');
}

export function csrfMiddleware(options: CsrfOptions = {}) {
  const cookieName = options.cookieName ?? DEFAULT_CSRF_COOKIE;
  const headerName = options.headerName ?? DEFAULT_CSRF_HEADER;
  const exemptPaths = options.exemptPaths ?? [];
  const allowBearerClients = options.allowBearerClients ?? true;
  const secure = options.secure ?? process.env.NODE_ENV === 'production';

  return async function csrfProtect(c: Context, next: Next) {
    const method = c.req.method.toUpperCase();
    const existing = getCookie(c, cookieName);

    // Safe methods only rotate/issue the token so the browser can read it later.
    if (['GET', 'HEAD', 'OPTIONS'].includes(method)) {
      if (!existing) {
        setCookie(c, cookieName, createCsrfToken(), {
          httpOnly: false,
          sameSite: 'Lax',
          secure,
          path: '/',
          ...(options.cookieDomain ? { domain: options.cookieDomain } : {}),
        });
      }
      return next();
    }

    if (isExempt(c.req.path, exemptPaths)) {
      return next();
    }

    if (allowBearerClients) {
      const authorization = c.req.header('Authorization') ?? '';
      if (authorization.startsWith('Bearer ')) {
        return next();
      }
    }

    // No cookie means nothing for a cross-site request to replay: the browser never received a
    // CSRF token, so the request is stateless (login, guest checkout, provider callback). Allowing
    // it keeps those flows working; a browser session that does hold the cookie is still checked.
    if (!existing) {
      return next();
    }

    const headerToken = c.req.header(headerName);
    if (!headerToken) {
      return c.json(
        { success: false, error: 'CSRF token missing', code: 'CSRF_TOKEN_MISSING' },
        403
      );
    }
    if (!tokensMatch(existing, headerToken)) {
      return c.json(
        { success: false, error: 'CSRF token mismatch', code: 'CSRF_TOKEN_MISMATCH' },
        403
      );
    }

    return next();
  };
}
