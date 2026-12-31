# PROD-002: Pengerasan autentikasi, rotasi refresh token, dan guard konfigurasi produksi

Status: COMPLETE (lokal, live DB/API, dan browser terverifikasi; kredensial provider nyata tetap gate rilis milik owner)
Tanggal: 2026-12-31

## Ringkasan

- Token mock lama (`mock-admin-token`, `mock-super-admin-token`, dan variannya) dihapus total dari `authMiddleware`; hanya JWT bertanda tangan dengan `typ === 'access'` dan `sub` valid yang diterima.
- Login memakai `issueTokenPair` (access 900 detik, refresh 604800 detik), lockout 5 percobaan gagal dengan HTTP 429 `ACCOUNT_LOCKED` + `Retry-After`, dan menolak akun nonaktif dengan HTTP 403 `ACCOUNT_INACTIVE`.
- `POST /api/v1/auth/refresh` merotasi refresh token sekali pakai (Redis `SET NX`), menolak replay 401, dan memeriksa akun masih aktif sebelum menerbitkan pasangan token baru.
- `POST /api/v1/auth/logout` mencabut access dan refresh token; token yang sudah dicabut ditolak 401.
- `productionGuard` menolak start produksi bila `JWT_SECRET`/`JWT_REFRESH_SECRET` kosong, default, placeholder `.env.example`, kurang dari 32 karakter, atau sama; `TOTP_ENCRYPTION_KEY` kurang dari 32 karakter; `CORS_ORIGIN` kosong atau `*`.
- Admin console menyimpan `refreshToken`, melakukan refresh single-flight saat menerima 401 lalu mengulang request sekali, dan memanggil `/auth/logout` saat keluar.
- Seluruh test yang memakai bearer token mock dimigrasikan ke helper `src/tests/helpers/authTokens.ts` yang menandatangani JWT asli.

## Cross-Layer Impact Map

| Surface | Decision | State | Evidence / Reason |
|---|---|---|---|
| Database | NO_IMPACT | - | Tidak ada perubahan skema. Verifikasi live memakai 23 migrasi yang sudah ada di PostgreSQL 17 port 55433 database `brand_store_prod001`; login, refresh, logout, lockout, dan audit log berjalan di tabel yang ada. |
| Backend / API | MUST_CHANGE | VERIFIED | `middleware/auth.ts`, `routes/auth.ts`, `services/tokenService.ts`, `config/productionGuard.ts`, `index.ts`. `npx tsc --noEmit` exit 0, `npm run lint` 0 error, `npm test` 961 pass/0 fail. Live API 32/32 check lulus. |
| Admin console | MUST_CHANGE | VERIFIED | `src/types/api.ts`, `src/lib/session.ts`, `src/lib/http.ts`, `src/auth/AuthProvider.tsx`, `tests/http.test.ts`. `npm run typecheck`, `npm run lint`, `npm test` 44 pass, `npm run build` exit 0. Browser live: login admin, halaman Akun cabang menampilkan akun buatan API, Analitik cabang, refresh otomatis setelah token localStorage dirusak (1 request `/auth/refresh`, token pulih), logout membersihkan sesi, super_admin membuka Payment gateway dengan secret redacted, admin dan branch_admin ditolak di halaman Payment gateway, branch_admin hanya melihat menu cabang. |
| Config / env | MUST_CHANGE | VERIFIED | `.env.example` menandai placeholder JWT ditolak productionGuard; `productionConfigIssues` diuji untuk placeholder `.env.example`. Live `NODE_ENV=production bun run src/index.ts` dengan `.env` placeholder keluar exit 1 dan menyebut JWT_SECRET, JWT_REFRESH_SECRET, TOTP_ENCRYPTION_KEY, CORS_ORIGIN. |
| Security / privacy | MUST_CHANGE | VERIFIED | Token mock dan token tanpa `typ` ditolak 401; refresh token ditolak sebagai bearer access; token yang ditandatangani secret lain dan token kedaluwarsa ditolak; replay refresh 401; logout mencabut access dan refresh; secret gateway tetap terenkripsi di DB (query `settings`: `has_plaintext=f`, `has_encrypted=t`). |
| Docs / contracts | MUST_CHANGE | VERIFIED | `docs/PRODUCTION-READINESS.md`, `docs/task-evidence/PROD-002.md`, `TASK-CHECKLIST.md`, `brand-store-app/VERIFY-LOG.md`, catatan vault PROD-002. |
| Tests | MUST_CHANGE | VERIFIED | Baru `src/tests/authTokenSecurity.test.ts` (token palsu, tipe token, rotasi/replay, logout, signature asing, kedaluwarsa, production guard); helper `src/tests/helpers/authTokens.ts`; migrasi 7 file test lama; console test refresh 401. |
| Events / queues / webhooks | NO_IMPACT | - | Route webhook publik tidak memakai `authMiddleware`; live `POST /api/v1/payments/webhooks/midtrans` dengan signature palsu tetap 401. Tidak ada payload event atau antrean yang berubah. |
| Notifications | NO_IMPACT | - | Tidak ada template, trigger, atau deep link notifikasi yang berubah pada task ini. |
| Reports / analytics | NO_IMPACT | - | Kontrak laporan tidak berubah; live `GET /api/v1/admin/analytics/branches` untuk admin tetap 200 dan branch_admin tetap 403. |
| Observability | NO_IMPACT | - | Tidak ada metrik atau dashboard baru; production guard gagal cepat saat startup dengan pesan error, dan audit log gateway/akun cabang tetap tercatat (query `admin_logs`: `payment.gateway_update` 1, `branch_account.create` 1, `branch_account.update` 2). |
| Mobile / Android / iOS | NO_IMPACT | - | Tidak ada target mobile di repository ini; pencarian direktori hanya menemukan `brand-store-app` dan `admin-console`. |

change_type: BREAKING
backward_compatibility: Token mock hanya ada di test/development dan sekarang ditolak; semua test sudah dimigrasikan ke JWT bertanda tangan. Klien nyata yang login lewat `/auth/login` tetap menerima field lama (`token`, `user`) dan field baru aditif (`refreshToken`, `tokenType`, `expiresIn`, `refreshExpiresIn`). Console lama tetap bisa login tetapi tidak bisa refresh; console baru menyimpan dan merotasi refresh token.
rollout_order: deploy backend dan console bersama; pastikan semua klien memakai login nyata (bukan token mock); isi `JWT_SECRET`, `JWT_REFRESH_SECRET`, `TOTP_ENCRYPTION_KEY`, `CORS_ORIGIN` produksi sebelum start dengan `NODE_ENV=production`.

## Claims

| Claim | Label | Source |
|---|---|---|
| Token mock lama ditolak 401 | VERIFIED | `authTokenSecurity.test.ts` dan live check `legacy mock token rejected 401` |
| Login mengembalikan JWT asli dengan TTL 900/604800 detik | VERIFIED | Live check `admin login returns signed token pair with 900s access TTL` |
| Refresh token sekali pakai dan replay ditolak | VERIFIED | `authTokenSecurity.test.ts`, `tokenService.test.ts`, live check replay 401 |
| Logout mencabut access dan refresh token | VERIFIED | Live check access 401 dan refresh 401 setelah logout |
| Lockout 5 percobaan gagal mengembalikan 429 + Retry-After | VERIFIED | Live check `account locked after 5 failed logins (429 + Retry-After)` |
| Akun suspended ditolak 403 ACCOUNT_INACTIVE | VERIFIED | Live check suspend lalu login 403 |
| Guard produksi menolak secret placeholder/default dan CORS `*` | VERIFIED | `authTokenSecurity.test.ts` dan live `NODE_ENV=production` exit 1 |
| Secret gateway tidak tersimpan plaintext dan tidak dikembalikan | VERIFIED | Live check redaksi response dan query `settings` `has_plaintext=f`, `has_encrypted=t` |
| Backend 961 test lulus | VERIFIED | `npm test` 961 pass, 0 fail pada 2026-12-31 |
| Console 44 test lulus, build lulus | VERIFIED | `npm test` 44 pass, 0 fail; `npm run build` exit 0 |
| Browser live login, refresh, logout, role guard, halaman gateway/akun/analitik berfungsi | VERIFIED | Browser session 2026-12-31 pada `http://127.0.0.1:5173` dengan proxy ke API 3187 |
| Storage S3Mock hidup pada sesi ini | NOT_RUN | `/health` melaporkan `database: up`, `redis: up`, `storage: down` karena S3Mock tidak dijalankan; verifikasi storage CAT-004 tetap bukti terpisah 2026-12-19 |
| Webhook Midtrans/Xendit asli di staging | UNKNOWN | Butuh kredensial dan akses staging milik owner |
| Versi/klausul OWASP ASVS terbaru | UNVERIFIED | Tidak ada verifikasi daring pada sesi ini; prinsip sesi/token dan fail-fast dipakai |

## Verifikasi live

Lingkungan: PostgreSQL 17 sementara `127.0.0.1:55433` database `brand_store_prod001` (23 migrasi, seed admin dan super_admin), API `bun run src/index.ts` port 3187, console Vite port 5173 dengan `VITE_PROXY_TARGET=http://127.0.0.1:3187`.

```text
node live-check.mjs
PASS health 200 and database up
PASS admin login returns signed token pair with 900s access TTL
PASS super_admin login works
PASS legacy mock token rejected 401
PASS customer register 201
PASS customer login returns token pair
PASS customer blocked from admin dashboard 403
PASS admin cannot read payment gateway config 403
PASS super_admin can read redacted payment gateway config
PASS super_admin can save payment gateway config and response is redacted
PASS saved gateway secret never returned in plaintext
PASS admin can list branches
PASS admin creates branch_admin account with branch binding
PASS admin lists branch accounts including created one
PASS admin suspends branch account
PASS suspended account login rejected 403 ACCOUNT_INACTIVE
PASS admin reactivates branch account
PASS branch_admin login carries branchId
PASS branch_admin can open branch dashboard
PASS branch_admin blocked from payment gateway 403
PASS branch_admin blocked from branch account management 403
PASS branch_admin blocked from cross-branch analytics 403
PASS admin reads cross-branch analytics
PASS midtrans webhook rejects forged signature 401
PASS refresh rotates to new token pair
PASS replayed refresh token rejected 401
PASS rotated access token authenticates
PASS logout succeeds
PASS access token revoked after logout 401
PASS refresh token revoked after logout 401
PASS account locked after 5 failed logins (429 + Retry-After)
PASS super_admin refresh rotation works

summary: 32/32 checks passed
```

Query database:

```text
settings payment.gateways: has_plaintext=f, has_encrypted=t, hint=****9315
admin_logs: branch_account.create=1, branch_account.update=2, payment.gateway_update=1
```

Production guard:

```text
NODE_ENV=production bun run src/index.ts
exit 1
error: Konfigurasi produksi belum aman:
- JWT_SECRET wajib diisi dengan nilai acak minimal 32 karakter
- JWT_REFRESH_SECRET wajib diisi dengan nilai acak minimal 32 karakter
- TOTP_ENCRYPTION_KEY wajib diisi (minimal 32 byte / 64 hex)
- CORS_ORIGIN wajib diisi origin console yang eksplisit, bukan *
```

Browser:

```text
http://127.0.0.1:5173/login -> login admin@tembus.test -> /dashboard
/branch-accounts -> akun Admin Cabang Live CBG-BDG tampil
/branch-analytics -> laporan 3 cabang tampil
token localStorage dirusak -> reload -> 1 request /auth/refresh -> token kembali 3 bagian, halaman tetap tampil
Akun -> Keluar dari console -> /login, localStorage session null
login owner@tembus.test -> nav Payment gateway muncul -> /payment-gateway menampilkan Server key tersimpan (****9315)
login admin@tembus.test -> /payment-gateway menampilkan AKSES DITOLAK
login branch_admin -> nav hanya Rencana ongkir dan Performa cabang, /payment-gateway AKSES DITOLAK, /subsidy menampilkan empty state
```

## Skills, domain, standar

- `skills_used`: `browser` (verifikasi live console), `ponytail` (perubahan minimum tanpa dependensi baru). Antislop aktif `during` secara global; task ini tidak mengubah styling visual.
- `standards_applied`: prinsip OWASP ASVS untuk autentikasi/sesi (token bertanda tangan, rotasi refresh, pencabutan sesi, lockout, fail-fast secret produksi), UU PDP/UU ITE mengacu pada gap analysis repo `brand-store-app/docs/COMPLIANCE-UU-ITE-PDP.md`. Verifikasi versi daring tidak dilakukan.
- `standards_unverified`: versi dan klausul spesifik OWASP ASVS terbaru.
- `domain_assumptions`: NONE.

## Follow-up untuk owner

- Isi `JWT_SECRET`, `JWT_REFRESH_SECRET` (nilai acak berbeda minimal 32 karakter), `TOTP_ENCRYPTION_KEY` (64 hex), dan `CORS_ORIGIN` origin console produksi sebelum start dengan `NODE_ENV=production`.
- Verifikasi webhook Midtrans/Xendit dengan kredensial asli di staging.
- Jalankan S3Mock/MinIO saat verifikasi `/health` penuh; sesi ini hanya membuktikan database dan Redis hidup.
