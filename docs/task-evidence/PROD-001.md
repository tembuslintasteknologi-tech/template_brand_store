# PROD-001: Peran produksi, payment gateway, akun cabang, analitik cabang

Status: PARTIAL (kode, unit test, live DB/API, dan browser selesai 2026-12-31; tersisa verifikasi webhook provider nyata di staging yang butuh kredensial owner)
Tanggal: 2026-12-30, diperbarui 2026-12-31

## Ringkasan

- `super_admin` (owner) memegang konfigurasi payment gateway lewat endpoint khusus dan halaman console.
- `admin` (pusat) mengelola akun `branch_admin` lewat `/admin/branch-accounts` dan halaman console.
- Analitik per cabang tersedia lewat laporan yang sudah ada dan halaman console baru.
- Webhook pembayaran tidak lagi menerima signature mock, nominal harus cocok, dan `manual_bank` menolak webhook publik.
- Aturan kerja, bukti, standar, multi-party verification, team mode, dan batas konteks ditambahkan ke `AGENTS.md`.

## Cross-Layer Impact Map

| Surface | Decision | State | Evidence / Reason |
|---|---|---|---|
| Database | NO_IMPACT | - | Tidak ada perubahan skema. `settings` key `payment.gateways` dan kolom `users.role` varchar sudah ada; role baru tidak butuh migrasi. |
| Backend / API | MUST_CHANGE | VERIFIED | `types/hono.d.ts`, `services/branch/branchScope.ts`, `middleware/auth.ts`, `services/auth/permissions.ts`, `routes/auth.ts`, `services/auth/totpService.ts`, `routes/paymentGateway.ts`, `services/payment/gatewayConfig.ts`, `services/payment/paymentManager.ts`, `routes/payments.ts`, `services/config/settings.ts`, `services/admin/branchAccounts.ts`, `routes/branches.ts`, `services/admin/users.ts`. `npx tsc --noEmit` exit 0, `npm run lint` 0 error, `npm test` 948 lulus (2026-12-30) dan 961 lulus (2026-12-31 setelah PROD-002). Live API 32/32 check lulus di PostgreSQL 55433 dan Redis mock. |
| Admin console | MUST_CHANGE | VERIFIED | `lib/permissions.ts`, `auth/AuthProvider.tsx`, `features/permissions/api.ts`, `types/api.ts`, `app/Root.tsx`, halaman dan API baru. `npm run typecheck`, `npm run lint`, `npm test` 44 lulus (setelah PROD-002), `npm run build` exit 0. Verifikasi browser nyata 2026-12-31: login admin, halaman Akun cabang menampilkan akun buatan API, Analitik cabang, super_admin membuka Payment gateway redacted, admin dan branch_admin ditolak. |
| Config / env | MUST_CHANGE | VERIFIED | `.env.example` dan `db/seed.ts` untuk `SUPER_ADMIN_EMAIL`, `SUPER_ADMIN_PASSWORD`, `TOTP_ENCRYPTION_KEY`. |
| Security / privacy | MUST_CHANGE | VERIFIED | Secret gateway dienkripsi `secretBox` AES-256-GCM, response redacted, kunci `payment.gateways` ditolak endpoint settings generik, webhook diperketat, akses role dijaga. Unit test `paymentGateway.test.ts` dan `payment.test.ts`. |
| Docs / contracts | MUST_CHANGE | VERIFIED | `docs/PRODUCTION-READINESS.md`, `AGENTS.md`, `TASK-CHECKLIST.md`, `brand-store-app/VERIFY-LOG.md`. |
| Tests | MUST_CHANGE | VERIFIED | `src/tests/paymentGateway.test.ts` baru, tambahan test di `adminPermissions.test.ts`, `branchScope.test.ts`, `payment.test.ts`, `admin-console/tests/permissions.test.ts`, `render.test.tsx`. |
| Observability | NO_IMPACT | - | Audit log memakai `recordAdminAction` yang sudah ada (`payment.gateway_update`, `branch_account.create`, `branch_account.update`). Tidak ada metrik atau dashboard baru. |
| Notifications | NO_IMPACT | - | Tidak ada template, trigger, atau deep link notifikasi baru di permintaan ini. |
| Reports / analytics | NO_IMPACT | - | Laporan `branchAnalyticsReport` tidak diubah; console hanya membaca endpoint `/admin/analytics/branches` yang sudah ada. |

change_type: BEHAVIORAL
backward_compatibility: role `admin` dan `branch_admin` tetap bekerja; `super_admin` adalah role baru. Endpoint `GET /admin/payment-gateway` dan `/admin/branch-accounts` mengembalikan 403 untuk role yang tidak berhak. Webhook tanpa signature kini ditolak; gateway yang memakai kredensial asli tetap memverifikasi signature seperti sebelumnya.
rollout_order: isi env `TOTP_ENCRYPTION_KEY` dan `SUPER_ADMIN_*` -> migrasi/seed -> simpan kredensial gateway sebagai `super_admin` -> buat akun cabang sebagai `admin` -> verifikasi webhook staging.

## Claims

| Claim | Label | Source |
|---|---|---|
| Backend typecheck lulus | VERIFIED | `npx tsc --noEmit` exit 0 pada 2026-12-30 |
| Backend lint 0 error, 27 warning | VERIFIED | `npm run lint` exit 0 pada 2026-12-30 |
| Backend 948 test lulus | VERIFIED | `npm test` 948 pass, 0 fail pada 2026-12-30 |
| Console typecheck, lint, build lulus | VERIFIED | `npm run typecheck`, `npm run lint`, `npm run build` exit 0 |
| Console 42 test lulus | VERIFIED | `npm test` 42 pass, 0 fail |
| Verifikasi live DB dan browser | VERIFIED | 2026-12-31: PostgreSQL 17 sementara port 55433, API port 3187, console Vite 5173; 32/32 check live lulus dan alur browser admin/super_admin/branch_admin lulus. Rincian di `docs/task-evidence/PROD-002.md` |
| Verifikasi webhook provider nyata di staging | UNKNOWN | Butuh kredensial Midtrans/Xendit asli dan akses staging milik owner |
| `super_admin` tidak bisa diberikan oleh `admin` | VERIFIED | `routes/admin.ts`, `services/admin/users.ts`, unit test permission |
| Secret gateway tidak dikembalikan ke klien | VERIFIED | `paymentGateway.test.ts` memeriksa JSON redacted tanpa nilai secret; live check 2026-12-31 memastikan response dan `GET` ulang tidak memuat secret, query DB `has_plaintext=f`, `has_encrypted=t` |
| Gateway Midtrans/Xendit asli dapat menerima webhook | UNKNOWN | Perlu verifikasi provider di staging dengan kredensial asli |
