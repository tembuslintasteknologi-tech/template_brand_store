# TEMBUS Production Readiness

Tanggal: 2026-12-30
Status: implementasi inti selesai dan terverifikasi statis plus unit test; verifikasi live DB dan browser masih menjadi gate rilis.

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

### Konfigurasi

Variabel environment baru atau diperjelas di `brand-store-app/.env.example`:

- `SUPER_ADMIN_EMAIL` dan `SUPER_ADMIN_PASSWORD` (opsional, dipakai seed).
- `TOTP_ENCRYPTION_KEY` wajib untuk menyimpan secret payment gateway dari console.
- `MIDTRANS_SERVER_KEY`, `MIDTRANS_IS_PRODUCTION`, dan kredensial Xendit dari console.

## Bukti verifikasi

Semua bukti perintah dicatat di `brand-store-app/VERIFY-LOG.md` blok tanggal 2026-12-30.

- Backend: `npx tsc --noEmit` exit 0, `npm run lint` 0 error, `npm test` lulus.
- Console: `npm run typecheck`, `npm run lint`, `npm test`, `npm run build` lulus.
- Unit test baru mencakup guard `super_admin`, enkripsi dan redaksi gateway, penolakan setting
  terlindungi, validasi akun cabang, serta penolakan webhook palsu.

## Gap yang sengaja belum diklaim selesai

- Verifikasi end-to-end dengan PostgreSQL dan Redis hidup belum dijalankan ulang pada perubahan ini.
- Verifikasi browser console dengan sesi login nyata belum dijalankan pada perubahan ini.
- Kredensial Midtrans dan Xendit asli tetap keputusan owner dan diisi lewat console atau environment.
- Metode pembayaran manual tetap memerlukan prosedur verifikasi admin di luar webhook publik.
- Item checklist lain yang sudah tercatat `[~]` dan butuh data manusia atau kredensial tetap di
  `TASK-CHECKLIST.md`.

## Urutan rilis

1. Isi `TOTP_ENCRYPTION_KEY` di environment server.
2. Jalankan migrasi dan seed, lalu isi `SUPER_ADMIN_EMAIL` dan `SUPER_ADMIN_PASSWORD` bila owner
   belum punya akun.
3. Login sebagai `super_admin`, buka menu Payment gateway, simpan kredensial, dan pilih gateway aktif.
4. Login sebagai `admin`, buat akun `branch_admin` per cabang.
5. Verifikasi webhook gateway memakai kredensial asli di staging sebelum production.
6. Jalankan verifikasi live DB, console, dan smoke test sesuai daftar gap di atas.
