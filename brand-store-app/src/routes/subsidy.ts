/**
 * Free shipping cross subsidy routes (PRC-005).
 *
 * Branch side: the branch admin designs, previews, and accepts the plan for its own branch.
 * Super admin side: read-only monitoring, because the pusat admin monitors profit or loss and
 * does not approve a seller decision.
 *
 * The branch is always taken from `branchScope`, never from the body, so a branch admin cannot
 * configure another branch by editing the payload.
 */

import { Hono } from 'hono';
import {
  authMiddleware,
  adminOnlyMiddleware,
  requireBranchScope,
  requirePermission,
} from '../middleware/auth.js';
import { normalizeSubsidyMode, SubsidyError } from '../services/subsidy/subsidyEngine.js';
import {
  buildSubsidyRecommendation,
  createSubsidyPlan,
  deleteSubsidyPlan,
  listSubsidyPlans,
  subsidyMonitoringReport,
  updateSubsidyPlan,
} from '../services/subsidy/subsidyRepository.js';

function actorId(c: any): string {
  return (c.get('user') as { id: string }).id;
}

function scopedBranchId(c: any): string | null {
  const scope = c.get('branchScope') as { branchId: string | null } | undefined;
  return scope?.branchId ?? null;
}

function fail(c: any, err: any) {
  if (err instanceof SubsidyError) {
    return c.json(
      { success: false, error: { code: err.code, message: err.message } },
      err.status as any
    );
  }
  console.error('[subsidy]', err?.message ?? err);
  return c.json(
    {
      success: false,
      error: { code: 'SUBSIDY_FAILED', message: 'Gagal memproses rencana gratis ongkir' },
    },
    500
  );
}

function requireBranch(c: any): string | Response | null {
  const branchId = scopedBranchId(c);
  if (!branchId) {
    return c.json(
      {
        success: false,
        error: { code: 'BRANCH_REQUIRED', message: 'Pilih cabang lewat header X-Branch-Id' },
      },
      400
    );
  }
  return branchId;
}

export const subsidyBranchRoutes = new Hono();
subsidyBranchRoutes.use('*', authMiddleware, requireBranchScope());

// GET /api/v1/branch/subsidy/plans
subsidyBranchRoutes.get('/plans', requirePermission('subsidy.view'), async (c) => {
  try {
    const branchId = requireBranch(c);
    if (typeof branchId !== 'string') return branchId;
    const rows = await listSubsidyPlans(branchId);
    return c.json({ success: true, data: rows });
  } catch (err: any) {
    return fail(c, err);
  }
});

// POST /api/v1/branch/subsidy/plans/recommendation - preview only, nothing is stored
subsidyBranchRoutes.post('/plans/recommendation', requirePermission('subsidy.view'), async (c) => {
  try {
    const branchId = requireBranch(c);
    if (typeof branchId !== 'string') return branchId;

    const body = await c.req.json().catch(() => ({}));
    const mode = normalizeSubsidyMode(body?.mode);
    if (!mode) {
      return c.json(
        {
          success: false,
          error: {
            code: 'INVALID_MODE',
            message: 'Mode subsidi wajib diisi dengan nilai yang dikenal',
          },
        },
        400
      );
    }
    const shippingCost = Number(body?.shippingCost);
    if (!Number.isFinite(shippingCost) || shippingCost < 0) {
      return c.json(
        {
          success: false,
          error: { code: 'INVALID_SHIPPING_COST', message: 'Biaya ongkir wajib angka' },
        },
        400
      );
    }

    const manualMarkups = Array.isArray(body?.manualMarkups)
      ? body.manualMarkups
          .map((row: any) => ({
            productId: String(row?.productId ?? ''),
            markupPercent: Number(row?.markupPercent),
          }))
          .filter((row: any) => row.productId && Number.isFinite(row.markupPercent))
      : [];

    const recommendation = await buildSubsidyRecommendation({
      branchId,
      targetProductId: typeof body?.targetProductId === 'string' ? body.targetProductId : null,
      mode,
      shippingCost,
      maxMarkupPercent: body?.maxMarkupPercent == null ? null : Number(body.maxMarkupPercent),
      manualMarkups,
      days: body?.days == null ? undefined : Number(body.days),
    });

    return c.json({ success: true, data: recommendation });
  } catch (err: any) {
    return fail(c, err);
  }
});

// POST /api/v1/branch/subsidy/plans
subsidyBranchRoutes.post('/plans', requirePermission('subsidy.manage'), async (c) => {
  try {
    const branchId = requireBranch(c);
    if (typeof branchId !== 'string') return branchId;
    const body = await c.req.json().catch(() => ({}));
    const row = await createSubsidyPlan({ branchId, actorId: actorId(c), body });
    return c.json({ success: true, data: row }, 201);
  } catch (err: any) {
    return fail(c, err);
  }
});

// PATCH /api/v1/branch/subsidy/plans/:id
subsidyBranchRoutes.patch('/plans/:id', requirePermission('subsidy.manage'), async (c) => {
  try {
    const branchId = requireBranch(c);
    if (typeof branchId !== 'string') return branchId;
    const body = await c.req.json().catch(() => ({}));
    const row = await updateSubsidyPlan({
      branchId,
      planId: c.req.param('id') as string,
      actorId: actorId(c),
      body,
    });
    return c.json({ success: true, data: row });
  } catch (err: any) {
    return fail(c, err);
  }
});

// DELETE /api/v1/branch/subsidy/plans/:id
subsidyBranchRoutes.delete('/plans/:id', requirePermission('subsidy.manage'), async (c) => {
  try {
    const branchId = requireBranch(c);
    if (typeof branchId !== 'string') return branchId;
    const data = await deleteSubsidyPlan({
      branchId,
      planId: c.req.param('id') as string,
      actorId: actorId(c),
    });
    return c.json({ success: true, data });
  } catch (err: any) {
    return fail(c, err);
  }
});

// GET /api/v1/branch/subsidy/performance - the branch sees its own loss or profit
subsidyBranchRoutes.get('/performance', requirePermission('subsidy.view'), async (c) => {
  try {
    const branchId = requireBranch(c);
    if (typeof branchId !== 'string') return branchId;
    const { from, to } = c.req.query();
    const report = await subsidyMonitoringReport({ from, to });
    const data = report.branches.find((branch) => branch.branchId === branchId) ?? null;
    return c.json({
      success: true,
      data: {
        from: report.from,
        to: report.to,
        branch: data,
        totals: data
          ? {
              shippingAbsorbed: data.shippingAbsorbed,
              markupCollected: data.markupCollected,
              netAmount: data.netAmount,
              netPerOrder: data.netPerOrder,
              recoveryPercent: data.recoveryPercent,
              orderCount: data.orderCount,
              verdict: data.verdict,
            }
          : null,
      },
    });
  } catch (err: any) {
    return fail(c, err);
  }
});

/** Super admin monitoring. No approve endpoint exists on purpose. */
export const subsidyAdminRoutes = new Hono();
subsidyAdminRoutes.use('*', authMiddleware, adminOnlyMiddleware);

// GET /api/v1/admin/subsidy/monitoring
subsidyAdminRoutes.get('/subsidy/monitoring', requirePermission('subsidy.view'), async (c) => {
  try {
    const { from, to } = c.req.query();
    const report = await subsidyMonitoringReport({ from, to });
    return c.json({ success: true, data: report });
  } catch (err: any) {
    return fail(c, err);
  }
});
