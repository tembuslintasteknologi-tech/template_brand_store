import { db } from '../../db/index.js';
import { storeLocations, users } from '../../db/schema.js';
import { and, asc, count, eq } from 'drizzle-orm';
import argon2 from 'argon2';
import { z } from 'zod';
import { recordAdminAction } from './auditLog.js';
import { AdminUserError } from './users.js';
import { validatePasswordStrength } from '../auth/adminPasswordPolicy.js';

export const BRANCH_ADMIN_ACCOUNT_ROLE = 'branch_admin';

export const createBranchAccountSchema = z.object({
  email: z.string().trim().email(),
  fullName: z.string().trim().min(2).max(120),
  password: z.string().min(12).max(200),
  branchId: z.string().uuid(),
  phone: z.string().trim().max(40).optional(),
});

export const updateBranchAccountSchema = z.object({
  fullName: z.string().trim().min(2).max(120).optional(),
  branchId: z.string().uuid().optional(),
  status: z.enum(['active', 'suspended']).optional(),
  password: z.string().min(12).max(200).optional(),
});

export type CreateBranchAccountInput = z.infer<typeof createBranchAccountSchema>;
export type UpdateBranchAccountInput = z.infer<typeof updateBranchAccountSchema>;

export interface ListBranchAccountsOptions {
  branchId?: string;
  status?: string;
  limit?: number;
  offset?: number;
}

const SAFE_FIELDS = {
  id: users.id,
  email: users.email,
  fullName: users.fullName,
  phone: users.phone,
  status: users.status,
  branchId: users.branchId,
  createdAt: users.createdAt,
  branchName: storeLocations.name,
  branchCode: storeLocations.code,
};

export async function listBranchAccounts(options: ListBranchAccountsOptions = {}) {
  const limit = Math.min(Math.max(options.limit ?? 50, 1), 100);
  const offset = Math.max(options.offset ?? 0, 0);

  const conditions = [eq(users.role, BRANCH_ADMIN_ACCOUNT_ROLE)];
  if (options.branchId) conditions.push(eq(users.branchId, options.branchId as any));
  if (options.status) conditions.push(eq(users.status, options.status));

  const accounts = await db
    .select(SAFE_FIELDS)
    .from(users)
    .leftJoin(storeLocations, eq(users.branchId, storeLocations.id))
    .where(and(...conditions))
    .orderBy(asc(users.fullName))
    .limit(limit)
    .offset(offset);

  const [totalRow] = await db
    .select({ total: count(users.id) })
    .from(users)
    .where(and(...conditions));

  return { accounts, total: Number(totalRow?.total ?? 0), limit, offset };
}

function parseOrThrow<T>(schema: z.ZodType<T>, input: unknown, label: string): T {
  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    throw new AdminUserError(
      `${label} tidak valid: ${parsed.error.issues
        .map((issue) => `${issue.path.join('.') || 'body'}: ${issue.message}`)
        .join('; ')}`,
      400
    );
  }
  return parsed.data;
}

async function assertBranchExists(branchId: string) {
  const [branch] = await db
    .select({ id: storeLocations.id, code: storeLocations.code, name: storeLocations.name, isActive: storeLocations.isActive })
    .from(storeLocations)
    .where(eq(storeLocations.id, branchId as any))
    .limit(1);
  if (!branch) {
    throw new AdminUserError(`Cabang tidak ditemukan: ${branchId}`, 404);
  }
  if (branch.isActive === false) {
    throw new AdminUserError('Cabang tidak aktif', 400);
  }
  return branch;
}

export async function createBranchAccount(actorId: string, input: unknown) {
  const data = parseOrThrow(createBranchAccountSchema, input, 'Data akun cabang');
  const password = data.password;
  const strength = validatePasswordStrength(password, {
    email: data.email,
    fullName: data.fullName,
  });
  if (!strength.ok) {
    throw new AdminUserError(`Password belum memenuhi kebijakan: ${strength.issues.join('; ')}`, 400);
  }

  const branch = await assertBranchExists(data.branchId);

  const [existing] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, data.email))
    .limit(1);
  if (existing) {
    throw new AdminUserError('Email sudah terdaftar', 409);
  }

  const passwordHash = await argon2.hash(password);
  const [created] = await db
    .insert(users)
    .values({
      email: data.email,
      passwordHash,
      fullName: data.fullName,
      phone: data.phone ?? null,
      role: BRANCH_ADMIN_ACCOUNT_ROLE,
      status: 'active',
      branchId: data.branchId as any,
    })
    .returning({
      id: users.id,
      email: users.email,
      fullName: users.fullName,
      phone: users.phone,
      status: users.status,
      branchId: users.branchId,
      createdAt: users.createdAt,
    });

  await recordAdminAction({
    actorId,
    action: 'branch_account.create',
    targetType: 'user',
    targetId: created.id,
    metadata: { branchId: data.branchId },
  });

  return { ...created, branchName: branch.name, branchCode: branch.code };
}

export async function updateBranchAccount(actorId: string, userId: string, input: unknown) {
  const [target] = await db.select().from(users).where(eq(users.id, userId as any)).limit(1);
  if (!target) {
    throw new AdminUserError(`User not found: ${userId}`, 404);
  }
  if (target.role !== BRANCH_ADMIN_ACCOUNT_ROLE) {
    throw new AdminUserError('Hanya akun admin cabang yang bisa diubah lewat endpoint ini', 400);
  }

  const data = parseOrThrow(updateBranchAccountSchema, input, 'Perubahan akun cabang');
  const patch: Record<string, unknown> = {};

  if (data.fullName !== undefined) patch.fullName = data.fullName;
  if (data.status !== undefined) patch.status = data.status;
  if (data.branchId !== undefined) {
    await assertBranchExists(data.branchId);
    patch.branchId = data.branchId;
  }
  if (data.password !== undefined) {
    const strength = validatePasswordStrength(data.password, {
      email: target.email,
      fullName: data.fullName ?? target.fullName,
    });
    if (!strength.ok) {
      throw new AdminUserError(`Password belum memenuhi kebijakan: ${strength.issues.join('; ')}`, 400);
    }
    patch.passwordHash = await argon2.hash(data.password);
  }

  if (Object.keys(patch).length === 0) {
    throw new AdminUserError('Tidak ada perubahan yang dikirim', 400);
  }

  const [updated] = await db
    .update(users)
    .set({ ...patch, updatedAt: new Date() } as any)
    .where(eq(users.id, target.id))
    .returning({
      id: users.id,
      email: users.email,
      fullName: users.fullName,
      phone: users.phone,
      status: users.status,
      branchId: users.branchId,
      createdAt: users.createdAt,
    });

  await recordAdminAction({
    actorId,
    action: 'branch_account.update',
    targetType: 'user',
    targetId: target.id,
    metadata: {
      fields: Object.keys(patch).map((field) => (field === 'passwordHash' ? 'password' : field)),
      branchId: updated.branchId,
    },
  });

  const branch = updated.branchId
    ? (
        await db
          .select({ name: storeLocations.name, code: storeLocations.code })
          .from(storeLocations)
          .where(eq(storeLocations.id, updated.branchId))
          .limit(1)
      )[0] ?? null
    : null;

  return { ...updated, branchName: branch?.name ?? null, branchCode: branch?.code ?? null };
}
