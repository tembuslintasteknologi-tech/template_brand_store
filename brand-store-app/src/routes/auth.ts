import { Hono } from 'hono';
import { db } from '../db/index.js';
import { users } from '../db/schema.js';
import { eq } from 'drizzle-orm';
import argon2 from 'argon2';
import { registerSchema, loginSchema } from '../validators/schemas.js';
import { fail } from '../utils/response.js';
import { authMiddleware } from '../middleware/auth.js';
import { unifiedConfig } from '../config/unifiedConfig.js';
import { clearFailures, getLockState, recordFailure } from '../services/loginGuard.js';
import { issueTokenPair, revokeSession, rotateTokenPair } from '../services/tokenService.js';
import {
  TotpServiceError,
  confirmEnrollment,
  disableTotp,
  findUserForChallenge,
  getTotpStatus,
  requiresSecondFactor,
  signTotpChallenge,
  startEnrollment,
  verifyTotpChallenge,
  verifyUserCode,
  TOTP_CHALLENGE_TTL_SECONDS,
} from '../services/auth/totpService.js';
import {
  requiresPasswordChange,
  validatePasswordStrength,
} from '../services/auth/adminPasswordPolicy.js';

export const authRoutes = new Hono();

authRoutes.post('/register', async (c) => {
  try {
    const body = await c.req.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return fail(c, 'VALIDATION_ERROR', 'Validation failed', 400, parsed.error.issues);
    }

    const { email, password, fullName, phone } = parsed.data;

    const existing = await db.select().from(users).where(eq(users.email, email)).limit(1);
    if (existing.length > 0) {
      return c.json({ success: false, error: 'Email already registered' }, 400);
    }

    const passwordHash = await argon2.hash(password);

    const [newUser] = await db
      .insert(users)
      .values({
        email,
        passwordHash,
        fullName,
        phone,
        role: 'customer',
      })
      .returning({
        id: users.id,
        email: users.email,
        fullName: users.fullName,
        role: users.role,
        createdAt: users.createdAt,
      });

    return c.json({ success: true, data: newUser }, 201);
  } catch (err: any) {
    return c.json({ success: false, error: err.message }, 500);
  }
});

authRoutes.post('/login', async (c) => {
  try {
    const body = await c.req.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return fail(c, 'VALIDATION_ERROR', 'Validation failed', 400, parsed.error.issues);
    }

    const { email, password } = parsed.data;

    const lock = await getLockState(email);
    if (lock.locked) {
      c.header('Retry-After', String(lock.retryAfterSeconds));
      return c.json(
        {
          success: false,
          error: { code: 'ACCOUNT_LOCKED', message: 'Terlalu banyak percobaan login. Coba lagi nanti.' },
        },
        429
      );
    }

    const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);
    const validPassword = user ? await argon2.verify(user.passwordHash, password) : false;
    if (!user || !validPassword) {
      await recordFailure(email);
      return c.json({ success: false, error: 'Invalid email or password' }, 401);
    }

    if (user.status !== 'active') {
      return c.json(
        { success: false, error: { code: 'ACCOUNT_INACTIVE', message: 'Akun tidak aktif' } },
        403
      );
    }

    await clearFailures(email);

    // Password seed yang masih default adalah kredensial publik. Login tetap jalan supaya
    // admin bisa masuk dan menggantinya, tetapi respons menandai kewajiban ganti password.
    const mustChangePassword = await requiresPasswordChange({
      role: user.role,
      passwordHash: user.passwordHash,
    });
    if (mustChangePassword) {
      c.header('x-password-change-required', 'true');
    }

    // Admin dengan 2FA aktif tidak langsung mendapat token sesi. Password yang benar hanya
    // menghasilkan challenge berumur pendek, dan sesi penuh baru terbit setelah kode
    // authenticator diverifikasi di POST /auth/2fa/verify.
    if (await requiresSecondFactor({ id: user.id, role: user.role })) {
      return c.json({
        success: true,
        data: {
          requires2fa: true,
          challengeToken: signTotpChallenge({
            id: user.id,
            email: user.email ?? undefined,
            role: user.role,
          }),
          expiresIn: TOTP_CHALLENGE_TTL_SECONDS,
          mustChangePassword,
        },
      });
    }

    const pair = issueTokenPair({
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
      branchId: user.branchId ?? null,
    });

    return c.json({
      success: true,
      data: {
        ...pair,
        mustChangePassword,
        user: {
          id: user.id,
          email: user.email,
          fullName: user.fullName,
          role: user.role,
          branchId: user.branchId ?? null,
          mustChangePassword,
        },
      },
    });
  } catch (err: any) {
    return c.json({ success: false, error: err.message }, 500);
  }
});

// ---------------------------------------------------------------------------
// Refresh dan logout sesi
// ---------------------------------------------------------------------------

authRoutes.post('/refresh', async (c) => {
  const body = await c.req.json().catch(() => ({}));
  const refreshToken = typeof body?.refreshToken === 'string' ? body.refreshToken : '';
  if (!refreshToken) {
    return fail(c, 'VALIDATION_ERROR', 'refreshToken wajib diisi', 400);
  }

  try {
    const rotated = await rotateTokenPair(refreshToken);
    const userId = String(rotated.user.sub ?? rotated.user.id ?? '');
    const [user] = userId
      ? await db.select().from(users).where(eq(users.id, userId)).limit(1)
      : [];
    if (!user || user.status !== 'active') {
      return fail(c, 'UNAUTHORIZED', 'Akun tidak aktif', 401);
    }

    const pair = issueTokenPair({
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
      branchId: user.branchId ?? null,
    });

    return c.json({
      success: true,
      data: {
        ...pair,
        user: {
          id: user.id,
          email: user.email,
          fullName: user.fullName,
          role: user.role,
          branchId: user.branchId ?? null,
        },
      },
    });
  } catch {
    return fail(c, 'UNAUTHORIZED', 'Refresh token tidak valid atau sudah dipakai', 401);
  }
});

authRoutes.post('/logout', async (c) => {
  const authorization = c.req.header('Authorization') ?? '';
  const accessToken = authorization.startsWith('Bearer ') ? authorization.slice(7) : undefined;
  const body = await c.req.json().catch(() => ({}));
  const refreshToken = typeof body?.refreshToken === 'string' ? body.refreshToken : undefined;
  await revokeSession(accessToken, refreshToken);
  return c.json({ success: true, data: { loggedOut: true } });
});

// ---------------------------------------------------------------------------
// Ganti password (SEC-009)
// ---------------------------------------------------------------------------

authRoutes.post('/change-password', authMiddleware, async (c) => {
  try {
    const actor = c.get('user') as { id?: string } | undefined;
    if (!actor?.id) {
      return fail(c, 'UNAUTHORIZED', 'Unauthorized', 401);
    }

    const body = await c.req.json().catch(() => ({}));
    const currentPassword = String(body?.currentPassword ?? '');
    const newPassword = String(body?.newPassword ?? '');

    if (!currentPassword || !newPassword) {
      return fail(c, 'VALIDATION_ERROR', 'currentPassword dan newPassword wajib diisi', 400, {
        fields: ['currentPassword', 'newPassword'],
      });
    }

    const [user] = await db.select().from(users).where(eq(users.id, actor.id)).limit(1);
    if (!user) {
      return fail(c, 'USER_NOT_FOUND', 'User tidak ditemukan', 404);
    }

    const validPassword = await argon2.verify(user.passwordHash, currentPassword);
    if (!validPassword) {
      return fail(c, 'INVALID_CREDENTIALS', 'Password saat ini salah', 401);
    }

    if (await argon2.verify(user.passwordHash, newPassword)) {
      return fail(c, 'PASSWORD_UNCHANGED', 'Password baru harus berbeda dari password lama', 400);
    }

    const strength = validatePasswordStrength(newPassword, {
      email: user.email,
      fullName: user.fullName,
    });
    if (!strength.ok) {
      return fail(
        c,
        'WEAK_PASSWORD',
        'Password baru belum memenuhi kebijakan',
        400,
        strength.issues
      );
    }

    const passwordHash = await argon2.hash(newPassword);
    await db
      .update(users)
      .set({ passwordHash, updatedAt: new Date() })
      .where(eq(users.id, user.id));

    return c.json({
      success: true,
      data: {
        id: user.id,
        email: user.email,
        mustChangePassword: false,
        changedAt: new Date().toISOString(),
      },
    });
  } catch (err: any) {
    return c.json({ success: false, error: err.message }, 500);
  }
});

// ---------------------------------------------------------------------------
// 2FA TOTP (AUT-012)
// ---------------------------------------------------------------------------

authRoutes.use('/2fa/*', authMiddleware);

function totpFail(c: any, err: any) {
  if (err instanceof TotpServiceError) {
    return c.json(
      { success: false, error: { code: err.code, message: err.message } },
      err.status as any
    );
  }
  return c.json(
    { success: false, error: { code: 'TOTP_ERROR', message: err?.message ?? '2FA gagal' } },
    500
  );
}

async function passwordHashFor(userId: string): Promise<string> {
  const [row] = await db
    .select({ passwordHash: users.passwordHash })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);
  return row?.passwordHash ?? '';
}

function actorOf(c: any): { id: string; email?: string; role?: string } {
  return c.get('user');
}

function assertStaff(user: { role?: string }) {
  if (user.role !== 'super_admin' && user.role !== 'admin' && user.role !== 'branch_admin') {
    throw new TotpServiceError(
      '2FA hanya berlaku untuk akun super admin, admin, dan admin cabang',
      403,
      'TOTP_FORBIDDEN'
    );
  }
}

// GET /api/v1/auth/2fa/status
authRoutes.get('/2fa/status', async (c) => {
  try {
    const user = actorOf(c);
    return c.json({ success: true, data: await getTotpStatus(user.id) });
  } catch (err: any) {
    return totpFail(c, err);
  }
});

// POST /api/v1/auth/2fa/enroll - keluarkan otpauth URI dan recovery codes sekali lihat
authRoutes.post('/2fa/enroll', async (c) => {
  try {
    const user = actorOf(c);
    assertStaff(user);

    const email = user.email ?? (await findUserForChallenge(user.id)).email;
    const enrollment = await startEnrollment({
      userId: user.id,
      email: String(email),
      issuer: unifiedConfig.brand.name,
    });

    return c.json(
      {
        success: true,
        data: {
          ...enrollment,
          // Recovery codes hanya dikembalikan di respons ini. Yang tersimpan di database hanya
          // hash-nya, jadi kalau pengguna kehilangan daftar ini, ia harus mendaftar ulang 2FA.
          notice: 'Simpan recovery codes sekarang. Daftar ini tidak bisa ditampilkan lagi.',
        },
      },
      201
    );
  } catch (err: any) {
    return totpFail(c, err);
  }
});

// POST /api/v1/auth/2fa/confirm - verifikasi kode pertama, 2FA baru aktif setelah ini
authRoutes.post('/2fa/confirm', async (c) => {
  try {
    const user = actorOf(c);
    assertStaff(user);
    const body = await c.req.json().catch(() => ({}));
    const status = await confirmEnrollment(user.id, body?.code);
    return c.json({ success: true, data: status });
  } catch (err: any) {
    return totpFail(c, err);
  }
});

// POST /api/v1/auth/2fa/verify - tukar challenge token plus kode menjadi sesi penuh
authRoutes.post('/2fa/verify', async (c) => {
  try {
    const body = await c.req.json().catch(() => ({}));
    if (!body?.challengeToken) {
      return c.json(
        {
          success: false,
          error: { code: 'TOTP_CHALLENGE_INVALID', message: 'challengeToken wajib diisi' },
        },
        400
      );
    }

    const challenge = verifyTotpChallenge(String(body.challengeToken));
    const user = await findUserForChallenge(challenge.userId);
    if (user.status !== 'active') {
      return c.json(
        { success: false, error: { code: 'ACCOUNT_INACTIVE', message: 'Akun tidak aktif' } },
        403
      );
    }
    const verification = await verifyUserCode(challenge.userId, body?.code);
    const mustChangePassword = await requiresPasswordChange({
      role: user.role,
      passwordHash: await passwordHashFor(user.id),
    });
    const pair = issueTokenPair({
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
      branchId: user.branchId ?? null,
    });

    return c.json({
      success: true,
      data: {
        ...pair,
        mustChangePassword,
        user: {
          id: user.id,
          email: user.email,
          fullName: user.fullName,
          role: user.role,
          branchId: user.branchId ?? null,
        },
        usedRecoveryCode: verification.usedRecoveryCode,
        recoveryCodesRemaining: verification.recoveryCodesRemaining,
      },
    });
  } catch (err: any) {
    return totpFail(c, err);
  }
});

// POST /api/v1/auth/2fa/disable - penurunan keamanan, tetap butuh kode valid
authRoutes.post('/2fa/disable', async (c) => {
  try {
    const user = actorOf(c);
    assertStaff(user);
    const body = await c.req.json().catch(() => ({}));
    const status = await disableTotp(user.id, body?.code);
    return c.json({ success: true, data: status });
  } catch (err: any) {
    return totpFail(c, err);
  }
});
