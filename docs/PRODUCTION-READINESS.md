# TEMBUS Production Readiness

Tanggal: 2026-12-30, diperbarui 2026-12-31
Status: implementasi inti, pengerasan autentikasi, verifikasi live DB/API, verifikasi browser, smoke test 35/35 dengan storage hidup, dan restore database end-to-end selesai. Gate rilis tersisa adalah input owner: secret produksi, kredensial provider asli untuk webhook staging, jadwal backup, dan S3/MinIO produksi.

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

### Konfigurasi

Variabel environment baru atau diperjelas di `brand-store-app/.env.example`:

- `SUPER_ADMIN_EMAIL` dan `SUPER_ADMIN_PASSWORD` (opsional, dipakai seed).
- `TOTP_ENCRYPTION_KEY` wajib untuk menyimpan secret payment gateway dari console.
- `JWT_SECRET`, `JWT_REFRESH_SECRET`, `TOTP_ENCRYPTION_KEY`, dan `CORS_ORIGIN` wajib berisi nilai
  produksi yang nyata saat `NODE_ENV=production`; placeholder ditolak saat startup.
- `MIDTRANS_SERVER_KEY`, `MIDTRANS_IS_PRODUCTION`, dan kredensial Xendit dari console.

## Bukti verifikasi

Semua bukti perintah dicatat di `brand-store-app/VERIFY-LOG.md` blok tanggal 2026-12-30 dan
2026-12-31, serta `docs/task-evidence/PROD-001.md`, `docs/task-evidence/PROD-002.md`, dan
`docs/task-evidence/PROD-003.md`.

- Backend 2026-12-31: `npx tsc --noEmit` exit 0, `npm run lint` 0 error/27 warning, `npm test`
  961 pass/0 fail.
- Console 2026-12-31: `npm run typecheck`, `npm run lint`, `npm test` 44 pass/0 fail, `npm run build`
  exit 0.
- Live DB/API 2026-12-31: PostgreSQL 17 sementara port 55433 (23 migrasi, seed admin dan super_admin),
  Redis, S3Mock, API port 3187; `/health` database, redis, dan storage up; smoke test 35/35 lulus
  (auth, refresh/logout, lockout, role guard, produk, promo, order, state machine order, dashboard,
  laporan, upload/read/delete storage); 32/32 check PROD-002 sebelumnya tetap lulus.
- Backup/restore 2026-12-31: dump 0.16 MB direstore end-to-end ke database terpisah; jumlah baris
  tabel inti cocok (`6,3,2,3`).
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
- Item checklist lain yang sudah tercatat `[~]` dan butuh data manusia atau kredensial tetap di
  `TASK-CHECKLIST.md`.

## Urutan rilis

1. Isi `JWT_SECRET`, `JWT_REFRESH_SECRET` (nilai acak berbeda minimal 32 karakter),
   `TOTP_ENCRYPTION_KEY` (64 hex), `CORS_ORIGIN` origin console produksi, dan `SUPER_ADMIN_*` di
   environment server.
2. Jalankan migrasi dan seed di database produksi.
3. Start API dengan `NODE_ENV=production`; pastikan guard tidak menggagalkan startup.
4. Login sebagai `super_admin`, buka menu Payment gateway, simpan kredensial, dan pilih gateway aktif.
5. Login sebagai `admin`, buat akun `branch_admin` per cabang.
6. Verifikasi webhook gateway memakai kredensial asli di staging sebelum production.
7. Jalankan smoke test dan cek `/health` dengan database, Redis, dan S3/MinIO hidup.
8. Jadwalkan backup database dan uji restore di staging atau production.
