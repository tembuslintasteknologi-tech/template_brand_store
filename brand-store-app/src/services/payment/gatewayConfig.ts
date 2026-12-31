import { z } from 'zod';
import { eq } from 'drizzle-orm';
import { db } from '../../db/index.js';
import { settings } from '../../db/schema.js';
import { unifiedConfig } from '../../config/unifiedConfig.js';
import { recordAdminAction } from '../admin/auditLog.js';
import { isSecretBoxConfigured, openSecret, sealSecret, TOTP_KEY_ENV } from '../auth/secretBox.js';
import { paymentManager, type RuntimeGatewayConfig } from './paymentManager.js';

export const PAYMENT_GATEWAY_SETTING_KEY = 'payment.gateways';
export const GATEWAY_NAMES = ['midtrans', 'xendit', 'manual_bank'] as const;
export type GatewayName = (typeof GATEWAY_NAMES)[number];

export class GatewayConfigError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(code: string, message: string, status = 400) {
    super(message);
    this.name = 'GatewayConfigError';
    this.code = code;
    this.status = status;
  }
}

export interface StoredGatewayConfig {
  activeGateway: GatewayName;
  midtrans: {
    isProduction: boolean;
    serverKeyEncrypted?: string;
    serverKeyHint?: string;
  };
  xendit: {
    apiKeyEncrypted?: string;
    apiKeyHint?: string;
  };
  updatedAt?: string;
  updatedBy?: string;
}

export interface RedactedGatewayConfig {
  activeGateway: GatewayName;
  midtrans: {
    isProduction: boolean;
    serverKeyConfigured: boolean;
    serverKeyHint: string | null;
  };
  xendit: {
    apiKeyConfigured: boolean;
    apiKeyHint: string | null;
  };
  secretsAvailable: boolean;
  providers: string[];
  updatedAt: string | null;
  updatedBy: string | null;
}

export const gatewayConfigUpdateSchema = z.object({
  activeGateway: z.enum(['midtrans', 'xendit', 'manual_bank']).optional(),
  midtrans: z
    .object({
      isProduction: z.boolean().optional(),
      serverKey: z.string().trim().min(8).max(500).nullable().optional(),
    })
    .optional(),
  xendit: z
    .object({
      apiKey: z.string().trim().min(8).max(500).nullable().optional(),
    })
    .optional(),
});

export type GatewayConfigUpdate = z.infer<typeof gatewayConfigUpdateSchema>;

export function defaultStoredGatewayConfig(): StoredGatewayConfig {
  return {
    activeGateway: 'midtrans',
    midtrans: { isProduction: unifiedConfig.midtrans.isProduction },
    xendit: {},
  };
}

export function parseStoredGatewayConfig(raw: unknown): StoredGatewayConfig {
  const base = defaultStoredGatewayConfig();
  if (!raw || typeof raw !== 'object') return base;

  const record = raw as Record<string, any>;
  const activeGateway = (GATEWAY_NAMES as readonly string[]).includes(record.activeGateway)
    ? (record.activeGateway as GatewayName)
    : base.activeGateway;
  const midtrans = record.midtrans && typeof record.midtrans === 'object' ? record.midtrans : {};
  const xendit = record.xendit && typeof record.xendit === 'object' ? record.xendit : {};

  return {
    activeGateway,
    midtrans: {
      isProduction: typeof midtrans.isProduction === 'boolean' ? midtrans.isProduction : base.midtrans.isProduction,
      serverKeyEncrypted: typeof midtrans.serverKeyEncrypted === 'string' ? midtrans.serverKeyEncrypted : undefined,
      serverKeyHint: typeof midtrans.serverKeyHint === 'string' ? midtrans.serverKeyHint : undefined,
    },
    xendit: {
      apiKeyEncrypted: typeof xendit.apiKeyEncrypted === 'string' ? xendit.apiKeyEncrypted : undefined,
      apiKeyHint: typeof xendit.apiKeyHint === 'string' ? xendit.apiKeyHint : undefined,
    },
    updatedAt: typeof record.updatedAt === 'string' ? record.updatedAt : undefined,
    updatedBy: typeof record.updatedBy === 'string' ? record.updatedBy : undefined,
  };
}

export function secretHint(secret: string): string {
  const trimmed = secret.trim();
  if (trimmed.length <= 4) return '****';
  return `****${trimmed.slice(-4)}`;
}

function envMidtransConfigured(): boolean {
  const key = unifiedConfig.midtrans.serverKey;
  return Boolean(key && key !== 'SB-Mid-server-key');
}

export function redactGatewayConfig(stored: StoredGatewayConfig): RedactedGatewayConfig {
  return {
    activeGateway: stored.activeGateway,
    midtrans: {
      isProduction: stored.midtrans.isProduction,
      serverKeyConfigured: Boolean(stored.midtrans.serverKeyEncrypted) || envMidtransConfigured(),
      serverKeyHint: stored.midtrans.serverKeyHint ?? null,
    },
    xendit: {
      apiKeyConfigured: Boolean(stored.xendit.apiKeyEncrypted),
      apiKeyHint: stored.xendit.apiKeyHint ?? null,
    },
    secretsAvailable: isSecretBoxConfigured(),
    providers: paymentManager.listProviders(),
    updatedAt: stored.updatedAt ?? null,
    updatedBy: stored.updatedBy ?? null,
  };
}

export function resolveRuntimeGatewayConfig(stored: StoredGatewayConfig): RuntimeGatewayConfig {
  let midtransServerKey = unifiedConfig.midtrans.serverKey;
  if (stored.midtrans.serverKeyEncrypted) {
    try {
      midtransServerKey = openSecret(stored.midtrans.serverKeyEncrypted);
    } catch {
      throw new GatewayConfigError(
        'SECRET_UNREADABLE',
        `Server key Midtrans tersimpan tidak bisa dibuka. Periksa ${TOTP_KEY_ENV} atau simpan ulang key.`,
        503
      );
    }
  }

  let xenditApiKey: string | undefined;
  if (stored.xendit.apiKeyEncrypted) {
    try {
      xenditApiKey = openSecret(stored.xendit.apiKeyEncrypted);
    } catch {
      throw new GatewayConfigError(
        'SECRET_UNREADABLE',
        `API key Xendit tersimpan tidak bisa dibuka. Periksa ${TOTP_KEY_ENV} atau simpan ulang key.`,
        503
      );
    }
  }

  return {
    activeGateway: stored.activeGateway,
    midtrans: {
      serverKey: midtransServerKey,
      isProduction: stored.midtrans.isProduction,
    },
    xendit: xenditApiKey ? { apiKey: xenditApiKey } : undefined,
  };
}

async function readSettingRow(): Promise<unknown> {
  const [row] = await db
    .select({ value: settings.value })
    .from(settings)
    .where(eq(settings.key, PAYMENT_GATEWAY_SETTING_KEY))
    .limit(1);
  return row?.value;
}

export async function loadStoredGatewayConfig(): Promise<StoredGatewayConfig> {
  return parseStoredGatewayConfig(await readSettingRow());
}

export async function getGatewayConfig(): Promise<RedactedGatewayConfig> {
  return redactGatewayConfig(await loadStoredGatewayConfig());
}

export function mergeGatewayConfig(
  current: StoredGatewayConfig,
  update: GatewayConfigUpdate,
  actorId: string,
  now: Date = new Date()
): StoredGatewayConfig {
  const next: StoredGatewayConfig = {
    activeGateway: update.activeGateway ?? current.activeGateway,
    midtrans: { ...current.midtrans },
    xendit: { ...current.xendit },
    updatedAt: now.toISOString(),
    updatedBy: actorId,
  };

  if (update.midtrans?.isProduction !== undefined) {
    next.midtrans.isProduction = update.midtrans.isProduction;
  }

  const midtransKey = update.midtrans?.serverKey;
  if (midtransKey === null) {
    next.midtrans.serverKeyEncrypted = undefined;
    next.midtrans.serverKeyHint = undefined;
  } else if (typeof midtransKey === 'string' && midtransKey.trim() !== '') {
    next.midtrans.serverKeyEncrypted = sealSecret(midtransKey.trim());
    next.midtrans.serverKeyHint = secretHint(midtransKey);
  }

  const xenditKey = update.xendit?.apiKey;
  if (xenditKey === null) {
    next.xendit.apiKeyEncrypted = undefined;
    next.xendit.apiKeyHint = undefined;
  } else if (typeof xenditKey === 'string' && xenditKey.trim() !== '') {
    next.xendit.apiKeyEncrypted = sealSecret(xenditKey.trim());
    next.xendit.apiKeyHint = secretHint(xenditKey);
  }

  return next;
}

export async function putGatewayConfig(
  actorId: string,
  input: unknown
): Promise<RedactedGatewayConfig> {
  const parsed = gatewayConfigUpdateSchema.safeParse(input);
  if (!parsed.success) {
    throw new GatewayConfigError(
      'INVALID_GATEWAY_CONFIG',
      `Konfigurasi gateway tidak valid: ${parsed.error.issues
        .map((issue) => `${issue.path.join('.') || 'body'}: ${issue.message}`)
        .join('; ')}`,
      400
    );
  }

  const current = await loadStoredGatewayConfig();
  const update = parsed.data;
  const needsSeal =
    typeof update.midtrans?.serverKey === 'string' ||
    typeof update.xendit?.apiKey === 'string';

  if (needsSeal && !isSecretBoxConfigured()) {
    throw new GatewayConfigError(
      'SECRET_KEY_MISSING',
      `${TOTP_KEY_ENV} belum diisi; secret gateway tidak bisa disimpan`,
      503
    );
  }

  let next: StoredGatewayConfig;
  try {
    next = mergeGatewayConfig(current, update, actorId);
  } catch (err: any) {
    throw new GatewayConfigError('SECRET_SEAL_FAILED', err?.message ?? 'Gagal mengenkripsi secret gateway', 500);
  }

  if (update.activeGateway === 'midtrans' && !next.midtrans.serverKeyEncrypted && !envMidtransConfigured()) {
    throw new GatewayConfigError(
      'MIDTRANS_KEY_REQUIRED',
      'Isi server key Midtrans sebelum mengaktifkan gateway ini',
      400
    );
  }
  if (update.activeGateway === 'xendit' && !next.xendit.apiKeyEncrypted) {
    throw new GatewayConfigError(
      'XENDIT_KEY_REQUIRED',
      'Isi API key Xendit sebelum mengaktifkan gateway ini',
      400
    );
  }

  // Resolve before writing so a broken ciphertext never replaces a working configuration.
  const runtime = resolveRuntimeGatewayConfig(next);

  await db
    .insert(settings)
    .values({ key: PAYMENT_GATEWAY_SETTING_KEY, value: next as any })
    .onConflictDoUpdate({
      target: settings.key,
      set: { value: next as any, updatedAt: new Date() },
    });

  paymentManager.applyRuntimeConfig(runtime);

  await recordAdminAction({
    actorId,
    action: 'payment.gateway_update',
    targetType: 'setting',
    targetId: PAYMENT_GATEWAY_SETTING_KEY,
    metadata: {
      activeGateway: next.activeGateway,
      midtrans: {
        isProduction: next.midtrans.isProduction,
        serverKeyChanged: update.midtrans?.serverKey !== undefined,
      },
      xendit: {
        apiKeyChanged: update.xendit?.apiKey !== undefined,
      },
    },
  });

  return redactGatewayConfig(next);
}

/** Applies the stored gateway config to the live manager. Safe to call when Postgres is absent. */
export async function applyStoredGatewayConfig(): Promise<void> {
  try {
    const stored = await loadStoredGatewayConfig();
    paymentManager.applyRuntimeConfig(resolveRuntimeGatewayConfig(stored));
  } catch (err: any) {
    console.warn('[payment] stored gateway config not applied:', err?.message ?? err);
  }
}
