# PROD-003: Smoke test kontrak terbaru, state machine order di route, restore DB, dan verifikasi live storage

Status: COMPLETE (lokal, live DB/API/storage, dan restore database terverifikasi; gate owner tetap: secret produksi, webhook provider asli di staging, jadwal backup, S3/MinIO produksi)
Tanggal: 2026-12-31

## Ringkasan

- `brand-store-app/scripts/smoke-test.mjs` ditulis ulang mengikuti kontrak API saat ini: `/health` memeriksa `database`, `redis`, dan `storage`; register dan duplikat 400; login menerbitkan JWT access 900 detik dan refresh 604800 detik; route terproteksi `/api/v1/orders/my-orders`; role guard 403; produk create/list/detail; cursor rusak 400 `INVALID_CURSOR`; promo validate diskon 30000; order create dan my-orders; transisi status lewat state machine; dashboard KPI dan sales report; rotasi refresh dan replay 401; logout mencabut access dan refresh; lockout 5 percobaan gagal 429 + `Retry-After`; admin 403 di payment gateway; upload gambar ke object storage, baca ulang, hapus, lalu 404.
- `brand-store-app/src/routes/orders.ts`: `PATCH /api/v1/orders/admin/:id/status` kini membaca order lebih dulu, memanggil `validateTransition` dari `src/services/orderStateMachine.ts`, dan menolak transisi tidak valid dengan 400 `INVALID_TRANSITION`. Sebelumnya route langsung menulis status apa pun sehingga state machine hanya diuji di unit test.
- `brand-store-app/scripts/restore-db.ps1`: `pg_restore` sekarang menerima `--dbname $conn.Database` karena tidak membaca `PGDATABASE`. Sebelumnya restore end-to-end gagal exit 1; host, user, dan password tetap lewat environment.
- Verifikasi live memakai PostgreSQL 17 sementara port 55433 database `brand_store_smoke` (23 migrasi, seed admin dan super_admin), Redis container port 56379, S3Mock port 59000 bucket `brand-store`, dan API Bun port 3187. `/health` melaporkan `database: up`, `redis: up`, `storage: up`; smoke test 35/35 lulus; backup dan restore database menghasilkan jumlah baris tabel inti yang sama.

## Cross-Layer Impact Map

| Surface | Decision | State | Evidence / Reason |
|---|---|---|---|
| Database | NO_IMPACT | - | Tidak ada perubahan skema atau file migrasi. Live memakai 23 migrasi yang sudah ada di PostgreSQL 17 sementara database `brand_store_smoke`, lalu seed admin, super_admin, cabang, dan katalog demo. |
| Backend / API | MUST_CHANGE | VERIFIED | `src/routes/orders.ts` menegakkan `validateTransition`; `npx tsc --noEmit` exit 0, `npm run lint` 0 error/27 warning, `npm test` 961 pass/0 fail, smoke live 35/35 termasuk penolakan `paid -> shipped` 400 `INVALID_TRANSITION`. |
| Admin console | NO_IMPACT | - | Tidak ada perubahan kode console. Pencarian `orders/admin` di `admin-console/src` tidak menemukan pemanggil endpoint status order; console hanya membaca `recentOrders` di dashboard. `npm run typecheck` exit 0 dan `npm test` 44 pass/0 fail dijalankan ulang setelah perubahan backend. |
| Scripts / ops tooling | MUST_CHANGE | VERIFIED | `scripts/smoke-test.mjs` ditulis ulang; `scripts/restore-db.ps1` diperbaiki. Live smoke 35/35; backup menghasilkan dump 0.16 MB dan restore end-to-end menghasilkan `source_counts=6,3,2,3` dan `restore_counts=6,3,2,3` dengan `match=True`. |
| Config / env | NO_IMPACT | - | Tidak ada variabel environment baru. Live memakai variabel yang sudah ada (`DATABASE_URL`, `REDIS_URL`, `STORAGE_*`, `JWT_*`, `TOTP_ENCRYPTION_KEY`, `CORS_ORIGIN`); `.env.example` dan `productionGuard` tidak berubah. |
| Security / privacy | MUST_CHANGE | VERIFIED | Route status order tidak lagi menerima transisi liar; smoke memverifikasi customer 403 di admin, admin 403 di payment gateway, refresh replay 401, logout mencabut access dan refresh, lockout 429 + `Retry-After`, dan upload hanya bisa dihapus admin. Tidak ada secret yang ditulis ke dokumen atau evidence. |
| Docs / contracts | MUST_CHANGE | VERIFIED | `docs/task-evidence/PROD-003.md`, `docs/PRODUCTION-READINESS.md`, `TASK-CHECKLIST.md`, `brand-store-app/VERIFY-LOG.md`, dan catatan vault PROD-003. |
| Tests | MUST_CHANGE | VERIFIED | Aturan transisi murni sudah diuji di `src/tests/orderStateMachine.test.ts`; wiring route dibuktikan smoke live 35/35 (bukan unit test route baru). Suite backend 961 pass, console 44 pass. |
| Events / queues / webhooks | NO_IMPACT | - | Route webhook pembayaran dan logistik tidak berubah. Smoke PROD-003 tidak menguji webhook provider; verifikasi signature palsu 401 tetap bukti PROD-002. Webhook provider asli di staging tetap gate owner. |
| Notifications | NO_IMPACT | - | Tidak ada template, trigger, payload, atau deep link notifikasi yang berubah. |
| Reports / analytics | NO_IMPACT | - | Kontrak laporan tidak berubah; smoke memastikan `GET /api/v1/admin/dashboard` mengembalikan KPI dan `GET /api/v1/admin/reports/sales` mengembalikan summary. |
| Observability | NO_IMPACT | - | Tidak ada perubahan metrik, log, atau tracing. Log API selama smoke mencatat setiap request dengan trace ID. |
| Mobile / Android / iOS | NO_IMPACT | - | Tidak ada target mobile di repository ini; direktori kerja hanya memuat `brand-store-app` dan `admin-console`. |

change_type: BEHAVIORAL

backward_compatibility: Transisi status order yang sah tetap berjalan dengan bentuk respons yang sama. Klien admin yang mengirim perubahan status di luar `ORDER_TRANSITIONS` sekarang menerima 400 `INVALID_TRANSITION`; tidak ada pemanggil di `admin-console/src` yang terdampak berdasarkan pencarian `orders/admin`. Jalur mutasi order lain (webhook pembayaran dan logistik) tidak diubah.

rollout_order: deploy backend dengan penjagaan state machine; pastikan alat admin hanya mengirim transisi sah; jalankan smoke test terhadap staging dengan database, Redis, dan object storage hidup.

## Claims

| Claim | Label | Source |
|---|---|---|
| Smoke test live 35/35 lulus terhadap PostgreSQL, Redis, dan S3Mock | VERIFIED | Output `node scripts/smoke-test.mjs` di bagian Verifikasi live dan `brand-store-app/VERIFY-LOG.md` |
| `/health` melaporkan `database: up`, `redis: up`, `storage: up` | VERIFIED | `curl http://127.0.0.1:3187/health` 2026-12-31 |
| Upload gambar, baca ulang, hapus, dan 404 setelah hapus berfungsi dengan storage hidup | VERIFIED | Empat check storage di smoke test 35/35 |
| Transisi `paid -> shipped` ditolak 400 `INVALID_TRANSITION` | VERIFIED | Check smoke `state machine rejects paid -> shipped` |
| Transisi sah `pending -> paid -> processing -> shipped -> delivered` berhasil | VERIFIED | Tiga check smoke status order |
| Restore database end-to-end menghasilkan jumlah baris yang sama | VERIFIED | `restore-db.ps1` setelah perbaikan `--dbname`; `source_counts=6,3,2,3`, `restore_counts=6,3,2,3`, `match=True` |
| Backend 961 test lulus, lint 0 error/27 warning, tsc exit 0 | VERIFIED | `npx tsc --noEmit`, `npm run lint`, `npm test` 2026-12-31 |
| Console typecheck exit 0 dan 44 test lulus | VERIFIED | `npm run typecheck`, `npm test` 2026-12-31 |
| Prettier file yang disentuh lulus | VERIFIED | `npx prettier --check src/routes/orders.ts scripts/smoke-test.mjs` |
| Jadwal backup cron atau Task Scheduler | NOT_RUN | Script backup dan restore siap dan terbukti lokal; penjadwalan adalah operasi owner |
| S3/MinIO produksi | NOT_RUN | Verifikasi live memakai S3Mock; image MinIO sebelumnya tidak tersedia publik (404/401) |
| Webhook Midtrans/Xendit asli di staging | UNKNOWN | Butuh kredensial dan akses staging milik owner |
| Secret produksi (`JWT_*`, `TOTP_ENCRYPTION_KEY`, `CORS_ORIGIN`, `SUPER_ADMIN_*`) | UNKNOWN | Wajib diisi owner; guard produksi menolak placeholder |
| Versi dan klausul OWASP ASVS terbaru | UNVERIFIED | Tidak ada verifikasi daring pada sesi ini |

## Verifikasi live

Lingkungan: PostgreSQL 17 sementara `127.0.0.1:55433` database `brand_store_smoke`, Redis container `127.0.0.1:56379`, S3Mock `127.0.0.1:59000` bucket `brand-store`, API `bun run src/index.ts` port 3187. Nilai secret pengujian hanya di environment proses dan tidak dicatat di dokumen.

Migrasi dan seed:

```text
node --import tsx/esm src/db/migrate.ts
  ok  0022_schema_drift_catalog_wishlists.sql (2 ms)
Selesai. Diterapkan sekarang: 23, total tercatat: 23.
migrate=0

node --import tsx/esm src/db/seed.ts
[seed] super admin created: owner@tembus.test
[seed] settings ensured: 9
[seed] cabang PUSAT: Gudang Utama
[seed] cabang CBG-BDG: TEMBUS Cabang Bandung
[seed] cabang CBG-SBY: TEMBUS Cabang Surabaya
[seed] katalog demo: kaos-tembus-demo
[seed] stok demo tersebar ke 3 cabang, total 70
[seed] done
seed=0
```

Health:

```text
GET http://127.0.0.1:3187/health
{"success":true,"data":{"status":"ok","service":"brand-store-api","version":"2.0.0","uptimeSeconds":182,"checks":{"database":"up","redis":"up","storage":"up"}}}
```

Smoke test:

```text
API_BASE=http://127.0.0.1:3187 ADMIN_EMAIL=... ADMIN_PASSWORD=... node scripts/smoke-test.mjs
PASS GET /health returns 200 with database, redis, and storage up
PASS POST /api/v1/auth/register creates a customer
PASS duplicate register is rejected with 400
PASS POST /api/v1/auth/login returns signed access + refresh token
PASS access token lifetime is 900s
PASS refresh token lifetime is 604800s
PASS seeded admin can log in with a signed token pair
PASS customer token reaches protected my-orders
PASS customer token gets 403 on /api/v1/admin/dashboard
PASS admin can create a product
PASS customer cannot create a product (403)
PASS GET /api/v1/products returns published items with cursor page metadata
PASS invalid cursor is rejected with 400 INVALID_CURSOR
PASS GET /api/v1/products/:slug returns the product
PASS admin can create a promo
PASS promo validation applies 10% discount (30000)
PASS customer can create an order
PASS customer sees the order in my-orders
PASS admin can move order pending -> paid
PASS state machine rejects paid -> shipped
PASS admin can advance order to delivered
PASS GET /api/v1/admin/dashboard returns KPI
PASS sales report returns summary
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

summary: 35/35 checks passed
smoke_exit=0
```

Backup dan restore:

```text
./scripts/backup-db.ps1 -OutputDir <temp>
Backup brand_store_smoke@127.0.0.1:55433 ke <temp>\brand_store_smoke-20261231-102036.dump
Selesai: brand_store_smoke-20261231-102036.dump (0.16 MB)
dump=brand_store_smoke-20261231-102036.dump size=172695

./scripts/restore-db.ps1 -File <dump> -Force
Restore <dump> ke brand_store_restore@127.0.0.1:55433
Restore selesai. Jalankan hitungan pada tabel inti untuk membuktikan isi database.
source_counts=6,3,2,3
restore_counts=6,3,2,3
match=True
```

Catatan: sebelum perbaikan, `pg_restore` gagal dengan exit code 1 karena nama database tidak dikirim; setelah `--dbname $conn.Database` ditambahkan, restore end-to-end berhasil. Server API, PostgreSQL sementara, S3Mock, Redis uji, direktori data sementara, dan dump sementara sudah dihentikan dan dihapus setelah verifikasi.

## Skills, domain, standar

- `skills_used`: `ponytail` (perubahan minimum, tanpa dependensi baru, memakai pola yang ada). Antislop aktif `during` secara global; task ini tidak mengubah UI visual.
- `skills_missing`: NONE.
- `standards_applied`: prinsip OWASP ASVS untuk sesi, otorisasi, dan validasi transisi state mengikuti praktik repo; gap analysis UU PDP/UU ITE di `brand-store-app/docs/COMPLIANCE-UU-ITE-PDP.md` tidak berubah. Verifikasi daring tidak dilakukan.
- `standards_unverified`: versi dan klausul spesifik OWASP ASVS terbaru.
- `domain_assumptions`: NONE.

## Follow-up untuk owner

- Isi secret produksi (`JWT_SECRET`, `JWT_REFRESH_SECRET`, `TOTP_ENCRYPTION_KEY`, `CORS_ORIGIN`, `SUPER_ADMIN_*`) lalu jalankan migrasi dan seed di server.
- Verifikasi webhook Midtrans/Xendit dengan kredensial asli di staging; item Brand Onboarding smoke `register -> cart -> checkout sandbox -> webhook paid -> AWB -> tracking -> delivered -> review` belum tercakup smoke PROD-003.
- Jadwalkan backup database (cron atau Task Scheduler) dan uji restore di staging atau production.
- Sediakan S3/MinIO produksi dan pastikan `/health` melaporkan `storage: up` di staging atau production.
