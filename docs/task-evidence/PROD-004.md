# PROD-004: Smoke alur lengkap (cart, review, checkout, webhook, logistik) dan load test smoke lokal

Status: COMPLETE (lokal, memakai stub provider Tembus dan kunci pembayaran uji; gate owner tetap: webhook provider asli di staging, load test 10.000 VU di staging, normalisasi `X-Forwarded-For` di reverse proxy)
Tanggal: 2026-12-31

## Ringkasan

- `brand-store-app/scripts/smoke-flows.mjs` (baru) menambahkan alur live ke smoke test:
  - Cart persisten: baca kosong, tambah item, ubah quantity, hapus baris, customer ditolak 403 di ringkasan cart recovery admin, admin bisa membaca ringkasan dan kebijakan.
  - Review: customer membuat review dari order `delivered` sebagai pembeli terverifikasi, daftar publik memuat review, helpful, report, admin melihat report pending, membalas, menyembunyikan lalu menampilkan lagi, dan menyelesaikan report.
  - Bila `SMOKE_EXTENDED=1`: stub HTTP Tembus lokal di port 59100 (default, bisa diubah lewat `SMOKE_STUB_PORT`) melayani quote/order/track on-demand dan tarif aggregator; checkout produk demo cabang PUSAT dengan ongkir on-demand 15000, webhook Midtrans bertanda tangan SHA512 menandai order `paid`, webhook duplikat idempoten, signature salah ditolak 401, customer ditolak 403 membuat shipment, admin membuat AWB, tracking `in_transit` memindahkan order ke `shipped`, webhook logistik bertanda tangan HMAC-SHA256 menandai shipment dan order `delivered`, customer melihat order `delivered` di `my-orders`.
- `brand-store-app/scripts/smoke-test.mjs` memanggil `runExtendedSmoke` setelah check lama dan menerima body string mentah untuk webhook bertanda tangan. Tanpa `SMOKE_EXTENDED=1` smoke menjalankan 50 check (35 check PROD-003 plus cart dan review); dengan `SMOKE_EXTENDED=1` menjadi 61 check.
- `brand-store-app/loadtest/k6-smoke.js` diperbaiki: durasi produk memakai `products.timings.duration` (sebelumnya `timings` salah eja), setiap VU mengirim `X-Forwarded-For` berbeda supaya rate limiter 100 request/menit per IP melihat klien berbeda, dan jeda iterasi 2 detik untuk 3 request per iterasi. `loadtest/README.md` mencatat hasil lokal, asumsi reverse proxy, dan gate staging.
- Load test lokal dijalankan dengan k6: skenario `smoke` 10 VU selama 30 detik lulus ambang (`http_req_duration` p95 19.45ms, `http_req_failed` 0.00%, `business_failures` 0.00%, 750/750 check, 150 iterasi, 450 request). Selama run, sampel tiap 1.5 detik mencatat puncak 11 koneksi PostgreSQL dan 1 koneksi Redis. Mesin: AMD Ryzen 7 5800H, 8 core / 16 logical, RAM 13.9 GB; API, PostgreSQL 17 sementara, Redis, S3Mock, dan k6 berjalan di mesin yang sama.
- Batas yang tidak diklaim: provider Tembus dan Midtrans di atas adalah stub dan kunci uji lokal, bukan sandbox provider asli. Skenario `load` 10.000 VU belum dijalankan.

## Cross-Layer Impact Map

| Surface | Decision | State | Evidence / Reason |
|---|---|---|---|
| Database | NO_IMPACT | - | Tidak ada perubahan skema atau migrasi. Live memakai 23 migrasi yang sudah ada di PostgreSQL 17 sementara `brand_store_smoke`; smoke menulis baris uji ke database sementara yang dibuang setelah verifikasi. |
| Backend / API | NO_IMPACT | - | Tidak ada perubahan kode produksi backend. Route yang diuji adalah kontrak yang sudah ada; `npx tsc --noEmit` exit 0, `npm run lint` 0 error/27 warning, `npm test` 961 pass/0 fail. |
| Admin console | NO_IMPACT | - | Tidak ada perubahan kode console dan tidak ada kontrak API yang berubah. `npm run typecheck`, `npm run lint`, `npm test` (44 pass), dan `npm run build` exit 0 dijalankan ulang sebagai regresi. |
| Scripts / ops tooling | MUST_CHANGE | VERIFIED | `scripts/smoke-flows.mjs` baru, `scripts/smoke-test.mjs` diperluas, `loadtest/k6-smoke.js` diperbaiki, `loadtest/README.md` diperbarui. Smoke live 50/50 (default) dan 61/61 (extended); k6 smoke 750/750 check dengan p95 19.45ms. |
| Config / env | NO_IMPACT | - | Tidak ada variabel environment aplikasi baru. Variabel uji yang dipakai adalah yang sudah ada (`DATABASE_URL`, `REDIS_URL`, `STORAGE_*`, `JWT_*`, `TOTP_ENCRYPTION_KEY`, `TEMBUS_*`, `MIDTRANS_SERVER_KEY`); `SMOKE_EXTENDED` dan `SMOKE_STUB_PORT` hanya flag skrip smoke. `.env.example` dan `productionGuard` tidak berubah. |
| Security / privacy | MUST_CHANGE | VERIFIED | Smoke live membuktikan customer 403 di ringkasan cart admin, 403 membuat shipment, signature webhook pembayaran salah ditolak 401, webhook duplikat tidak mengubah state dua kali, dan signature webhook logistik HMAC-SHA256 diterima hanya dengan secret uji. Secret uji hanya di environment proses dan tidak ditulis ke dokumen. Catatan: rate limiter membaca `X-Forwarded-For`; lihat Tindak lanjut. |
| Docs / contracts | MUST_CHANGE | VERIFIED | `docs/task-evidence/PROD-004.md`, `docs/PRODUCTION-READINESS.md`, `TASK-CHECKLIST.md`, `brand-store-app/VERIFY-LOG.md`, `brand-store-app/loadtest/README.md`, dan catatan vault PROD-004. |
| Tests | MUST_CHANGE | VERIFIED | `node scripts/smoke-test.mjs` 50/50 check (tanpa stub) dan `SMOKE_EXTENDED=1 node scripts/smoke-test.mjs` 61/61 check terhadap API hidup. Unit test backend 961 pass, console 44 pass. |
| Events / queues / webhooks | MUST_CHANGE | VERIFIED | Webhook pembayaran Midtrans bertanda tangan menandai order `paid`, replay idempoten, signature salah 401; webhook logistik bertanda tangan menandai shipment dan order `delivered`. Batas: provider asli belum diuji di staging. |
| Notifications | NO_IMPACT | - | Tidak ada perubahan kode notifikasi. Smoke tidak memverifikasi pengiriman email atau notifikasi in-app. |
| Reports / analytics | NO_IMPACT | - | Tidak ada perubahan laporan atau analitik. Smoke hanya membaca ringkasan cart recovery admin. |
| Observability | NO_IMPACT | - | Tidak ada perubahan metrik, log, atau tracing. Log API selama smoke dan k6 mencatat request dengan trace ID. |
| Mobile / Android / iOS | NO_IMPACT | - | Tidak ada target mobile di repository ini; hanya `brand-store-app` dan `admin-console`. |

change_type: ADDITIVE

backward_compatibility: Smoke default tanpa `SMOKE_EXTENDED=1` tetap berjalan dan sekarang melaporkan 50 check (35 lama plus 15 cart dan review). Perilaku API produksi tidak berubah. k6 `smoke` sekarang mengirim `X-Forwarded-For` per VU dan jeda 2 detik; skrip `load` memakai pola request yang sama.

rollout_order: tidak ada deploy aplikasi untuk perubahan ini. Jalankan smoke default di staging setelah API, database, Redis, dan storage hidup; jalankan extended hanya dengan stub atau kredensial sandbox yang sesuai; jalankan k6 `load` di host staging terpisah dari host API setelah owner menyiapkan lingkungan.

## Claims

| Claim | Label | Source |
|---|---|---|
| Smoke default 50/50 check lulus | VERIFIED | Output `node scripts/smoke-test.mjs` 2026-12-31, ringkasan `summary: 50/50 checks passed` |
| Smoke extended 61/61 check lulus | VERIFIED | Output `SMOKE_EXTENDED=1 node scripts/smoke-test.mjs` 2026-12-31, ringkasan `summary: 61/61 checks passed` |
| Cart CRUD, pembatasan admin, dan ringkasan cart recovery berfungsi live | VERIFIED | Enam check cart di smoke extended 61/61 |
| Review terverifikasi, helpful, report, balas admin, sembunyikan/tampilkan, dan resolve report berfungsi live | VERIFIED | Sembilan check review di smoke extended 61/61 |
| Checkout produk demo cabang PUSAT menghasilkan order `pending` dengan ongkir on-demand 15000 | VERIFIED | Check `checkout creates an order with ondemand shipping`; provider Tembus diganti stub lokal |
| Webhook Midtrans bertanda tangan menandai order `paid`, replay idempoten, signature salah 401 | VERIFIED | Tiga check pembayaran; memakai kunci uji `MIDTRANS_SERVER_KEY` di environment, bukan kredensial Midtrans asli |
| Shipment admin menghasilkan AWB, tracking `in_transit` memindahkan order ke `shipped`, webhook logistik menandai `delivered`, customer melihat order `delivered` | VERIFIED | Lima check logistik dan order; memakai stub Tembus lokal dan secret webhook uji |
| Perilaku provider Tembus dan Midtrans asli | NOT_RUN | Hanya stub HTTP lokal dan kunci uji; verifikasi sandbox asli butuh kredensial owner |
| k6 smoke lokal 10 VU 30 detik lulus ambang | VERIFIED | `k6 run -e BASE_URL=http://127.0.0.1:3187 loadtest/k6-smoke.js`: 750/750 check, p95 19.45ms, `http_req_failed` 0.00%, `business_failures` 0.00%, 150 iterasi |
| Puncak koneksi PostgreSQL 11 dan Redis 1 selama k6 smoke lokal | VERIFIED | Sampel tiap 1.5 detik selama run (`pg_max_connections=11 redis_max_clients=1`) |
| Skenario load 10.000 VU dengan p95 < 200ms di staging | NOT_RUN | Butuh host staging dan host k6 terpisah; belum dijalankan |
| Backend `npx tsc --noEmit` exit 0, lint 0 error/27 warning, `npm test` 961 pass | VERIFIED | Perintah dijalankan 2026-12-31 |
| Console `typecheck`, `lint`, `test` 44 pass, `build` exit 0 | VERIFIED | Perintah dijalankan 2026-12-31 |
| Prettier file skrip dan load test lulus | VERIFIED | `npx prettier --check loadtest/k6-smoke.js scripts/smoke-test.mjs scripts/smoke-flows.mjs` |
| Reverse proxy menimpa atau menormalkan `X-Forwarded-For` dari klien | UNKNOWN | Perlu konfigurasi dan verifikasi di server staging/production milik owner |
| Versi dan klausul OWASP ASVS terbaru | UNVERIFIED | Tidak ada verifikasi daring pada sesi ini |

## Verifikasi live

Lingkungan: PostgreSQL 17 sementara `127.0.0.1:55433` database `brand_store_smoke` (23 migrasi, seed admin, super_admin, dan katalog demo), Redis container `127.0.0.1:56379`, S3Mock `127.0.0.1:59000` bucket `brand-store`, API `bun run src/index.ts` port 3187. API diarahkan ke stub Tembus `http://127.0.0.1:59100` lewat `TEMBUS_ONDEMAND_BASE_URL` dan `TEMBUS_AGGREGATOR_BASE_URL`. Kunci `MIDTRANS_SERVER_KEY` dan secret Tembus adalah nilai uji di environment proses dan tidak dicatat di dokumen.

Health:

```text
GET http://127.0.0.1:3187/health
{"success":true,"data":{"status":"ok","service":"brand-store-api","version":"2.0.0","uptimeSeconds":7,"checks":{"database":"up","redis":"up","storage":"up"}}}
```

Smoke extended (baris cart, review, checkout, webhook, logistik, dan order; check auth, storage, dan refresh/logout lama tetap lulus):

```text
API_BASE=http://127.0.0.1:3187 ADMIN_EMAIL=... ADMIN_PASSWORD=... SMOKE_EXTENDED=1 SMOKE_STUB_PORT=59100 node scripts/smoke-test.mjs
PASS customer can read an empty persistent cart
PASS customer can add an item to the persistent cart
PASS customer can update cart quantity
PASS customer can remove a cart line
PASS customer cannot read cart recovery summary (403)
PASS admin can read cart recovery summary
PASS customer can review a delivered order as verified purchase
PASS public review list includes the new review
PASS customer can mark a review helpful
PASS customer can report a review
PASS admin can see pending review reports
PASS admin can reply to a review
PASS hidden review disappears from the public list
PASS unhidden review returns to the public list
PASS admin can resolve a review report
PASS seeded demo product is available for branch checkout
PASS admin can list branches and find PUSAT
PASS checkout creates an order with ondemand shipping
PASS signed Midtrans webhook marks the order paid
PASS duplicate payment webhook is idempotent
PASS invalid payment webhook signature is rejected (401)
PASS customer cannot create a shipment (403)
PASS admin can create an AWB for the paid order
PASS tracking returns in_transit and moves order to shipped
PASS signed logistics webhook marks shipment and order delivered
PASS customer sees the delivered order in my-orders
PASS refresh rotates to a new token pair
PASS reusing a rotated refresh token is rejected
PASS rotated access token authenticates
PASS logout succeeds
PASS logout revokes the access token
PASS logout revokes the refresh token
PASS account locks after 5 failed logins (429 + Retry-After)
PASS admin is blocked from payment gateway config (403)
PASS admin can upload an image to storage
PASS uploaded image can be read back from storage
PASS admin can delete uploaded image
PASS deleted image is no longer served

summary: 61/61 checks passed
```

Smoke default tanpa `SMOKE_EXTENDED` (baris checkout, webhook, logistik dilewati):

```text
API_BASE=http://127.0.0.1:3187 ADMIN_EMAIL=... ADMIN_PASSWORD=... node scripts/smoke-test.mjs
SKIP alur checkout, webhook pembayaran, dan logistik (set SMOKE_EXTENDED=1)

summary: 50/50 checks passed
```

Load test k6 smoke:

```text
k6 run -e BASE_URL=http://127.0.0.1:3187 loadtest/k6-smoke.js
k6_exit=0 samples=19 pg_max_connections=11 redis_max_clients=1

  THRESHOLDS
    business_failures  'rate<0.01' rate=0.00%
    http_req_duration  'p(95)<200' p(95)=19.45ms
    http_req_failed    'rate<0.01' rate=0.00%

  TOTAL RESULTS
    checks_total.......: 750     24.638723/s
    checks_succeeded...: 100.00% 750 out of 750
    checks_failed......: 0.00%   0 out of 750
    http_req_duration..: avg=9.45ms min=2.09ms med=8.06ms max=25.74ms p(90)=16.26ms p(95)=19.45ms
    http_req_failed....: 0.00%   0 out of 450
    http_reqs..........: 450     14.783234/s
    iterations.........: 150     4.927745/s
    vus................: 10      min=10 max=10
```

Catatan run pertama k6 sebelum perbaikan: `k6_exit=99`, `http_req_duration` p95 28.43ms, tetapi `http_req_failed` 49.54% karena seluruh VU berbagi IP `127.0.0.1` dan terkena rate limiter 100 request/menit (log API mencatat 429). Perbaikan skrip membuat tiap VU mengirim `X-Forwarded-For` sendiri dan memperpanjang jeda; run kedua lulus semua ambang.

## Tindak lanjut untuk owner

- Konfigurasi reverse proxy produksi harus menimpa atau menormalkan `X-Forwarded-For` dari klien tepercaya. Saat ini `clientIp` di `src/middleware/security.ts` membaca nilai paling kiri header tersebut; bila API diekspos langsung tanpa proxy yang menimpa header, klien bisa memalsukan IP untuk melewati rate limit. Keputusan: tambahkan konfigurasi trust proxy di iterasi berikut atau pastikan proxy menimpa header.
- Jalankan `k6 run -e SCENARIO=load -e BASE_URL=<staging> loadtest/k6-smoke.js` di host terpisah dan simpan ringkasan p95/p99 serta koneksi puncak sebelum menutup baris load test 10.000 VU.
- Verifikasi webhook Midtrans, Xendit, dan Tembus asli di staging memakai kredensial owner.

## Koreksi 2026-12-31 (PROD-005)

- `src/config/redis.ts` saat PROD-004 masih selalu mengimpor `ioredis-mock`, sehingga smoke dan k6 di dokumen ini memakai Redis mock, bukan container Redis nyata. PROD-005 memperbaiki ke `ioredis` nyata saat `REDIS_URL` diisi; smoke dan k6 diulang dengan Redis container nyata: smoke default 50/50, extended 61/61, k6 750/750 check dengan p95 52.54ms. Detail di `docs/task-evidence/PROD-005.md`.
- Celah spoofing `X-Forwarded-For` sudah diperbaiki lokal lewat `TRUST_PROXY` dan `resolveClientIp`; rate limiter memakai `clientIp` yang sama. Owner tetap perlu mengisi `TRUST_PROXY` produksi dengan IP/CIDR proxy dan memastikan proxy menimpa header. Detail di `PROD-005.md`.
