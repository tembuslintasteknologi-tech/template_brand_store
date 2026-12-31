# TEMBUS Production Readiness

Tanggal: 2026-12-30, diperbarui 2026-12-31
Status: implementasi inti, pengerasan autentikasi, storefront pelanggan, verifikasi live DB/API, verifikasi browser, smoke test 61/61 (default 50/50) dengan storage hidup, load test k6 smoke lokal dengan Redis nyata, keamanan IP klien berbasis `TRUST_PROXY`, dan restore database end-to-end selesai. Gate rilis tersisa adalah input owner: secret produksi, kredensial provider asli untuk webhook staging, load test 10.000 VU di staging, jadwal backup, S3/MinIO produksi, serta pengisian `TRUST_PROXY` dengan IP/CIDR reverse proxy produksi dan memastikan proxy menimpa `X-Forwarded-For`.

## Tujuan

Menyiapkan TEMBUS untuk operasi produksi dengan batas peran yang jelas:

- `super_admin` (owner) memegang koneksi payment gateway.
- `admin` (brand/pusat) membuat dan mengelola akun `branch_admin`.
- Analitik per cabang tersedia untuk admin pusat di API dan console.
- Alur pembayaran tidak menerima webhook tanpa tanda tangan yang sah.
- Aturan kerja, bukti, dan standar domain terdokumentasi di repo.

## Matriks peran

| Kemampuan | `super_admin` | `admin` | `branch_admin` | `customer` |
|---|---|---|---|---|
| Semua scope admin pusat | ya | ya | tidak | tidak |
| Atur payment gateway | ya | tidak | tidak | tidak |
| Kelola akun `branch_admin` | ya | ya | tidak | tidak |
| Preset akun cabang | tidak | tidak | tidak | tidak |
| Analitik semua cabang | ya | ya | tidak | tidak |
| Rencana ongkir cabang | tidak | tidak | ya | tidak |

Catatan: `super_admin` adalah role baru. Akun dibuat lewat seed bila `SUPER_ADMIN_EMAIL` dan
`SUPER_ADMIN_PASSWORD` diisi. Admin pusat tidak bisa memberikan atau mengubah role `super_admin`.

## Perubahan yang sudah masuk

### Backend

- Role `super_admin` ditambahkan ke tipe user, guard role, branch scope, permission defaults,
  login/session token, 2FA staff check, chat staff check, dan pengecekan status pesanan.
- Endpoint payment gateway khusus `super_admin`:
  - `GET /api/v1/admin/payment-gateway` mengembalikan konfigurasi redacted.
  - `PATCH /api/v1/admin/payment-gateway` menyimpan gateway aktif, mode produksi, dan kredensial.
  - Kredensial dienkripsi dengan `secretBox` AES-256-GCM memakai `TOTP_ENCRYPTION_KEY`.
  - Perubahan langsung diterapkan ke `PaymentGatewayManager` tanpa restart.
  - Audit log mencatat metadata non-secret (`payment.gateway_update`).
  - Endpoint generik `settings` menolak baca/tulis kunci `payment.gateways`.
  - Aktivasi Midtrans atau Xendit ditolak bila kredensial belum tersedia.
- Endpoint akun admin cabang untuk admin pusat dengan scope `users.manage`:
  - `GET /api/v1/admin/branch-accounts`
  - `POST /api/v1/admin/branch-accounts`
  - `PATCH /api/v1/admin/branch-accounts/:id`
  - Akun wajib terhubung ke cabang aktif, password memakai kebijakan password admin, dan email unik.
  - Role `branch_admin` ditolak lewat endpoint ubah role umum.
- Analitik per cabang memakai laporan `GET /api/v1/admin/analytics/branches` yang sudah ada,
  sekarang ditampilkan dan bisa difilter per cabang di console.
- Pengerasan pembayaran:
  - Webhook tanpa header signature tidak lagi memakai signature mock.
  - `manual_bank` menolak semua webhook publik.
  - Xendit menolak verifikasi bila API key belum dikonfigurasi dan memakai perbandingan constant time.
  - Midtrans menolak kunci placeholder sandbox publik.
  - `PAYMENT_INSECURE_WEBHOOK` diabaikan di production.
  - Webhook sukses ditolak bila nominal tidak sama dengan total pesanan.
  - Pembuatan transaksi pembayaran menolak pesanan milik customer lain.

### Admin console

- Role console mencakup `super_admin`.
- Navigasi dan route baru:
  - `/branch-analytics` untuk admin pusat dengan scope `dashboard.view`.
  - `/branch-accounts` untuk admin pusat dengan scope `users.manage`.
  - `/payment-gateway` hanya untuk `super_admin`.
- Halaman baru memakai komponen dan pola yang sudah ada, termasuk state loading, kosong, dan error.

### Storefront pelanggan (STORE-001, 2026-12-31)

- Aplikasi baru `storefront/` (Vite + React 19 + TypeScript + TanStack Query + React Router 7 + Tailwind v4) memakai API yang sudah ada tanpa mengubah backend.
- Halaman: beranda, katalog dan pencarian, detail produk dengan wishlist dan ketersediaan cabang, keranjang, checkout dengan pilihan cabang dan ongkir, pembayaran dengan instruksi manual bank/VA/URL dan polling status, pesanan, lacak paket, akun, masuk, daftar, halaman slug, dan 404.
- Login hanya untuk role `customer`; akun staf ditolak dengan arahan ke TEMBUS Console; tantangan 2FA tidak menyimpan sesi.
- Klien HTTP memakai CSRF double-submit, Bearer token, dan refresh single-flight saat 401.
- Setelah checkout berhasil, storefront memanggil `DELETE /cart` karena backend menandai cart `converted` tanpa menghapus barisnya; tanpa ini keranjang lama muncul lagi dan ikut terbawa saat menambah produk berikutnya.
- Bukti: `storefront` typecheck, lint, 27 test, dan build sukses; regresi `admin-console` 44 test sukses; backend 965 test lulus. Alur browser live dengan PostgreSQL 17 sementara, Redis, stub logistik lokal, API, dan Vite storefront lulus sampai pembuatan order dan pembayaran manual bank.
- Verifikasi lanjutan: login staf ditolak di UI dengan sesi kosong; tracking sukses dengan AWB sintetis lewat endpoint admin dan stub lokal menampilkan "Paket dalam perjalanan" serta dua riwayat dan tertaut dari daftar pesanan; tombol lokasi ondemand dengan override `navigator.geolocation` level halaman menampilkan opsi Tembus On-Demand p2p Rp 15.000.
- Putaran ketiga dengan Playwright Chromium headless (viewport mobile 390x844, izin geolocation diberikan lewat konteks): 26/26 check lulus, 0 console/page error, 14 layar tanpa overflow horizontal; checkout ondemand Rp 15.000 total Rp 164.000; pembayaran `manual_bank` diverifikasi admin menampilkan status "Sudah dibayar"; tracking sintetis tampil dari tautan pesanan.
- Batas: prompt izin geolocation interaktif, tantangan 2FA staf, webhook pembayaran provider asli, tracking dengan kurir/AWB nyata, dan audit Lighthouse belum diuji.

### Pengerasan autentikasi dan sesi (PROD-002, 2026-12-31)

- Token mock lama dihapus dari `authMiddleware`; hanya JWT bertanda tangan dengan `typ === 'access'`
  dan `sub` valid yang diterima. Token yang ditandatangani secret lain, kedaluwarsa, atau dicabut
  ditolak 401.
- Login menerbitkan pasangan access token 900 detik dan refresh token 604800 detik, menolak akun
  nonaktif (403 `ACCOUNT_INACTIVE`), dan mengunci akun setelah 5 percobaan gagal (429
  `ACCOUNT_LOCKED` dengan `Retry-After`).
- `POST /api/v1/auth/refresh` merotasi refresh token sekali pakai dengan Redis `SET NX`, menolak
  replay, dan memeriksa akun masih aktif.
- `POST /api/v1/auth/logout` mencabut access dan refresh token.
- `productionGuard` menggagalkan startup `NODE_ENV=production` bila `JWT_SECRET` atau
  `JWT_REFRESH_SECRET` kosong, default, placeholder `.env.example`, kurang dari 32 karakter, atau
  sama; `TOTP_ENCRYPTION_KEY` kurang dari 32 karakter; atau `CORS_ORIGIN` kosong atau `*`.
- Console menyimpan `refreshToken`, melakukan refresh single-flight saat 401 lalu mengulang request
  sekali, dan memanggil endpoint logout saat keluar.

### Verifikasi live storage, state machine order, dan restore database (PROD-003, 2026-12-31)

- `scripts/smoke-test.mjs` ditulis ulang mengikuti kontrak API saat ini dan lulus 35/35 check
  terhadap PostgreSQL 17 sementara, Redis, S3Mock, dan API hidup.
- `/health` melaporkan `database: up`, `redis: up`, dan `storage: up`; upload gambar, baca ulang,
  hapus, dan 404 setelah hapus terbukti lewat smoke test.
- `PATCH /api/v1/orders/admin/:id/status` menegakkan `validateTransition` dari state machine order;
  transisi tidak valid ditolak 400 `INVALID_TRANSITION`.
- `scripts/restore-db.ps1` mengirim `--dbname` ke `pg_restore` sehingga restore end-to-end berhasil;
  jumlah baris tabel inti setelah restore sama dengan sumber (`6,3,2,3`).

### Verifikasi alur lengkap dan load test smoke lokal (PROD-004, 2026-12-31)

- `scripts/smoke-flows.mjs` ditambahkan dan dipanggil dari `scripts/smoke-test.mjs`: cart persisten
  (tambah, ubah, hapus, pengingkaran admin 403, ringkasan cart recovery admin), review terverifikasi
  dari order `delivered` (buat, helpful, report, balas admin, sembunyikan/tampilkan, resolve report).
- Dengan `SMOKE_EXTENDED=1`, smoke menjalankan stub HTTP Tembus lokal di port 59100: checkout produk
  demo cabang PUSAT dengan ongkir on-demand 15000, webhook Midtrans bertanda tangan SHA512 menjadi
  `paid`, replay idempoten, signature salah 401, admin membuat AWB, tracking `in_transit` menjadi
  `shipped`, webhook logistik bertanda tangan HMAC-SHA256 menjadi `delivered`, dan customer melihat
  order `delivered`. Hasil: 61/61 check lulus; tanpa `SMOKE_EXTENDED` 50/50 check lulus.
- `loadtest/k6-smoke.js` diperbaiki (`products.timings.duration`, `X-Forwarded-For` per VU, jeda 2
  detik) dan skenario `smoke` 10 VU 30 detik dijalankan lokal: 750/750 check, p95 19.45ms,
  `http_req_failed` 0.00%, `business_failures` 0.00%, puncak 11 koneksi PostgreSQL dan 1 Redis.
- Batas: provider Tembus dan Midtrans memakai stub dan kunci uji lokal, bukan sandbox asli;
  skenario `load` 10.000 VU belum dijalankan dan tetap butuh host staging terpisah.

### Keamanan IP klien dan Redis nyata (PROD-005, 2026-12-31)

- `clientIp` di `src/middleware/security.ts` mengambil IP koneksi dari server Bun (`requestIP`)
  dan hanya memercayai `x-forwarded-for`, `cf-connecting-ip`, `x-real-ip` bila alamat koneksi ada
  di `TRUST_PROXY`. Di belakang proxy tepercaya, rantai `x-forwarded-for` dibaca dari kanan ke kiri
  sehingga entri palsu di sisi kiri diabaikan. `rateLimiterMiddleware` dan allowlist admin memakai
  `clientIp` yang sama.
- `src/config/redis.ts` memakai `ioredis` nyata saat `REDIS_URL` diisi dan hanya memakai
  `ioredis-mock` saat `REDIS_URL` kosong. `productionGuard` menolak `NODE_ENV=production` tanpa
  `REDIS_URL`; `/health` melaporkan status Redis sebenarnya.
- Temuan koreksi: PROD-004 masih memakai Redis mock karena `redis.ts` lama selalu mengimpor
  `ioredis-mock`. PROD-005 mengulang smoke dan k6 dengan Redis container nyata: smoke default 50/50,
  extended 61/61, k6 smoke 750/750 check, p95 52.54ms, `http_req_failed` 0.00%,
  `business_failures` 0.00%.
- Bukti keamanan live: tanpa `TRUST_PROXY`, 101 request dengan `X-Forwarded-For` berputar
  menghasilkan 100 kali 200 dan 1 kali 429 (satu bucket IP nyata), dan header palsu untuk admin
  ditolak 403 `IP_NOT_ALLOWED`. Dengan `TRUST_PROXY=127.0.0.1` dan allowlist `10.0.0.0/8`, header
  `10.0.0.5` lolos allowlist (401 tanpa token) dan `203.0.113.9` ditolak 403.
- Unit test baru mencakup spoofing header dari remote tidak tepercaya, rantai proxy campuran,
  wildcard eksplisit, pembacaan `requestIP`, dan kewajiban `REDIS_URL` di production. Suite
  `npm test` kini memakai `src/tests/setup-env.mjs` agar deterministik dan tidak menyentuh Redis
  milik developer.

### Konfigurasi

Variabel environment baru atau diperjelas di `brand-store-app/.env.example`:

- `SUPER_ADMIN_EMAIL` dan `SUPER_ADMIN_PASSWORD` (opsional, dipakai seed).
- `TOTP_ENCRYPTION_KEY` wajib untuk menyimpan secret payment gateway dari console.
- `JWT_SECRET`, `JWT_REFRESH_SECRET`, `TOTP_ENCRYPTION_KEY`, dan `CORS_ORIGIN` wajib berisi nilai
  produksi yang nyata saat `NODE_ENV=production`; placeholder ditolak saat startup.
- `MIDTRANS_SERVER_KEY`, `MIDTRANS_IS_PRODUCTION`, dan kredensial Xendit dari console.
- `TRUST_PROXY` berisi daftar IP/CIDR proxy/load balancer yang boleh mengisi header forwarding;
  kosong berarti header forwarding diabaikan. `REDIS_URL` wajib diisi di production dan dipakai
  oleh `ioredis` nyata; tanpa itu development/test memakai mock in-memory.

## Bukti verifikasi

Semua bukti perintah dicatat di `brand-store-app/VERIFY-LOG.md` blok tanggal 2026-12-30 dan
2026-12-31, serta `docs/task-evidence/PROD-001.md`, `docs/task-evidence/PROD-002.md`,
`docs/task-evidence/PROD-003.md`, `docs/task-evidence/PROD-004.md`, dan
`docs/task-evidence/PROD-005.md`.

- Backend 2026-12-31: `npx tsc --noEmit` exit 0, `npm run lint` 0 error/27 warning, `npm test`
  965 pass/0 fail (PROD-005; sebelumnya 961).
- Console 2026-12-31: `npm run typecheck`, `npm run lint`, `npm test` 44 pass/0 fail, `npm run build`
  exit 0.
- Storefront 2026-12-31: `npm run typecheck`, `npm run lint`, `npm test` 27 pass/0 fail, `npm run build`
  exit 0; live browser alur daftar/login, katalog, detail produk, wishlist, keranjang, checkout
  dengan cabang Bandung dan ongkir stub, order Rp 169.000, pembayaran manual bank, daftar pesanan,
  error state lacak paket, 404, dan keranjang kosong setelah checkout; lanjutan: login staf
  ditolak, tracking sukses dengan AWB sintetis (status `in_transit`, dua riwayat) tertaut dari
  daftar pesanan, dan opsi ondemand Rp 15.000 lewat tombol lokasi dengan mock geolocation level
  halaman; putaran ketiga Playwright Chromium headless viewport mobile 390x844 dengan izin
  geolocation lewat konteks 26/26 check lulus, 0 console/page error, 14 layar tanpa overflow
  horizontal, ondemand Rp 15.000 total Rp 164.000, status "Sudah dibayar" setelah verifikasi
  `manual_bank` oleh admin, dan tracking sintetis tampil. Batas: prompt izin geolocation
  interaktif, tantangan 2FA staf, webhook provider asli, tracking kurir/AWB nyata, dan audit
  Lighthouse belum diuji.
- Live DB/API 2026-12-31: PostgreSQL 17 sementara port 55433 (23 migrasi, seed admin dan super_admin),
  Redis, S3Mock, API port 3187; `/health` database, redis, dan storage up; smoke test 35/35 lulus
  (auth, refresh/logout, lockout, role guard, produk, promo, order, state machine order, dashboard,
  laporan, upload/read/delete storage); 32/32 check PROD-002 sebelumnya tetap lulus.
- Backup/restore 2026-12-31: dump 0.16 MB direstore end-to-end ke database terpisah; jumlah baris
  tabel inti cocok (`6,3,2,3`).
- Live alur lengkap 2026-12-31: smoke extended 61/61 check lulus (cart, review, checkout on-demand
  dengan stub Tembus, webhook Midtrans bertanda tangan dengan kunci uji, AWB, tracking, webhook
  logistik, my-orders `delivered`); smoke default 50/50 check lulus dengan Redis container nyata.
  k6 smoke lokal 10 VU 30 detik dengan Redis nyata dan `TRUST_PROXY=127.0.0.1`: 750/750 check,
  `http_req_duration` p95 52.54ms, `http_req_failed` 0.00%, `business_failures` 0.00%; Redis mencatat
  80 key `ratelimit:*` selama smoke extended. Angka PROD-004 p95 19.45ms adalah Redis mock dan sudah
  dikoreksi di `PROD-005.md`.
- Browser 2026-12-31: login admin/super_admin/branch_admin, halaman Akun cabang, Analitik cabang,
  Payment gateway redacted, penolakan akses, refresh otomatis setelah access token rusak, logout
  membersihkan sesi.
- Guard produksi: `NODE_ENV=production` dengan placeholder `.env.example` keluar exit 1 dan
  menyebut keempat variabel wajib.
- Unit test baru mencakup token palsu, tipe token, rotasi/replay, logout, signature asing,
  kedaluwarsa, guard konfigurasi produksi, guard `super_admin`, enkripsi dan redaksi gateway,
  penolakan setting terlindungi, validasi akun cabang, serta penolakan webhook palsu.

## Gap yang sengaja belum diklaim selesai

- Kredensial Midtrans dan Xendit asli tetap keputusan owner dan diisi lewat console atau environment;
  webhook provider nyata baru bisa diverifikasi di staging setelah kredensial tersedia.
- Secret produksi (`JWT_SECRET`, `JWT_REFRESH_SECRET`, `TOTP_ENCRYPTION_KEY`, `CORS_ORIGIN`,
  `SUPER_ADMIN_*`) wajib diisi owner di environment server; placeholder ditolak saat startup.
- Verifikasi storage live 2026-12-31 memakai S3Mock (`/health` `storage: up`); S3/MinIO produksi
  tetap perlu disediakan dan diverifikasi owner di staging atau production.
- Jadwal backup cron atau Task Scheduler belum dibuat; script backup dan restore sudah terbukti
  end-to-end secara lokal.
- Metode pembayaran manual tetap memerlukan prosedur verifikasi admin di luar webhook publik.
- Smoke extended dan load test k6 smoke memakai stub Tembus lokal serta kunci pembayaran uji; webhook
  provider asli di staging tetap gate owner. Load test 10.000 VU belum dijalankan.
- `TRUST_PROXY` di produksi belum diisi: owner harus mengisi nilainya dengan IP/CIDR reverse proxy
  atau load balancer dan memastikan proxy menimpa atau menormalkan `X-Forwarded-For`. Tanpa itu
  spoofing terblokir (aman), tetapi seluruh klien di belakang proxy berbagi IP proxy untuk rate
  limit dan allowlist admin. `REDIS_URL` produksi juga harus menunjuk Redis hidup; `productionGuard`
  menolak startup production tanpa nilai itu.
- Item checklist lain yang sudah tercatat `[~]` dan butuh data manusia atau kredensial tetap di
  `TASK-CHECKLIST.md`.

## Urutan rilis

1. Isi `JWT_SECRET`, `JWT_REFRESH_SECRET` (nilai acak berbeda minimal 32 karakter),
   `TOTP_ENCRYPTION_KEY` (64 hex), `CORS_ORIGIN` origin console produksi, `SUPER_ADMIN_*`, dan
   `REDIS_URL` produksi di environment server; isi `TRUST_PROXY` dengan IP/CIDR reverse proxy.
2. Jalankan migrasi dan seed di database produksi.
3. Start API dengan `NODE_ENV=production`; pastikan guard tidak menggagalkan startup dan `/health`
   melaporkan database, Redis, dan storage `up`.
4. Login sebagai `super_admin`, buka menu Payment gateway, simpan kredensial, dan pilih gateway aktif.
5. Login sebagai `admin`, buat akun `branch_admin` per cabang.
6. Verifikasi webhook gateway memakai kredensial asli di staging sebelum production.
7. Jalankan smoke test dan cek `/health` dengan database, Redis, dan S3/MinIO hidup.
8. Jadwalkan backup database dan uji restore di staging atau production.
