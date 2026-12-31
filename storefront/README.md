# TEMBUS Storefront

Storefront pelanggan untuk backend `brand-store-app`. Aplikasi ini hanya UI: harga, stok, ongkir, status pesanan, dan pembayaran tetap dihitung dan disimpan backend.

## Menjalankan

```powershell
cd storefront
npm install
npm run dev
```

Dev server berjalan di `http://localhost:5174` dan mem-proxy `/api` ke `http://localhost:3000`. Jalankan backend `brand-store-app` lebih dulu.

Untuk menunjuk backend lain tanpa proxy:

```powershell
$env:VITE_API_BASE_URL = "https://api.contoh.com/api/v1"
npm run dev
```

Default `VITE_API_BASE_URL` adalah `/api/v1`.

## Alur pelanggan

- Katalog dengan pencarian dan muat lebih banyak.
- Detail produk: harga, diskon, stok, pilihan jumlah, wishlist, ketersediaan cabang, dan ulasan.
- Keranjang: ubah jumlah, hapus baris, kosongkan keranjang.
- Checkout: alamat pengiriman, pilih cabang pengirim yang punya stok semua produk, cek ongkir (3PL memakai kota dan kode pos, ondemand memakai koordinat dari tombol lokasi peramban), buat pesanan.
- Pembayaran: pilih metode dari `GET /payments/methods`, buat pembayaran, tampilkan instruksi manual bank/VA/URL, dan cek status berkala hingga lunas atau dibatalkan.
- Pesanan: daftar pesanan pelanggan, tautan pembayaran, dan tautan lacak bila AWB tersedia.
- Lacak paket: cari status berdasarkan nomor resi.
- Akun: data akun dan wishlist.
- Masuk dan daftar: hanya role `customer`. Akun staf ditolak dengan arahan ke TEMBUS Console; tantangan 2FA tidak menyimpan sesi.

## Perintah

| Perintah | Kegunaan |
| --- | --- |
| `npm run dev` | Dev server dengan proxy `/api` |
| `npm run build` | Typecheck lalu build produksi ke `dist/` |
| `npm run preview` | Menyajikan hasil build di port 4174 |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | ESLint flat config |
| `npm test` | Unit test dan SSR render test |

Test tidak butuh database atau backend hidup.

## Batasan saat ini

- Keranjang butuh login; belum ada keranjang tamu.
- Chips kategori tidak ditampilkan karena belum ada endpoint kategori publik.
- Varian produk belum ditampilkan karena varian tidak diekspos di kontrak publik produk.
- Detail pesanan disusun dari `GET /orders/my-orders?limit=100` karena belum ada route detail pesanan pelanggan.
- Backend menandai keranjang `converted` tanpa menghapus barisnya setelah checkout, jadi storefront memanggil `DELETE /cart` setelah order berhasil dibuat. Bila panggilan itu gagal, pelanggan masih bisa mengosongkan keranjang manual.
- Metode `manual_bank` menampilkan instruksi rekening dari respons pembayaran; verifikasi pembayaran manual tetap lewat proses backend yang ada.

## Struktur

```text
src/
  app/            QueryClient
  auth/           Provider sesi, guard login, tolak role non-customer
  components/     Shell, header, kartu produk, komponen UI dasar
  features/       Query dan komponen per domain (cart, checkout, config)
  lib/            HTTP client, sesi, format, status, tipe API
  pages/          Satu file per halaman
tests/            Unit test dan SSR render test
```
