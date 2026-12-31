import { randomUUID } from 'node:crypto';
import jwt from 'jsonwebtoken';
import { unifiedConfig } from '../config/unifiedConfig.js';
import { ensureRedisConnected } from '../config/redis.js';

export function generateToken(payload: object, expiresIn: string = unifiedConfig.jwt.expiresIn, type: 'access' | 'refresh' = 'access'): string {
  const pAny = payload as any;
  const sub = pAny.sub || pAny.id;
  const jti = pAny.jti || randomUUID();
  const secret = type === 'access' ? unifiedConfig.jwt.secret : unifiedConfig.jwt.refreshSecret;
  return jwt.sign({ ...pAny, sub, typ: type, jti }, secret, { expiresIn: expiresIn as any });
}

export function verifyToken(token: string, type: 'access' | 'refresh' = 'access'): any {
  const secret = type === 'access' ? unifiedConfig.jwt.secret : unifiedConfig.jwt.refreshSecret;
  return jwt.verify(token, secret);
}

export function issueTokenPair(payload: object) {
  return {
    tokenType: 'Bearer',
    expiresIn: 900,
    refreshExpiresIn: 604800,
    token: generateToken(payload, unifiedConfig.jwt.expiresIn, 'access'),
    refreshToken: generateToken(payload, unifiedConfig.jwt.refreshExpiresIn, 'refresh'),
  };
}

/**
 * Claim a refresh token's jti once. Returns false when another request already used it.
 * Redis SET NX makes rotation replay-safe under concurrent requests.
 */
export async function consumeRefreshToken(jti: string, exp?: number): Promise<boolean> {
  const redis = await ensureRedisConnected();
  const ttl = Math.max(1, (exp ?? Math.floor(Date.now() / 1000) + 604800) - Math.floor(Date.now() / 1000));
  const result = await redis.set(`revoked:${jti}`, '1', 'EX', ttl, 'NX');
  return result === 'OK' || result === true || result === 1;
}

export async function rotateTokenPair(refreshToken: string) {
  const decoded = verifyToken(refreshToken, 'refresh');
  if (decoded.typ !== 'refresh' || !decoded.sub) {
    throw new Error('Invalid refresh token');
  }
  if (decoded.jti && !(await consumeRefreshToken(decoded.jti, decoded.exp))) {
    throw new Error('Token has already been used (reuse detected)');
  }
  delete (decoded as any).iat;
  delete (decoded as any).exp;
  delete (decoded as any).typ;
  delete (decoded as any).jti;
  const pair = issueTokenPair(decoded);
  return {
    pair,
    user: decoded,
  };
}

export async function revokeSession(token?: string, refreshToken?: string): Promise<void> {
  const redis = await ensureRedisConnected();
  if (!redis) return;
  if (token) {
    try {
      const decoded = verifyToken(token, 'access');
      if (decoded.jti) {
        await redis.set(`revoked:${decoded.jti}`, '1', 'EX', 900);
      }
    } catch {
      // Token akses sudah kedaluwarsa atau rusak: tidak ada jti yang bisa dicabut,
      // dan logout tetap harus sukses dari sisi pemanggil.
    }
  }
  if (refreshToken) {
    try {
      const decoded = verifyToken(refreshToken, 'refresh');
      if (decoded.jti) {
        await redis.set(`revoked:${decoded.jti}`, '1', 'EX', 604800);
      }
    } catch {
      // Refresh token sudah kedaluwarsa atau rusak: pencabutan best-effort,
      // bukan alasan untuk menggagalkan logout.
    }
  }
}

