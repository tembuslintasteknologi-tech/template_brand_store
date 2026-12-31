# STORE-001: Storefront pelanggan TEMBUS

Status: COMPLETE (lokal; verifikasi provider pembayaran asli, ondemand geolocation, tracking sukses, dan viewport mobile tetap gap yang dicatat)
Tanggal: 2026-12-31

## Ringkasan

- Aplikasi baru `storefront/` (Vite + React 19 + TypeScript + TanStack Query 5 + React Router 7 + Tailwind v4) memakai API `brand-store-app` yang sudah ada tanpa perubahan backend.
- Halaman yang tersedia: beranda, katalog dengan pencarian dan muat lebih banyak, detail produk (harga, diskon, stok, jumlah, wishlist, ketersediaan cabang, ulasan), keranjang, checkout (alamat, cabang pengirim yang memiliki stok semua produk, cek ongkir 3PL dan ondemand via koordinat lokasi, buat pesanan), pembayaran (metode, buat pembayaran, instruksi manual bank/VA/URL, polling status), daftar pesanan, lacak paket, akun dan wishlist, masuk, daftar, halaman slug, dan 404.
- Auth hanya menerima role `customer`. Akun staf ditolak dengan pesan untuk memakai TEMBUS Console; respons tantangan 2FA tidak menyimpan sesi.
- Klien HTTP memakai CSRF double-submit (`csrf_token` cookie dan `X-CSRF-Token` header), Bearer token, dan refresh single-flight saat 401. Sesi disimpan di `localStorage` dengan kunci `tembus.store.session`.
- Ditemukan saat verifikasi live: backend menandai keranjang `converted` setelah checkout tanpa menghapus barisnya, sehingga keranjang lama tetap tampil dan ikut terbawa saat menambah produk berikutnya. Storefront memanggil `DELETE /cart` setelah order berhasil dibuat lalu menginvalidasi query keranjang. Bila panggilan gagal, pelanggan tetap dapat mengosongkan keranjang manual.
- Tombol "Pakai lokasi saya untuk ongkir ondemand" memakai `navigator.geolocation` dan mengirim `latitude`/`longitude` ke `GET /shipping/options` serta payload checkout. Bila izin lokasi ditolak, tampil catatan kesalahan dan pelanggan bisa memakai ongkir 3PL berbasis kota dan kode pos.
- `favicon.svg` ditambahkan dan dirujuk dari `index.html`; tab baru tidak lagi mencatat error 404 favicon.
- Regresi: `admin-console` tidak berubah dan seluruh pemeriksaan lulus; `brand-store-app` tidak diubah dan suite 965 test lulus.

## Cross-Layer Impact Map

| Surface | Decision | State | Evidence / Reason |
|---|---|---|---|
| Database | NO_IMPACT | - | Tidak ada perubahan skema atau migrasi. Verifikasi live memakai 23 migrasi yang sudah ada di PostgreSQL 17 sementara port 55432; direktori sementara dihapus setelah verifikasi. |
| Backend / API | NO_IMPACT | - | Tidak ada file `brand-store-app` yang diubah. Storefront memakai endpoint yang sudah ada: `site-config`, `banners`, `products`, `products/:slug`, `products/:slug/branches`, `products/:slug/reviews`, `cart`, `shipping/options`, `checkout`, `orders/my-orders`, `payments/methods`, `payments/create`, `payments/:orderId/status`, `logistics/track/:awb`, `wishlist`, `auth/login`, `auth/register`, `auth/logout`. Backend `npm test` 965 pass/80 suite. |
| Storefront | MUST_CHANGE | VERIFIED | Folder baru `storefront/` lengkap dengan halaman, auth customer, HTTP client, stylesheet token, favicon, test. `npm run typecheck`, `npm run lint`, `npm test` 27 pass, `npm run build` sukses. Live browser alur daftar/login sampai order, pembayaran manual bank, pesanan, lacak paket error state, 404, wishlist, keranjang kosong setelah checkout. |
| Admin console | NO_IMPACT | - | Tidak ada perubahan kode atau kontrak yang dipakai console. Regresi dijalankan: `npm run typecheck`, `npm run lint`, `npm test` 44 pass, `npm run build` sukses. |
| Design system / UI | MUST_CHANGE | VERIFIED | `storefront/src/styles.css` mendefinisikan token warna terang, focus-visible, dan reduced motion; komponen UI dasar di `storefront/src/components/ui` dipakai semua halaman. State loading, kosong, error, dan sukses ada di halaman data. Kontras dan keyboard mengikuti pola `admin-console`. Verifikasi visual lewat snapshot browser dan screenshot halaman checkout. Audit Lighthouse tidak tersedia di OpenCode desktop. |
| Config / env | NO_IMPACT | - | Tidak ada variabel wajib baru. `VITE_API_BASE_URL` opsional dengan default `/api/v1`; dev server mem-proxy `/api` ke `http://localhost:3000`. |
| Security / privacy | MUST_CHANGE | VERIFIED | Role non-customer ditolak sebelum sesi disimpan; tantangan 2FA tidak menyimpan sesi; CSRF bootstrap dan header pada request mutasi; Bearer token dan refresh single-flight; `safeNextPath` mencegah open redirect; tidak ada secret di source, test, atau evidence. Test HTTP dan render lulus; live browser login/register/logout dan request mutasi berhasil. |
| Tests | MUST_CHANGE | VERIFIED | `storefront/tests/http.test.ts`, `checkout.test.ts`, `format.test.ts`, `render.test.tsx` total 27 test lulus. |
| Docs / contracts | MUST_CHANGE | VERIFIED | `storefront/README.md`, `README.md`, `admin-console/README.md`, `docs/PRODUCTION-READINESS.md`, `TASK-CHECKLIST.md`, `brand-store-app/VERIFY-LOG.md`, dan dokumen ini. |
| Observability | NO_IMPACT | - | Tidak ada perubahan logging, metrik, atau tracing backend. Storefront hanya menampilkan error API dan state kegagalan di UI. |
| Events / queues / webhooks | NO_IMPACT | - | Tidak ada perubahan webhook atau queue. Pembayaran memakai polling status yang sudah ada; verifikasi webhook provider asli di luar cakupan task ini. |
| Notifications | NO_IMPACT | - | Tidak ada perubahan template atau pengiriman notifikasi. |
| Reports / analytics | NO_IMPACT | - | Tidak ada perubahan laporan atau query analitik. |
| Mobile / Android / iOS | NO_IMPACT | - | Tidak ada target mobile di repository ini; UI baru hanya web di `storefront/`. |

change_type: ADDITIVE

backward_compatibility: Tidak ada kontrak API, skema database, atau kode backend/console yang diubah. Aplikasi storefront berdiri sendiri dan memakai endpoint yang sudah ada; deployment dapat dilakukan tanpa mengubah klien lain. Satu-satunya efek samping terhadap backend adalah pemanggilan `DELETE /cart` setelah checkout dari storefront untuk membersihkan keranjang `converted`.

rollout_order: (1) pastikan API berjalan dengan database, Redis, dan seed katalog, (2) set `VITE_API_BASE_URL` bila storefront dan API berbeda origin, (3) build `storefront/` dengan `npm run build`, (4) sajikan `dist/` dengan fallback SPA ke `index.html`, (5) tambahkan origin storefront ke `CORS_ORIGIN` API bila cross-origin.

## Claims

| Claim | Label | Source |
|---|---|---|
| Storefront lulus typecheck, lint, 27 test, dan build produksi | VERIFIED | Output `npm run typecheck`, `npm run lint`, `npm test`, `npm run build` di `storefront/` 2026-12-31 (lihat bagian Verifikasi) |
| Regresi `admin-console` lulus dan tidak terpengaruh | VERIFIED | `npm run typecheck`, `npm run lint`, `npm test` 44 pass, `npm run build` di `admin-console/` 2026-12-31 |
| Backend tidak berubah dan suite lama tetap lulus | VERIFIED | `git status` hanya menambah `storefront/` dan dokumen; `npm test` di `brand-store-app/` 965 pass/80 suite |
| Alur daftar, login, katalog, detail produk, wishlist, keranjang, checkout, pembayaran manual bank, pesanan, lacak error, dan 404 berjalan di browser live | VERIFIED | Sesi browser OpenCode terhadap storefront 5174 dan API 3000 dengan PostgreSQL 17 sementara, Redis 56379, stub logistik 59110; data sintetis |
| Order uji total Rp 169.000 dengan ongkir JNE Regular Rp 20.000 berhasil dibuat | VERIFIED | Respons `POST /api/v1/checkout` 201 dan halaman `/pesanan/<orderId>` menampilkan total Rp 169.000, ongkir Rp 20.000, layanan JNE Regular |
| Pembayaran `manual_bank` menampilkan instruksi BCA dan status pending | VERIFIED | `POST /api/v1/payments/create` 201 dan halaman pembayaran menampilkan rekening BCA 1234567890 a.n. PT TEMBUS LINTAS TEKNOLOGI, batas 60 menit |
| Keranjang dikosongkan setelah checkout berhasil | VERIFIED | `DELETE /api/v1/cart` 200, `GET /api/v1/cart` kosong, header "Keranjang" tanpa hitungan setelah checkout kedua |
| Tidak ada console error di tab baru halaman pesanan | VERIFIED | `browser.console level=error` kosong; `GET /favicon.svg` 200 |
| Kuotasi ondemand via geolocation berjalan di browser | NOT_RUN | Tool browser tidak menyediakan override geolocation; hanya kuotasi 3PL yang diuji live lewat stub lokal |
| Status pembayaran lunas dan webhook Midtrans/Xendit asli | NOT_RUN | Butuh kredensial provider asli dan staging; order uji memakai `manual_bank` dan tetap pending |
| Tracking sukses dengan AWB nyata | NOT_RUN | Order uji belum lunas sehingga belum punya shipment/AWB; yang diuji hanya error state 404 untuk AWB palsu |
| Tampilan viewport mobile | NOT_RUN | Tool browser OpenCode tidak menyediakan emulasi viewport; stylesheet memakai kelas responsif Tailwind tetapi belum diukur di 390px |
| Audit aksesibilitas otomatis (Lighthouse) | NOT_RUN | `browser.lighthouse` mengembalikan `browser.unsupported` di OpenCode desktop |
| Versi dan klausul OWASP ASVS/WCAG terbaru | UNVERIFIED | Tidak ada verifikasi daring pada sesi ini |

## Verifikasi

Lingkungan live: PostgreSQL 17 sementara `127.0.0.1:55432` database `brand_store` (23 migrasi, seed admin dan katalog demo), Redis `127.0.0.1:56379`, stub logistik lokal `127.0.0.1:59110` (kuotasi, order, tariff), API `bun run src/index.ts` port 3000 dengan `TEMBUS_ONDEMAND_BASE_URL` dan `TEMBUS_AGGREGATOR_BASE_URL` menunjuk stub, Vite storefront port 5174. Semua akun, order, dan pembayaran adalah data sintetis sementara.

```powershell
cd storefront
npm run typecheck
# tsc --noEmit exit 0
npm run lint
# eslint src tests vite.config.ts exit 0
npm test
# tests 27, pass 27, fail 0
npm run build
# dist/index.html 0.64 kB, assets/index-C0WPLJRh.css 24.56 kB,
# assets/index-CKU0WLwp.js 376.52 kB, built exit 0

cd ..\admin-console
npm run typecheck
# tsc --noEmit exit 0
npm run lint
# eslint exit 0
npm test
# tests 44, pass 44, fail 0
npm run build
# assets/index-CTKYxg2t.css 26.10 kB, assets/index-BFoAyUyP.js 399.87 kB, built exit 0

cd ..\brand-store-app
npm test
# tests 965, suites 80, pass 965, fail 0
```

Live browser:

```text
Register siti.1798692016937@example.test -> redirect /masuk, email terisi, pesan "Pendaftaran berhasil"
Login -> sesi tersimpan, header menampilkan "Siti Aminah"
Beranda dan katalog -> Kaos TEMBUS Demo Rp 149.000 tampil
Pencarian zzzzzz -> state kosong "Produk tidak ditemukan" dan tombol "Lihat semua produk"
Detail produk -> tambah ke keranjang, wishlist toggle, cabang Gudang Utama/Bandung/Surabaya tampil
Keranjang -> item tampil, tombol jumlah dan kosongkan tersedia, state kosong tampil setelah dikosongkan
Checkout -> isi alamat Bandung, pilih TEMBUS Cabang Bandung, klik Cek ongkos kirim, opsi JNE Regular dan JNT Regular Rp 20.000 tampil
Buat pesanan -> redirect /pesanan/a79ac68a-f7ed-4aa3-ac79-54a6c1920c86, total Rp 169.000
Pembayaran manual_bank -> POST /api/v1/payments/create, instruksi BCA tampil, status pending, polling status berjalan
Pesanan saya -> ORD-1798692221200-374 tampil dengan total Rp 169.000, layanan JNE Regular, tujuan Bandung
Lacak TIDAKADA123 -> alert "Data resi gagal dimuat", pesan API "Shipment not found for this AWB"
Halaman /tidak-ada-halaman -> 404 "Halaman tidak ditemukan" dengan tautan katalog dan beranda
Akun -> data akun dan wishlist tampil, hapus wishlist menampilkan "Wishlist masih kosong"
Checkout kedua dengan akun yang sama -> POST /checkout 201, DELETE /cart 200, GET /cart kosong, header "Keranjang" tanpa hitungan
Tab baru /pesanan -> console error kosong, /favicon.svg 200
```

Pembersihan: proses API, Vite, stub logistik, Redis sementara, dan PostgreSQL sementara dihentikan; direktori sementara `C:\Users\yogis\AppData\Local\Temp\opencode\storefront-verify` dihapus; port 3000, 5174, 55432, 56379, dan 59110 bebas.

## Batas dan tindak lanjut

- Kuotasi ondemand via tombol geolocation belum dieksekusi di browser karena tool browser tidak menyediakan override geolocation. Logika pengiriman `latitude`/`longitude` ada di `CheckoutPage.tsx` dan divalidasi typecheck; uji API ondemand sudah dicakup suite backend.
- Pembayaran manual bank berhenti di status pending. Penyelesaian pembayaran dan webhook Midtrans/Xendit asli memerlukan kredensial provider dan staging milik owner.
- Tracking sukses memerlukan order yang sudah dibayar dan shipment/AWB nyata; yang terverifikasi hanya error state.
- Viewport mobile dan audit Lighthouse belum diuji karena keterbatasan tool browser OpenCode desktop.
- Backend belum membersihkan baris keranjang saat menandai `converted`; storefront menutupinya dengan `DELETE /cart`. Perbaikan permanen di backend dapat menjadi tugas terpisah bila diinginkan.
- Ukuran file: `CheckoutPage.tsx` 455 baris, `ProductPage.tsx` 392 baris, dan `OrderPaymentPage.tsx` 382 baris. Ketiganya dipertahankan sebagai satu komponen halaman yang kohesif karena state alur checkout, galeri/ulasan, dan polling pembayaran saling bergantung; pemecahan menjadi subkomponen dicatat sebagai follow-up bila file tumbuh lagi.
