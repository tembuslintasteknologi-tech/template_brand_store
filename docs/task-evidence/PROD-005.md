# PROD-005: Trusted proxy untuk IP klien dan Redis nyata untuk rate limit serta sesi

Status: COMPLETE (lokal; konfigurasi `TRUST_PROXY` produksi dan verifikasi staging tetap gate owner)
Tanggal: 2026-12-31

## Ringkasan

- `clientIp` di `brand-store-app/src/middleware/security.ts` kini mengambil IP koneksi langsung dari server Bun (`requestIP`). Header `x-forwarded-for`, `cf-connecting-ip`, dan `x-real-ip` hanya dipakai bila alamat koneksi ada di `TRUST_PROXY` (daftar IP/CIDR dipisah koma; kosong berarti tidak memercayai header apa pun; `*` hanya untuk development/test). Di belakang proxy tepercaya, rantai `x-forwarded-for` dibaca dari kanan ke kiri melewati proxy tepercaya sehingga entri palsu di sisi kiri diabaikan.
- `rateLimiterMiddleware` di `brand-store-app/src/middleware/rateLimiter.ts` memakai `clientIp(c)`, bukan lagi header `X-Forwarded-For` mentah. Allowlist admin dan rate limiter kini memakai sumber IP yang sama.
- `brand-store-app/src/config/redis.ts` memakai `ioredis` nyata saat `REDIS_URL` diisi dan hanya memakai `ioredis-mock` saat `REDIS_URL` kosong. `productionGuard` menolak `NODE_ENV=production` tanpa `REDIS_URL`. `redisPing()` mengembalikan boolean dan `false` saat Redis tidak bisa dihubungi, sehingga `/health` mencerminkan Redis sebenarnya.
- Tes deterministik: `src/tests/setup-env.mjs` dipasang lewat script `npm test` dan mengosongkan `REDIS_URL` agar suite selalu memakai mock dan tidak menyentuh Redis milik developer. Tanpa ini, siklus koneksi ioredis nyata membuat proses tes menggantung dan tes bergantung pada Redis eksternal.
- Ditemukan saat pengerjaan: PROD-004 sebelumnya menjalankan smoke dan k6 dengan `ioredis-mock` karena `src/config/redis.ts` selalu mengimpor `ioredis-mock`. PROD-005 mengulang smoke dan k6 dengan Redis container nyata. Hasil tetap lulus: smoke default 50/50, extended 61/61, k6 smoke 750/750 check dengan p95 52.54ms (sebelumnya 19.45ms dengan mock), `http_req_failed` 0.00%, `business_failures` 0.00%.
- Batas yang tidak diklaim: nilai `TRUST_PROXY` untuk reverse proxy produksi belum diisi owner dan belum diverifikasi di staging. k6 `load` 10.000 VU dan webhook provider asli tetap gate owner.

## Cross-Layer Impact Map

| Surface | Decision | State | Evidence / Reason |
|---|---|---|---|
| Database | NO_IMPACT | - | Tidak ada perubahan skema atau migrasi. Live proof memakai 23 migrasi lama di PostgreSQL 17 sementara `brand_store_smoke` yang dihapus setelah verifikasi. |
| Backend / API | MUST_CHANGE | VERIFIED | `src/middleware/security.ts`, `src/middleware/rateLimiter.ts`, `src/config/redis.ts`, `src/config/productionGuard.ts` diubah. `npx tsc --noEmit` exit 0, `npm run lint` 0 error/27 warning, `npm test` 965 pass/0 fail, prettier lulus. |
| Admin console | NO_IMPACT | - | Tidak ada perubahan kode, kontrak API, atau tampilan console. Perilaku 401/403 admin tidak berubah; hanya sumber IP yang diperketat di backend. |
| Scripts / ops tooling | MUST_CHANGE | VERIFIED | `scripts/smoke-test.mjs` mencatat kebutuhan `TRUST_PROXY=127.0.0.1` untuk lokal; `loadtest/README.md` menjelaskan `TRUST_PROXY` untuk lokal dan staging. Smoke dan k6 dijalankan ulang dengan `TRUST_PROXY=127.0.0.1` dan Redis nyata. |
| Config / env | MUST_CHANGE | VERIFIED | `.env.example` menambah `TRUST_PROXY` dan penjelasan `REDIS_URL`; `productionGuard` mewajibkan `REDIS_URL` di production; unit test guard diperbarui. |
| Security / privacy | MUST_CHANGE | VERIFIED | Unit test spoofing header, rantai proxy, wildcard, dan `requestIP` lulus. Live API tanpa `TRUST_PROXY`: 101 request dengan `X-Forwarded-For` berputar menghasilkan 100 kali 200 dan 1 kali 429 (semua masuk bucket IP nyata), akses admin dengan header palsu ditolak 403 `IP_NOT_ALLOWED`. Dengan `TRUST_PROXY=127.0.0.1` dan allowlist `10.0.0.0/8`: header `10.0.0.5` lolos allowlist (401 tanpa token), header `203.0.113.9` ditolak 403. |
| Tests | MUST_CHANGE | VERIFIED | `src/tests/security.test.ts` menambah 4 test; `src/tests/authTokenSecurity.test.ts` menambah assertion `REDIS_URL`; `npm test` 965 pass/80 suite. `src/tests/setup-env.mjs` memastikan suite tidak memakai Redis nyata. |
| Docs / contracts | MUST_CHANGE | VERIFIED | `brand-store-app/docs/OPERATIONS.md`, `docs/task-evidence/PROD-005.md`, `docs/task-evidence/PROD-004.md` (koreksi), `docs/PRODUCTION-READINESS.md`, `TASK-CHECKLIST.md`, `brand-store-app/VERIFY-LOG.md`, catatan vault PROD-005. |
| Events / queues / webhooks | NO_IMPACT | - | Tidak ada perubahan kode webhook atau queue. Smoke extended mengulang webhook pembayaran dan logistik bertanda tangan dan lulus 61/61. |
| Observability | NO_IMPACT | - | Tidak ada perubahan metrik, log, atau tracing. Perubahan perilaku `/health` untuk Redis tercakup di Backend / API dan diverifikasi live `redis: up` dengan Redis nyata. |
| Notifications | NO_IMPACT | - | Tidak ada perubahan pengiriman notifikasi dan tidak ada kode terkait yang tersentuh. |
| Reports / analytics | NO_IMPACT | - | Tidak ada perubahan laporan atau analitik. |
| Mobile / Android / iOS | NO_IMPACT | - | Tidak ada target mobile di repository ini; hanya `brand-store-app` dan `admin-console`. |

change_type: BEHAVIORAL

backward_compatibility: Klien langsung tanpa header forwarding tidak terpengaruh. Deployment di belakang reverse proxy harus mengisi `TRUST_PROXY` dengan IP/CIDR proxy; tanpa itu rate limit dan allowlist admin memakai IP koneksi proxy. Deployment dengan `REDIS_URL` kini benar-benar memakai Redis nyata dan `/health` melaporkan `redis: down` bila Redis tidak dapat dihubungi; productionGuard menolak startup production tanpa `REDIS_URL`.

rollout_order: (1) pastikan Redis produksi hidup dan `REDIS_URL` terisi, (2) isi `TRUST_PROXY` dengan IP/CIDR reverse proxy/load balancer dan pastikan proxy menimpa atau menormalkan `X-Forwarded-For`, (3) deploy API, (4) cek `/health` `redis: up`, (5) jalankan smoke default dan k6 smoke di staging dengan `TRUST_PROXY` yang benar.

## Claims

| Claim | Label | Source |
|---|---|---|
| `clientIp` mengabaikan header forwarding dari remote yang tidak ada di `TRUST_PROXY` | VERIFIED | `resolveClientIp` test di `src/tests/security.test.ts`; live admin spoof 403 `IP_NOT_ALLOWED` tanpa `TRUST_PROXY` |
| Rantai proxy tepercaya memilih alamat tidak tepercaya paling kanan | VERIFIED | Test `uses the rightmost untrusted address from a trusted proxy chain` lulus |
| Rate limiter tidak bisa dilewati dengan memutar `X-Forwarded-For` | VERIFIED | Live API tanpa `TRUST_PROXY`: 101 request dengan header berputar menghasilkan `{"200":100,"429":1}` |
| Dengan `TRUST_PROXY=127.0.0.1`, allowlist admin membaca IP dari header | VERIFIED | Live: `x-forwarded-for: 10.0.0.5` dengan allowlist `10.0.0.0/8` lolos allowlist (401 tanpa token); `203.0.113.9` ditolak 403 `IP_NOT_ALLOWED` |
| Redis nyata dipakai saat `REDIS_URL` diisi | VERIFIED | Live smoke extended dengan Redis container port 56379 menulis 80 key `ratelimit:*` (contoh `ratelimit:auth:10.0.0.73`, `ratelimit:api:10.0.0.56`, `ratelimit:api:10.0.0.23`); `/health` `redis: up` |
| Redis mock hanya dipakai saat `REDIS_URL` kosong | VERIFIED | `src/config/redis.ts`; `npm test` dengan `src/tests/setup-env.mjs` lulus 965 test tanpa koneksi Redis |
| `productionGuard` menolak production tanpa `REDIS_URL` | VERIFIED | Test `production config guard` di `src/tests/authTokenSecurity.test.ts` lulus |
| Smoke default 50/50 dan extended 61/61 lulus dengan Redis nyata | VERIFIED | Output `node scripts/smoke-test.mjs` 2026-12-31 di API port 3187 dengan `TRUST_PROXY=127.0.0.1` |
| k6 smoke 10 VU 30 detik lulus ambang dengan Redis nyata | VERIFIED | `k6 run -e BASE_URL=http://127.0.0.1:3187 loadtest/k6-smoke.js`: 750/750 check, p95 52.54ms, `http_req_failed` 0.00%, `business_failures` 0.00%, 450 request, 150 iterasi |
| Angka k6 PROD-004 (p95 19.45ms) memakai Redis mock | VERIFIED | Ditemukan `src/config/redis.ts` lama selalu mengimpor `ioredis-mock`; dikoreksi di bagian ini dan di `PROD-004.md` |
| `TRUST_PROXY` produksi menunjuk proxy nyata dan proxy menimpa `X-Forwarded-For` | UNKNOWN | Perlu konfigurasi dan verifikasi di server staging/production milik owner |
| k6 load 10.000 VU dan webhook provider asli | NOT_RUN | Tetap gate owner (host staging terpisah dan kredensial provider) |
| Versi dan klausul OWASP ASVS terbaru | UNVERIFIED | Tidak ada verifikasi daring pada sesi ini |

## Verifikasi

Lingkungan live: PostgreSQL 17 sementara `127.0.0.1:55433` database `brand_store_smoke` (23 migrasi, seed admin, super_admin, katalog demo), Redis container `127.0.0.1:56379`, S3Mock `127.0.0.1:59000` bucket `brand-store`, API `bun run src/index.ts` port 3187. Kunci dan secret hanya nilai uji di environment proses, tidak dicatat.

```powershell
cd brand-store-app
npx tsc --noEmit
# tsc_exit=0
npm run lint
# 27 problems (0 errors, 27 warnings), lint_exit=0
npm test
# tests 965, suites 80, pass 965, fail 0, test_exit=0
npx prettier --check --end-of-line auto src/middleware/security.ts src/middleware/rateLimiter.ts src/config/redis.ts src/config/productionGuard.ts src/tests/security.test.ts src/tests/authTokenSecurity.test.ts src/tests/setup-env.mjs scripts/smoke-test.mjs package.json
# All matched files use Prettier code style! prettier_exit=0

# API dengan TRUST_PROXY=127.0.0.1 dan Redis nyata 127.0.0.1:56379
GET http://127.0.0.1:3187/health
# {"success":true,"data":{"status":"ok","service":"brand-store-api","version":"2.0.0","uptimeSeconds":5,"checks":{"database":"up","redis":"up","storage":"up"}}}

$env:API_BASE='http://127.0.0.1:3187'
node scripts/smoke-test.mjs
# summary: 50/50 checks passed
# smoke_default_exit=0

$env:SMOKE_EXTENDED='1'
$env:SMOKE_STUB_PORT='59100'
node scripts/smoke-test.mjs
# summary: 61/61 checks passed
# smoke_exit=0

# Key Redis nyata setelah smoke extended
docker exec tembus-smoke-redis-prod5 redis-cli KEYS 'ratelimit:*'
# redis_ratelimit_keys=80 sample=ratelimit:auth:10.0.0.73 ratelimit:api:10.0.0.56 ratelimit:api:10.0.0.23

# k6 smoke dengan Redis nyata dan TRUST_PROXY=127.0.0.1
k6 run -e BASE_URL=http://127.0.0.1:3187 loadtest/k6-smoke.js
# checks_total: 750, checks_succeeded: 100.00% 750 out of 750
# business_failures: 0.00% 0 out of 450
# http_req_duration: avg=21.39ms min=2.88ms med=16.45ms max=201.16ms p(90)=40.91ms p(95)=52.54ms
# http_req_failed: 0.00% 0 out of 450, http_reqs: 450, iterations: 150
# k6_exit=0

# API tanpa TRUST_PROXY, allowlist admin 10.0.0.0/8, Redis di-flush
# 101 request GET /api/v1/products?limit=1 dengan header x-forwarded-for berputar 203.0.113.x
# spoof_rotating_xff_statuses={"200":100,"429":1}
# GET /api/v1/admin/dashboard dengan x-forwarded-for: 10.0.0.5
# admin_spoof_xff_no_trust_status=403 body={"success":false,"error":{"code":"IP_NOT_ALLOWED",...}}

# API dengan TRUST_PROXY=127.0.0.1, allowlist admin 10.0.0.0/8
# GET /api/v1/admin/dashboard dengan x-forwarded-for: 10.0.0.5
# admin_allowed_ip_unauth_status=401
# GET /api/v1/admin/dashboard dengan x-forwarded-for: 203.0.113.9
# admin_disallowed_ip_status=403 body={"success":false,"error":{"code":"IP_NOT_ALLOWED","message":"This IP address is not allowed to access admin endpoints",...}}
```

Pembersihan: proses API dihentikan, PostgreSQL sementara dihentikan, container `tembus-smoke-redis-prod5` dan `tembus-smoke-s3-prod5` dihapus, direktori sementara dihapus; port 3187, 55433, 56379, 59000, dan 59100 bebas.

## Tindak lanjut untuk owner

- Isi `TRUST_PROXY` produksi dengan IP/CIDR reverse proxy atau load balancer dan pastikan proxy menimpa atau menormalkan `X-Forwarded-For` dari klien. Tanpa nilai ini API mengabaikan header forwarding (aman dari spoofing, tetapi semua klien di belakang proxy berbagi IP proxy).
- Pastikan `REDIS_URL` produksi menunjuk Redis yang hidup dan bisa diakses API; `productionGuard` menolak startup production tanpa `REDIS_URL`.
- Jalankan ulang smoke default dan k6 smoke di staging dengan `TRUST_PROXY` staging, lalu jalankan k6 `load` 10.000 VU di host terpisah.
- Verifikasi webhook Midtrans, Xendit, dan Tembus asli di staging memakai kredensial owner.
