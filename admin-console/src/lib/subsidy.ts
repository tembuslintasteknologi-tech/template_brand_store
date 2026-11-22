import type { MarkupInput, SubsidyMode, SubsidyPlan, SubsidyRecommendation } from '../types/subsidy';
import { SUBSIDY_MODES } from '../types/subsidy';

export const MODE_LABELS: Record<SubsidyMode, string> = {
  absorb_on_target: 'Serap di produk target',
  cross_subsidy: 'Cross-subsidy antar produk',
  manual: 'Markup manual',
};

export const MODE_HINTS: Record<SubsidyMode, string> = {
  absorb_on_target:
    'Ongkir gratis ditutup hanya dari kenaikan harga produk yang digratiskan. Paling sederhana, tetapi produk itu terlihat lebih mahal.',
  cross_subsidy:
    'Ongkir gratis ditutup dari beberapa produk yang paling sering dibeli bersama target. Harga target tetap.',
  manual:
    'Anda memilih sendiri produk dan persentase markup. Cocok saat analisis otomatis belum mewakili rencana Anda.',
};

export const VERDICT_LABELS = {
  profitable: 'Profit',
  break_even: 'Impas',
  loss: 'Rugi',
} as const;

export function verdictTone(verdict: string): 'good' | 'neutral' | 'bad' {
  if (verdict === 'profitable') return 'good';
  if (verdict === 'loss') return 'bad';
  return 'neutral';
}

export function modeLabel(mode: string): string {
  return MODE_LABELS[mode as SubsidyMode] ?? mode;
}

export function isSubsidyMode(value: unknown): value is SubsidyMode {
  return typeof value === 'string' && (SUBSIDY_MODES as readonly string[]).includes(value);
}

/**
 * Reads a number the way an Indonesian operator types it:
 * `1.500.000` is one and a half million, `12,5` is twelve and a half.
 * Returns null when the text cannot be read, so the caller can show a field error instead of
 * silently sending 0.
 */
export function parseAmountInput(raw: string): number | null {
  const text = raw.trim().replace(/^rp\.?\s*/i, '').replace(/\s+/g, '');
  if (text === '') return null;
  if (!/^-?[\d.,]+$/.test(text)) return null;

  const negative = text.startsWith('-');
  const body = negative ? text.slice(1) : text;
  if (body === '' || !/\d/.test(body)) return null;

  const hasDot = body.includes('.');
  const hasComma = body.includes(',');
  let normalised: string;

  if (hasDot && hasComma) {
    normalised = body.replace(/\./g, '').replace(',', '.');
  } else if (hasComma) {
    normalised = body.replace(',', '.');
  } else if (hasDot) {
    // Dots in groups of three are thousand separators; anything else is treated as a decimal dot.
    normalised = /^\d{1,3}(\.\d{3})+$/.test(body) ? body.replace(/\./g, '') : body;
  } else {
    normalised = body;
  }

  const value = Number(normalised);
  if (!Number.isFinite(value)) return null;
  return negative ? -value : value;
}

export interface PlanFormState {
  name: string;
  targetProductId: string;
  targetProductLabel: string;
  mode: SubsidyMode;
  shippingCost: string;
  maxMarkupPercent: string;
  days: number;
  manualMarkups: Array<{ productId: string; productLabel: string; markupPercent: string }>;
  isActive: boolean;
}

export function emptyPlanForm(): PlanFormState {
  return {
    name: '',
    targetProductId: '',
    targetProductLabel: '',
    mode: 'cross_subsidy',
    shippingCost: '',
    maxMarkupPercent: '15',
    days: 30,
    manualMarkups: [],
    isActive: true,
  };
}

export function formFromPlan(plan: SubsidyPlan): PlanFormState {
  return {
    name: plan.name,
    targetProductId: plan.targetProductId,
    targetProductLabel: plan.targetProductTitle ?? plan.targetProductId,
    mode: plan.mode,
    shippingCost: String(plan.shippingCost),
    maxMarkupPercent: String(plan.maxMarkupPercent),
    days: 30,
    manualMarkups: plan.appliedMarkups.map((markup) => ({
      productId: markup.productId,
      productLabel: markup.productId,
      markupPercent: String(markup.markupPercent),
    })),
    isActive: plan.isActive,
  };
}

export interface PlanPayload {
  name: string;
  targetProductId: string;
  mode: SubsidyMode;
  shippingCost: number;
  maxMarkupPercent: number;
  appliedMarkups: MarkupInput[];
  isActive: boolean;
}

export interface ValidationResult {
  errors: Record<string, string>;
  payload: PlanPayload | null;
}

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function validatePlanForm(form: PlanFormState): ValidationResult {
  const errors: Record<string, string> = {};

  const name = form.name.trim();
  if (name.length < 3) errors.name = 'Nama rencana minimal 3 karakter.';
  if (name.length > 120) errors.name = 'Nama rencana maksimal 120 karakter.';

  if (!UUID_PATTERN.test(form.targetProductId)) {
    errors.targetProductId = 'Pilih produk target dari daftar.';
  }

  if (!isSubsidyMode(form.mode)) {
    errors.mode = 'Pilih salah satu mode subsidi.';
  }

  const shippingCost = parseAmountInput(form.shippingCost);
  if (shippingCost === null) errors.shippingCost = 'Isi biaya ongkir, misalnya 18000.';
  else if (shippingCost < 0) errors.shippingCost = 'Biaya ongkir tidak boleh negatif.';
  else if (shippingCost > 100_000_000) errors.shippingCost = 'Biaya ongkir maksimal Rp 100 juta.';

  const maxMarkup = parseAmountInput(form.maxMarkupPercent);
  if (maxMarkup === null) errors.maxMarkupPercent = 'Isi plafon markup dalam persen.';
  else if (maxMarkup < 0 || maxMarkup > 100) errors.maxMarkupPercent = 'Plafon markup 0 sampai 100 persen.';

  const markups: MarkupInput[] = [];
  if (form.mode === 'manual') {
    if (form.manualMarkups.length === 0) {
      errors.manualMarkups = 'Mode manual butuh minimal satu produk donor.';
    }
    form.manualMarkups.forEach((row, index) => {
      if (!UUID_PATTERN.test(row.productId)) {
        errors[`manualMarkups.${index}.productId`] = 'Pilih produk donor dari daftar.';
      }
      const percent = parseAmountInput(row.markupPercent);
      if (percent === null || percent < 0 || percent > 100) {
        errors[`manualMarkups.${index}.markupPercent`] = 'Markup 0 sampai 100 persen.';
        return;
      }
      markups.push({ productId: row.productId, markupPercent: Math.round(percent * 100) / 100 });
    });
  }

  const valid =
    Object.keys(errors).length === 0 &&
    shippingCost !== null &&
    maxMarkup !== null &&
    isSubsidyMode(form.mode);

  return {
    errors,
    payload: valid
      ? {
          name,
          targetProductId: form.targetProductId,
          mode: form.mode,
          shippingCost: Math.round(shippingCost * 100) / 100,
          maxMarkupPercent: Math.round(maxMarkup * 100) / 100,
          appliedMarkups: markups,
          isActive: form.isActive,
        }
      : null,
  };
}

export function recommendationRequest(form: PlanFormState): Record<string, unknown> | null {
  const targetProductId = UUID_PATTERN.test(form.targetProductId) ? form.targetProductId : null;
  if (!targetProductId || !isSubsidyMode(form.mode)) return null;
  const shippingCost = parseAmountInput(form.shippingCost);
  if (shippingCost === null || shippingCost < 0 || shippingCost > 100_000_000) return null;
  const maxMarkupPercent = parseAmountInput(form.maxMarkupPercent);
  if (maxMarkupPercent === null || maxMarkupPercent < 0 || maxMarkupPercent > 100) return null;

  const manualMarkups = form.manualMarkups
    .map((row) => ({
      productId: row.productId,
      markupPercent: parseAmountInput(row.markupPercent),
    }))
    .filter(
      (row): row is { productId: string; markupPercent: number } =>
        UUID_PATTERN.test(row.productId) &&
        row.markupPercent !== null &&
        row.markupPercent >= 0 &&
        row.markupPercent <= 100
    );

  return {
    targetProductId,
    mode: form.mode,
    shippingCost,
    maxMarkupPercent,
    days: form.days,
    manualMarkups: form.mode === 'manual' ? manualMarkups : [],
  };
}

export function markupsFromRecommendation(
  recommendation: SubsidyRecommendation
): Array<{ productId: string; productLabel: string; markupPercent: string }> {
  return recommendation.donors
    .filter((donor) => donor.markupPercent > 0)
    .map((donor) => ({
      productId: donor.productId,
      productLabel: donor.title,
      markupPercent: String(donor.markupPercent),
    }));
}

export function recoveryHeadline(recommendation: SubsidyRecommendation): string {
  const recovered = recommendation.expectedRecovery;
  const shipping = recommendation.shippingCost;
  if (shipping <= 0) return 'Biaya ongkir belum diisi, jadi belum ada yang perlu ditutup.';
  if (recommendation.verdict === 'profitable') {
    return `Markup menutup ongkir dan menyisakan ${formatDelta(recommendation.netAmount)}.`;
  }
  if (recommendation.verdict === 'break_even') {
    return 'Markup diperkirakan pas menutup biaya ongkir.';
  }
  return `Markup baru menutup ${formatDelta(recovered)} dari ${formatDelta(shipping)}.`;
}

function formatDelta(value: number): string {
  const formatted = new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Math.abs(value));
  return value < 0 ? `kurang ${formatted}` : formatted;
}
