# TEMBUS Admin Console

Console operasional TEMBUS untuk admin pusat dan admin cabang. Tahap 1 fokus pada dua hal: ringkasan penjualan pusat, dan pengelolaan gratis ongkir per cabang.

Aplikasi ini hanya UI. Semua aturan bisnis, izin, dan angka final tetap di backend `brand-store-app`.

## Menjalankan

```powershell
cd admin-console
npm install
npm run dev
```

Dev server berjalan di `http://localhost:5173` dan mem-proxy `/api` ke backend di `http://localhost:3000`.

Untuk menunjuk backend lain tanpa proxy:

```powershell
$env:VITE_API_BASE_URL = "https://api.contoh.com/api/v1"
npm run dev
```

Default `VITE_API_BASE_URL` adalah `/api/v1`, jadi mode proxy tidak butuh konfigurasi tambahan.

## Peran yang dilayani

| Peran | Yang bisa dibuka |
| --- | --- |
| `admin` (pusat) | Dashboard, monitoring subsidi semua cabang |
| `branch_admin` (cabang) | Rencana ongkir cabang sendiri, performa cabang |

Role lain ditolak saat login. Console tidak punya halaman pendaftaran, karena akun staf dibuat dari backend.

Halaman awal ditentukan scope yang diberikan server, bukan URL tetap. Akun tanpa scope melihat halaman `tanpa-akses` dengan penjelasan.

## Isi tahap 1

- **Dashboard pusat**: empat KPI total, tren 7/30/90 hari, daftar peringatan, pesanan terbaru.
- **Rencana ongkir** (cabang): daftar rencana, aktif/nonaktif, hapus, dan editor rencana.
- **Editor rencana**: pilih produk target, mode subsidi, biaya ongkir, plafon markup, lalu minta rekomendasi dari riwayat transaksi cabang.
- **Performa cabang**: ongkir diserap, markup kembali, selisih bersih, rasio pemulihan, rincian per rencana.
- **Monitoring pusat**: angka gabungan semua cabang dan rincian per cabang. Hanya baca, tanpa tombol persetujuan.

## Yang belum ada

- CRUD produk, pesanan, dan kurir. Storefront pelanggan ada di folder terpisah `storefront/`.
- Editor izin dan manajemen pengguna.
- Ekspor CSV atau PDF.
- Dark mode. Console sengaja satu tema supaya warna brand nanti cukup mengganti token.

## Struktur

```text
src/
  app/            QueryClient dan definisi route
  auth/           Provider sesi, guard login, guard scope
  components/     Shell, header, switch rentang, komponen UI dasar
  features/       Query dan komponen per domain (dashboard, permissions, subsidy)
  lib/            HTTP client, format angka, aturan izin, helper subsidi
  pages/          Satu file per halaman
  types/          Tipe payload API
tests/            Unit test dan SSR render test
```

## Perintah

| Perintah | Kegunaan |
| --- | --- |
| `npm run dev` | Dev server dengan proxy |
| `npm run build` | Typecheck lalu build produksi ke `dist/` |
| `npm run preview` | Menyajikan hasil build |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | ESLint flat config |
| `npm test` | Unit test dan SSR render test |

Test tidak butuh database atau backend hidup. Test menutup logika format, aturan izin, validasi form, HTTP client, dan render halaman login.

## Catatan operasional

- Rencana ongkir butuh cabang. Akun `branch_admin` tanpa `branchId` melihat peringatan, bukan daftar kosong yang membingungkan.
- Saat mengedit rencana lama, nama produk donor bisa tampil sebagai potongan ID. Backend menyimpan `appliedMarkups` hanya sebagai `productId`, jadi label lengkap tidak tersedia tanpa permintaan tambahan.
- Angka monitoring berasal dari pesanan yang sudah terjadi. Rencana yang sudah dihapus tetap muncul selama pesanannya masuk ke rentang tanggal.
- Satu pesanan memakai satu rencana. Pesanan lintas cabang tetap memakai ongkir normal.
- Semua nominal dalam Rupiah dan memakai format Indonesia.
