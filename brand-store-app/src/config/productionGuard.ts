/**
 * Tolak start produksi dengan konfigurasi keamanan yang masih default.
 * Nilai fallback di unifiedConfig hanya untuk development; produksi wajib mengisi secret asli.
 */

// Nilai fallback unifiedConfig dan placeholder .env.example tidak boleh lolos ke produksi.
const INSECURE_JWT_SECRETS = new Set([
  'super-secret-brand-store-key-change-in-production',
  'super_secret_jwt_key_change_in_production',
]);
const INSECURE_REFRESH_SECRETS = new Set([
  'super-secret-refresh-key',
  'super_secret_refresh_key_change_in_production',
]);

export function productionConfigIssues(env: Record<string, string | undefined>): string[] {
  if ((env.NODE_ENV ?? 'development') !== 'production') return [];

  const issues: string[] = [];
  const jwt = env.JWT_SECRET ?? '';
  const refresh = env.JWT_REFRESH_SECRET ?? '';
  if (!jwt || INSECURE_JWT_SECRETS.has(jwt) || jwt.length < 32) {
    issues.push('JWT_SECRET wajib diisi dengan nilai acak minimal 32 karakter');
  }
  if (!refresh || INSECURE_REFRESH_SECRETS.has(refresh) || refresh.length < 32) {
    issues.push('JWT_REFRESH_SECRET wajib diisi dengan nilai acak minimal 32 karakter');
  }
  if (jwt && refresh && jwt === refresh) {
    issues.push('JWT_SECRET dan JWT_REFRESH_SECRET harus berbeda');
  }

  const totpKey = env.TOTP_ENCRYPTION_KEY ?? '';
  if (totpKey.length < 32) {
    issues.push('TOTP_ENCRYPTION_KEY wajib diisi (minimal 32 byte / 64 hex)');
  }

  const cors = (env.CORS_ORIGIN ?? '').trim();
  if (!cors || cors === '*') {
    issues.push('CORS_ORIGIN wajib diisi origin console yang eksplisit, bukan *');
  }

  if (!(env.REDIS_URL ?? '').trim()) {
    issues.push('REDIS_URL wajib diisi di production agar rate limit dan sesi memakai Redis nyata');
  }

  return issues;
}

export function assertProductionConfig(
  env: Record<string, string | undefined> = process.env
): void {
  const issues = productionConfigIssues(env);
  if (issues.length > 0) {
    throw new Error(`Konfigurasi produksi belum aman:\n- ${issues.join('\n- ')}`);
  }
}
