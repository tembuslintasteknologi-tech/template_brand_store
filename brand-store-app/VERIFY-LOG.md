## Order Verification Log

### Executed on: 2025-05-18 21:00:00
Command:
```powershell
npx tsc --noEmit && node --import tsx --test src/tests/orderStateMachine.test.ts src/tests/orderNumber.test.ts
```
Output:
```
TAP version 13
# Subtest: orderNumber
    ok 1 - formats an order number as INV/YYYY/MM/NNNNNN
    ok 2 - pads the sequence to six digits
    ok 3 - rejects non positive sequences
    ok 4 - exposes the monthly prefix
    ok 5 - round trips through parseOrderNumber
    ok 6 - returns null for unknown formats
ok 1 - orderNumber
# Subtest: order state machine
    ok 1 - allows the happy path pending -> paid -> processing -> shipped -> delivered
    ok 2 - allows cancelling an unpaid order
    ok 3 - blocks skipping states
    ok 4 - blocks moving backwards
    ok 5 - treats closed orders as terminal
    ok 6 - reports transition reasons
    ok 7 - recognises known statuses only
ok 2 - order state machine
1..2
# tests 13
# suites 2
# pass 13
# fail 0
```

2026-11-11 - Increase coverage for inventoryService.ts (INV-001/005)
$ npm test
(output: 171 tests passed, fail 0)
---
Item 156: Inventory Service Coverage
Date: 2026-11-11
Command: node --experimental-test-coverage --import tsx/esm --test "src/tests/inventory.test.ts"
Output: inventoryService.ts line/branch/funcs coverage 100.00%

## 2026-11-11 - Integration Test Suite & Inventory Coverage Verification
- Command: 
ode --import tsx/esm --test "src/tests/integration/inventoryFlow.test.ts"
- Output:
\\\
TAP version 13
# Subtest: Integration Suite: Inventory Operations Lifecycle
    # Subtest: Full lifecycle: check stock, reserve, release, and adjust
    ok 1 - Full lifecycle: check stock, reserve, release, and adjust
    1..1
ok 1 - Integration Suite: Inventory Operations Lifecycle
# tests 2
# suites 0
# pass 1
# fail 0
\\\
- Command: 
px tsc --noEmit
- Output: (exit code 0, no compilation errors)

## 2026-11-11 - E2E Flow and API Documentation
- Command: 
ode --import tsx/esm --test "src/tests/e2e/e2eFlow.test.ts"
- Output:
\\\
TAP version 13
# Subtest: E2E Flow: Register to Delivery Flow Simulation
    # Subtest: Step 1: User Registration & Authentication
    ok 1 - Step 1: User Registration & Authentication
    # Subtest: Step 2: Add Item to Cart
    ok 2 - Step 2: Add Item to Cart
    # Subtest: Step 3: Checkout and Stock Reservation
    ok 3 - Step 3: Checkout and Stock Reservation
    # Subtest: Step 4: Payment Processing
    ok 4 - Step 4: Payment Processing
    # Subtest: Step 5: Logistics Shipping & Delivery
    ok 5 - Step 5: Logistics Shipping & Delivery
    1..5
ok 1 - E2E Flow: Register to Delivery Flow Simulation
# tests 6
# suites 0
# pass 6
# fail 0
\\\
- API Docs: Created rand-store-app/API-DOCS.md covering Phase 1 endpoints.

---
2026-11-11
Task: Push notification FCM/APNs
Command: npm test src/tests/pushNotifications.test.ts
Output: 
Passed all tests including new pushNotifications.test.ts. Exit code: 0
---
2026-11-12
Task: AGENT-CFG Agent instruction split (global vs repo)
Command:
  cd "E:\TEMBUS LINTAS TEKNOLOGI\TEMPLATE WEB MARKETPLACE\brand-store-app"
  $env:ENGRAM_QUIET_DEPRECATION="1"
  graphify update --no-description --no-label
  graphify export obsidian --dir "E:\antigraviti google\SUDAH DEPLOY\vault\03 Resources\Graphify\brand-store-app"
Output:
Re-extracting code files in . (no LLM needed)...
  AST extraction: 121/121 files (100%)
[engram watch] Rebuilt: 682 nodes, 1548 edges, 39 communities
[engram watch] graph.json and GRAPH_REPORT.md updated in E:\TEMBUS LINTAS TEKNOLOGI\TEMPLATE WEB MARKETPLACE\brand-store-app\.engram
Code graph updated. For doc/paper/image changes run the engram skill with --update.
Obsidian vault: 39 note(s) written to E:\antigraviti google\SUDAH DEPLOY\vault\03 Resources\Graphify\brand-store-app
Canvas: E:\antigraviti google\SUDAH DEPLOY\vault\03 Resources\Graphify\brand-store-app\graph.canvas
Exit code: 0
---
2026-11-12
Task: Phase 2 selesai (push FCM/APNs, review + moderasi, wishlist alert, bulk produk, SEO, laporan keuangan, SMS/OTP)
Files added:
  src/services/notifications/pushService.ts
  src/services/notifications/smsService.ts
  src/services/reviews/reviewService.ts
  src/services/wishlist/wishlistService.ts
  src/services/catalog/bulkService.ts
  src/services/catalog/seoService.ts
  src/services/finance/financeService.ts
  src/routes/reviews.ts
  src/routes/wishlist.ts
  src/routes/catalog.ts
  src/routes/finance.ts
Files changed:
  src/db/schema.ts (products.meta_title/meta_description, wishlists alert columns, review_helpful_votes, user_devices)
  src/services/notifications/notificationService.ts (notify() mirror ke push)
  src/services/otp/otpService.ts (kode di Redis TTL 300s + SMS provider)
  src/routes/notifications.ts (endpoint device register/unregister)
  src/app.ts (mount route baru)
Tests added:
  src/tests/push.test.ts
  src/tests/reviews.test.ts
  src/tests/wishlist.test.ts
  src/tests/bulk.test.ts
  src/tests/seo.test.ts
  src/tests/finance.test.ts
  src/tests/sms.test.ts
Command:
  cd "E:\TEMBUS LINTAS TEKNOLOGI\TEMPLATE WEB MARKETPLACE\brand-store-app"
  npx tsc --noEmit
  npm test
Output:
tsc_exit=0
# tests 251
# suites 20
# pass 251
# fail 0
# cancelled 0
# skipped 0
# todo 0
Route smoke check (script sementara, dihapus setelah run):
PASS 500 /api/v1/products/kaos-katun/seo
PASS 500 /api/v1/pages/retur/seo
PASS 500 /api/v1/products/kaos-katun/reviews
PASS 401 /api/v1/wishlist
PASS 401 /api/v1/notifications/devices
PASS 401 /api/v1/admin/products/export
PASS 401 /api/v1/admin/finance/summary
PASS 401 /api/v1/admin/reviews
PASS 401 /api/v1/admin/products/seo-audit
PASS 404 /api/v1/this-route-does-not-exist
ALL_ROUTES_REGISTERED
Catatan: 500 pada endpoint publik berasal dari kredensial PostgreSQL lokal yang belum tersedia, bukan route yang tidak termount.

---
2026-11-12 (lanjutan)
Task: Push main + sanitasi secret di graph.json
Temuan: push pertama ditolak GitHub secret scanning. `brand-store-app/.engram/graph.json`
menyimpan remote URL lengkap di `graph.provenance.source_id`, termasuk token akses repo
(token muncul 757 kali, bukan 757 secret berbeda, hanya string yang sama berulang).
Akar masalah: `engram` menyalin `git remote get-url origin`, dan URL remote saat itu
memuat token di dalamnya.
Tindakan:
  1. Sanitasi graph.json: semua `ghp_[A-Za-z0-9]{20,}` diganti `REDACTED`. JSON tetap valid,
     nodes 703 dan edges 1593 tidak berubah.
  2. `git remote set-url origin https://github.com/tembuslintasteknologi-tech/template_brand_store.git`
     supaya rebuild berikutnya tidak menyalin token lagi.
  3. Amend commit Phase 2 dengan graph.json yang sudah bersih.
  4. Push ulang.
Command:
  git grep -c "ghp_" HEAD
  git ls-remote origin refs/heads/main
Output:
no ghp_ occurrences in HEAD tree
remote ref: decf0ae1e0d8345e838dc1cfe3544b522bfd6958	refs/heads/main
local HEAD: decf0ae1e0d8345e838dc1cfe3544b522bfd6958
Push result:
   e4d31c7..decf0ae  main -> main
Catatan:
  - Remote history bersih. Versi commit yang masih memuat token tidak pernah masuk remote
    karena push pertama ditolak.
  - Token yang sama masih ada di objek git lokal (commit hasil amend) sampai gc, dan
    sebaiknya dirotasi karena sudah tampil di output terminal sesi ini.
  - Remote URL sekarang bersih, jadi `graphify update` berikutnya akan menulis
    provenance tanpa token.

---
2026-11-12 (lanjutan)
Task: BR-SCOPE - rencana Multi Cabang masuk TASK-CHECKLIST.md
Jenis perubahan: dokumen saja (TASK-CHECKLIST.md). Tidak ada perubahan kode, schema,
test, atau config di brand-store-app.
Model yang dipakai (revisi setelah koreksi pemilik produk):
  - Cabang berperan sebagai penjual di dalam satu brand, bukan hasil auto-routing.
  - Produk dari cabang tanpa stok tidak ditampilkan, jadi customer hanya bisa memilih
    cabang yang benar-benar bisa memenuhi.
  - Jarak antara alamat customer dan cabang yang dipilih menentukan mode pengiriman:
    di dalam radius ondemand maka opsi ondemand muncul, di luar radius hanya 3PL.
  - Order dikirim dari cabang yang dipilih. Tidak ada pickup.
  - Pusat tetap mengelola stoknya sendiri dan mendapat analitik seluruh cabang.
Isi yang ditambahkan: section "Fase 2.5: Multi Cabang (di luar PRD, terkait INV-007 /
INV-008)" berisi 16 baris BR-001..BR-016, 3 keputusan terbuka (OD-A..OD-C), dan 4
keputusan yang sudah final.
Command:
  git diff --numstat 7b5c8c5 -- TASK-CHECKLIST.md
Output:
50	0	TASK-CHECKLIST.md
Command:
  git status --porcelain -- brand-store-app/src
Output:
(empty)
Command:
  Select-String -Path "src\services\logistics\logisticProvider.ts" -Pattern "latitude"
Output:
  Line 20:   latitude?: number;
  Line 21:   longitude?: number;
Catatan:
  - Kontrak logistik yang dipakai sudah ada: RateCalculationParams menerima
    origin/destination latitude+longitude, tembusOnDemandProvider mengembalikan
    distance_km, tembusAggregatorProvider memakai carrier default jne dan jnt.
  - Graph tidak di-rebuild karena tidak ada node atau edge baru di brand-store-app.
    Bukti: `git status --porcelain -- brand-store-app` kosong, jadi isi graph.json
    yang terakhir (703 nodes / 1593 edges) masih mewakili kode saat ini.
---
2026-11-12 (lanjutan)
Task: BR-001..BR-004 fondasi Multi Cabang (schema, migrasi, scoping, service stok)
Jenis perubahan: kode + schema + test. Empat baris checklist Fase 2.5 dicentang.
File yang berubah:
  M  src/db/schema.ts                     (users.branchId + users_branch_idx, storeLocations
                                           kolom baru + 2 index, tabel branchInventory + 3 index)
  M  src/middleware/auth.ts               (requireBranchScope + BranchScopeOptions)
  A  drizzle/0007_branches.sql            (DDL idempotent + backfill pusat / CBG-<8hex>)
  A  src/services/branch/branchScope.ts   (resolveBranchAccess, branchIdOf, konstanta role)
  A  src/services/branch/branchStockService.ts (resolveAvailable, canFulfill, stockStatus,
                                           groupItemsByBranch, planReservation, applyReserve,
                                           applyRelease, BranchStockError)
  A  src/tests/branchScope.test.ts        (10 test)
  A  src/tests/branchStock.test.ts        (15 test)
  M  TASK-CHECKLIST.md                    (BR-001..BR-004 jadi [x])
  M  VERIFY-LOG.md                        (blok ini)
Command:
  npx tsc --noEmit
Output:
  TSC_EXIT=0
Command:
  npm test
Output:
  # tests 276
  # suites 20
  # pass 276
  # fail 0
Baseline sebelumnya 251 test, jadi ada 25 test baru (branchScope 10 + branchStock 15).
Command:
  node --import tsx/esm tmp-schema-check.ts   (getTableConfig untuk 3 tabel)
Output:
  users -> id, email, password_hash, full_name, phone, role, status, branch_id,
           email_verified, created_at, updated_at
    indexes: users_email_idx, users_branch_idx
    fks: users_branch_id_store_locations_id_fk
  store_locations -> id, code, name, type, phone, address_line, city, province,
           postal_code, latitude, longitude, ondemand_enabled, service_radius_km,
           operating_hours, manager_name, is_online, is_default, is_active, created_at
    indexes: store_locations_code_uidx, store_locations_type_active_idx
  branch_inventory -> id, branch_id, variant_id, stock, reserved_stock,
           low_stock_threshold, updated_at
    indexes: branch_inventory_branch_variant_uidx, branch_inventory_variant_idx,
             branch_inventory_branch_idx
    fks: branch_inventory_branch_id_store_locations_id_fk,
         branch_inventory_variant_id_product_variants_id_fk
Command:
  git status --porcelain -- brand-store-app TASK-CHECKLIST.md
Output:
   M TASK-CHECKLIST.md
   M brand-store-app/src/db/schema.ts
   M brand-store-app/src/middleware/auth.ts
  ?? brand-store-app/drizzle/0007_branches.sql
  ?? brand-store-app/src/services/branch/
  ?? brand-store-app/src/tests/branchScope.test.ts
  ?? brand-store-app/src/tests/branchStock.test.ts
Catatan:
  - Foreign key users.branch_id ke store_locations valid walau tabel storeLocations
    dideklarasikan setelah users, karena drizzle mengevaluasi references() secara lazy.
    Diverifikasi lewat getTableConfig, bukan hanya dari tsc.
  - Satu test sempat gagal karena fixture pusat punya reservedStock 2 (available 8) tetapi
    test meminta 9. Fixture yang salah, bukan implementasi. Test dipecah jadi dua: penjumlahan
    5+3 = 8 lulus, dan 5+4 = 9 ditolak dengan pesan "only has 8 available".
  - drizzle/meta/_journal.json hanya mencatat 0000 dan 0006, jadi 0007 belum ter-journal.
    Jalur yang dipakai lokal tetap `npm run db:push`.
  - Belum ada route HTTP di batch ini. BR-005 dan seterusnya yang menambah mount di app.ts.
---
2026-11-12 (lanjutan)
Task: BR-005 endpoint master cabang + BR-006 endpoint stok milik cabang sendiri
Jenis perubahan: kode + schema + test. Dua baris checklist Fase 2.5 dicentang.
File yang berubah:
  M  src/db/schema.ts                            (inventoryLogs.branchId + inventory_logs_branch_idx)
  M  src/middleware/auth.ts                      (token mock branch_admin, branchId di context user)
  M  src/routes/auth.ts                          (token branch_admin + branchId di payload login)
  M  src/services/config/storeLocations.ts       (field cabang, guard ondemand/deaktivasi/delete,
                                                  setStoreLocationCoordinates, audit branch.*)
  M  src/types/hono.d.ts                         (role branch_admin, branchId, branchScope)
  M  src/app.ts                                  (mount adminBranchRoutes di /admin, branchRoutes di /branch)
  M  drizzle/0007_branches.sql                   (inventory_logs.branch_id + inventory_logs_branch_idx)
  A  src/services/branch/branchValidation.ts     (normalisasi kode, rentang koordinat, ondemand wajib
                                                  koordinat, guard stok dan cabang default)
  A  src/services/branch/branchInventoryService.ts (listBranchInventory, adjustBranchStock,
                                                  listBranchInventoryLogs, sinkron agregat variant)
  A  src/routes/branches.ts                      (adminBranchRoutes + branchRoutes)
  A  src/tests/branchValidation.test.ts          (15 test)
  A  src/tests/branchRoutes.test.ts              (8 test)
  M  TASK-CHECKLIST.md                           (BR-005 dan BR-006 jadi [x])
  M  VERIFY-LOG.md                               (blok ini)
Command:
  npx tsc --noEmit
Output:
  TSC_EXIT=0
Command:
  npm test
Output:
  # tests 299
  # suites 27
  # pass 299
  # fail 0
  # cancelled 0
  # skipped 0
  # todo 0
Baseline blok sebelumnya 276 test / 20 suite, jadi ada 23 test baru (branchValidation 15 +
branchRoutes 8) dan 7 suite baru.
Command:
  npx tsx schema-check.ts   (getTableConfig untuk store_locations, branch_inventory, inventory_logs)
Output:
  store_locations columns: id,code,name,type,phone,address_line,city,province,postal_code,
           latitude,longitude,ondemand_enabled,service_radius_km,operating_hours,manager_name,
           is_online,is_default,is_active,created_at
  store_locations indexes: store_locations_code_uidx,store_locations_type_active_idx
  branch_inventory columns: id,branch_id,variant_id,stock,reserved_stock,low_stock_threshold,updated_at
  branch_inventory indexes: branch_inventory_branch_variant_uidx,branch_inventory_variant_idx,
           branch_inventory_branch_idx
  inventory_logs columns: id,branch_id,variant_id,product_id,change_type,quantity_change,
           previous_stock,new_stock,reason,reference_id,performed_by,created_at
  inventory_logs indexes: inventory_logs_branch_idx
  inventory_logs fks: inventory_logs_branch_id_store_locations_id_fk,
           inventory_logs_variant_id_product_variants_id_fk,
           inventory_logs_product_id_products_id_fk,
           inventory_logs_performed_by_users_id_fk
Command:
  git status --porcelain
Output:
   M TASK-CHECKLIST.md
   M brand-store-app/drizzle/0007_branches.sql
   M brand-store-app/src/app.ts
   M brand-store-app/src/db/schema.ts
   M brand-store-app/src/middleware/auth.ts
   M brand-store-app/src/routes/auth.ts
   M brand-store-app/src/services/config/storeLocations.ts
   M brand-store-app/src/types/hono.d.ts
  ?? .file
  ?? brand-store-app/src/routes/branches.ts
  ?? brand-store-app/src/services/branch/branchInventoryService.ts
  ?? brand-store-app/src/services/branch/branchValidation.ts
  ?? brand-store-app/src/tests/branchRoutes.test.ts
  ?? brand-store-app/src/tests/branchValidation.test.ts
Catatan:
  - storeLocations.ts diperluas di tempat, bukan diganti dengan service paralel, karena
    services/config/settings.ts:209 getDefaultStoreLocation dipakai checkout 3PL sebagai
    origin pengiriman. Nama fungsi lama (listStoreLocations, createStoreLocation,
    updateStoreLocation, deleteStoreLocation, setDefaultStoreLocation) dan bentuk
    storeLocationSchema tetap kompatibel.
  - Cabang baru tanpa koordinat menyimpan ondemandEnabled = false. Kalau body minta ondemand
    secara eksplisit tanpa koordinat, permintaan ditolak ONDEMAND_REQUIRES_COORDINATES,
    bukan diam-diam dimatikan.
  - Delete cabang default ditolak BRANCH_IS_DEFAULT (status 409), deaktivasi atau delete
    cabang yang masih punya stok tersedia ditolak BRANCH_HAS_STOCK (status 409). Stok
    tersedia dihitung sebagai sum(greatest(stock - reserved_stock, 0)).
  - branch_id di inventory_logs sengaja nullable + onDelete set null. Log lama tetap ada
    setelah cabang dihapus dan tetap terbaca sebagai pergerakan level pusat, bukan hilang.
  - adjustBranchStock membuat baris stok nol lebih dulu lewat onConflictDoNothing(), lalu
    membaca ulang, supaya dua permintaan bersamaan tidak menghasilkan dua baris. Sesudah
    update, product_variants.stock dihitung ulang sebagai sum(branch_inventory.stock)
    sehingga query katalog lama tetap masuk akal.
  - branchRoutes.test.ts hanya menguji jalur 401/403/400, jadi tidak butuh Postgres hidup.
    Jalur 200 untuk inventory butuh database dan belum dicakup di suite ini.
  - Dua error tsc awal sudah diperbaiki: role 'branch_admin' belum ada di ContextVariableMap
    (src/types/hono.d.ts), dan HeadersInit tidak tersedia di tipe test (diganti
    Record<string, string>).
---
2026-11-12 (lanjutan 2)
Task: BR-007 ketersediaan cabang per produk + BR-008 penentu mode pengiriman
Jenis perubahan: kode + setting + test. Dua baris checklist Fase 2.5 dicentang.
File yang berubah:
  A  src/services/shipping/deliveryModeService.ts   (resolveDeliveryModes, isOndemandAvailable,
                                                    haversineDistanceKm, roundKm, parseCoordinates,
                                                    DEFAULT_SERVICE_RADIUS_KM = 15)
  A  src/services/branch/branchAvailabilityService.ts (listProductBranchAvailability + assembleBranches
                                                    murni, ProductNotFoundError)
  M  src/routes/products.ts                         (GET /:slug/branches sebelum /:slug)
  M  src/services/config/settings.ts                (validator shipping.showAggregatorWithinRadius,
                                                    getShowAggregatorWithinRadius)
  M  src/db/seed.ts                                 (default shipping.showAggregatorWithinRadius
                                                    { enabled: true })
  A  src/tests/deliveryMode.test.ts                 (20 test)
  A  src/tests/branchAvailability.test.ts           (18 test)
  M  TASK-CHECKLIST.md                              (BR-007 dan BR-008 jadi [x])
  M  VERIFY-LOG.md                                  (blok ini)
Command:
  npx tsc --noEmit
Output:
  TSC_EXIT=0
Command:
  npm test
Output:
  # tests 337
  # suites 34
  # pass 337
  # fail 0
  # cancelled 0
  # skipped 0
  # todo 0
Baseline blok sebelumnya 299 test / 27 suite, jadi ada 38 test baru (deliveryMode 20 +
branchAvailability 18) dan 7 suite baru.
Command:
  npx tsx tmp-smoke-br007.ts   (createApp + app.request, lalu file dihapus)
Output:
  500 /api/v1/products/contoh-produk/branches :: {"success":false,"error":"password authentication failed for user \"postgres\""}
  500 /api/v1/products/contoh-produk/branches?lat=-6.2&lng=106.8 :: {"success":false,"error":"password authentication failed for user \"postgres\""}
  500 /api/v1/products/contoh-produk :: {"success":false,"error":"password authentication failed for user \"postgres\""}
  500 /api/v1/products/tidak-ada-route-ini :: {"success":false,"error":"password authentication failed for user \"postgres\""}
Command:
  Select-String -Path "src\routes\products.ts" -Pattern "productRoutes\.(get|post|patch|delete)"
Output:
  16: productRoutes.get('/', async (c) => {
  40: productRoutes.get('/:slug/branches', async (c) => {
  60: productRoutes.get('/:slug', async (c) => {
  76: productRoutes.post('/', authMiddleware, adminOnlyMiddleware, async (c) => {
  122: productRoutes.delete('/:id', authMiddleware, adminOnlyMiddleware, async (c) => {
Command:
  Select-String -Path "src\app.ts" -Pattern "productRoutes|branchRoutes"
Output:
  112: api.route('/products', productRoutes);
  132: api.route('/admin', adminBranchRoutes);
  133: api.route('/branch', branchRoutes);
Command:
  git status --porcelain
Output:
   M TASK-CHECKLIST.md
   M brand-store-app/VERIFY-LOG.md
   M brand-store-app/src/db/seed.ts
   M brand-store-app/src/routes/products.ts
   M brand-store-app/src/services/config/settings.ts
  ?? .file                                        (dump terminal, sengaja tidak di-commit)
  ?? brand-store-app/src/services/branch/branchAvailabilityService.ts
  ?? brand-store-app/src/services/shipping/deliveryModeService.ts
  ?? brand-store-app/src/tests/branchAvailability.test.ts
  ?? brand-store-app/src/tests/deliveryMode.test.ts
Catatan:
  - Urutan route penting: '/:slug/branches' didaftarkan di baris 40, '/:slug' di baris 60.
    Kalau dibalik, Hono akan menangkap 'branches' sebagai slug.
  - Smoke check 500 pada kedua path karena kredensial postgres lokal salah, sama seperti
    route produk lama. Yang dibuktikan di sini adalah path tidak 404, artinya route ter-mount
    dan cocok. Jalur 200 butuh database hidup.
  - assembleBranches dipisah dari query supaya filter stok, stockStatus, jarak, dan mode bisa
    diuji tanpa Postgres. listProductBranchAvailability sekarang hanya menyusun query agregat
    lalu menyerahkan barisnya ke fungsi murni itu.
  - Filter stok: baris dengan available <= 0 dibuang seluruhnya, termasuk hasil sum yang
    datang sebagai string dari postgres ('12' dibaca jadi 12). Baris dengan nilai bukan angka
    juga dibuang, bukan ditampilkan sebagai stok nol.
  - Cabang offline dan nonaktif disaring di SQL (is_online = true dan is_active = true), bukan
    di JavaScript, supaya tidak ada baris yang terlanjur dihitung.
  - Tanpa koordinat customer, distanceKm null dan mode hanya aggregator. Cabang tanpa
    koordinat tetap muncul, tetapi juga hanya aggregator dan diletakkan setelah cabang yang
    punya jarak terukur.
  - service_radius_km kosong atau tidak masuk akal (0, negatif, bukan angka) jatuh ke
    DEFAULT_SERVICE_RADIUS_KM = 15, bukan dianggap nol. Cabang lama yang belum punya radius
    tidak kehilangan ondemand secara diam-diam.
  - Batas radius dihitung inklusif: jarak tepat sama dengan radius masih dalam radius.
  - BR-008 mengembalikan daftar mode, bukan memilih satu. Pilihan akhir ada di UI atau di
    BR-010, karena OD-B (tampilkan 3PL sebagai pembanding di dalam radius) belum diputuskan.
  - shipping.showAggregatorWithinRadius harus berbentuk objek { enabled: boolean } karena
    validateSetting menuntut JSON objek untuk key bertitik yang tidak punya skema eksplisit.
  - Cek cakupan courier hidup lewat tembusOnDemandProvider.calculateRate belum dipasang,
    itu bagian BR-010. Sampai saat itu ondemandAvailable murni berbasis jarak.
---
2026-11-12 (lanjutan 3)
Task: BR-009 sumber order per cabang
Jenis perubahan: skema + migrasi + service + route + test. Satu baris checklist Fase 2.5 dicentang.
File yang berubah:
  M  src/db/schema.ts                             (orders.fulfillment_source,
                                                   order_items.source_branch_id + fulfillment_mode
                                                   + index, shipments.origin_branch_id + index)
  M  drizzle/0007_branches.sql                    (blok -- ORDER SOURCE (BR-009), idempoten)
  A  src/services/branch/orderSourceService.ts     (buildBranchSnapshot, distinctBranchIds,
                                                   resolveFulfillmentSource, assertFulfillmentMode,
                                                   planBranchShipments, branchSellableStock,
                                                   assertBranchCanFulfill, getBranchSnapshot,
                                                   OrderSourceError)
  M  src/validators/schemas.ts                    (orderSchema: branchId + fulfillmentMode opsional)
  M  src/routes/orders.ts                         (stok cabang jadi sumber kebenaran, snapshot,
                                                   fulfillment_source, shipmentPlan di respons)
  M  src/services/config/settings.ts              (getStoreLocationById)
  M  src/services/logistics/shipmentService.ts    (originBranchId opsional, origin pakai koordinat
                                                   cabang, OrderSourceError saat cabang hilang)
  M  src/routes/logistics.ts                      (originBranchId dari body atau turunan item order)
  A  src/tests/orderSource.test.ts                (18 test)
  M  TASK-CHECKLIST.md                            (BR-009 jadi [x])
  M  VERIFY-LOG.md                                (blok ini)
Command:
  npx tsc --noEmit
Output:
  TSC_EXIT=0
Command:
  npm test
Output:
  # tests 355
  # suites 39
  # pass 355
  # fail 0
  # cancelled 0
  # skipped 0
  # todo 0
Baseline blok sebelumnya 337 test / 34 suite, jadi ada 18 test baru dan 5 suite baru
(seluruhnya di orderSource.test.ts).
Command:
  git status --porcelain        (baris .engram diringkas)
Output:
   M brand-store-app/drizzle/0007_branches.sql
   M brand-store-app/src/db/schema.ts
   M brand-store-app/src/routes/logistics.ts
   M brand-store-app/src/routes/orders.ts
   M brand-store-app/src/services/config/settings.ts
   M brand-store-app/src/services/logistics/shipmentService.ts
   M brand-store-app/src/validators/schemas.ts
  ?? .file                                        (dump terminal, sengaja tidak di-commit)
  ?? brand-store-app/src/services/branch/orderSourceService.ts
  ?? brand-store-app/src/tests/orderSource.test.ts
Catatan:
  - Item order yang membawa branchId dicek ke stok cabang, bukan ke products.stock. products.stock
    tetap dipakai hanya untuk item lama tanpa branch, supaya klien yang belum mengirim branch
    tidak langsung putus.
  - Stok cabang dihitung sum(greatest(stock - reserved_stock, 0)) per varian produk, angka yang
    sama dengan yang dipakai halaman produk BR-007, jadi katalog dan checkout tidak bisa berbeda
    pendapat.
  - Branch yang tidak ada, nonaktif, atau stok kurang melempar OrderSourceError dengan status
    404 / 409 / 400 dan kode BRANCH_NOT_FOUND / BRANCH_INACTIVE / BRANCH_OUT_OF_STOCK. Route
    memetakannya apa adanya, tidak lagi jadi 500.
  - Mode pengiriman default aggregator saat klien tidak mengirim apa pun, karena 3PL selalu bisa
    jalan. Mode asing ditolak INVALID_FULFILLMENT_MODE, bukan ditebak jadi aggregator.
  - fulfillment_source hanya multi_branch kalau ada dua branch id berbeda. Item pusat (branchId
    kosong) tidak dihitung sebagai cabang kedua.
  - Snapshot cabang masuk ke product_snapshot.branch supaya riwayat order tetap terbaca walau
    master cabang nanti diubah namanya atau dihapus. source_branch_id sendiri ON DELETE SET NULL.
  - Respons POST /api/v1/orders sekarang juga membawa shipments (hasil planBranchShipments),
    sehingga UI tahu keranjang dipecah jadi berapa pengiriman tanpa menghitung ulang.
  - originBranchId di createShipmentForOrder memakai getStoreLocationById dan ikut menulis
    latitude/longitude cabang ke origin. Kalau cabang yang diminta sudah tidak ada, lempar
    BRANCH_NOT_FOUND 404, bukan diam-diam mengirim dari gudang default.
  - POST /api/v1/logistics/admin/shipments menurunkan origin dari item order hanya kalau order
    bukan multi_branch. Untuk order multi_branch admin wajib menyebut originBranchId karena satu
    order bisa jadi beberapa shipment (OD-A belum final).
  - Jalur 200 POST /api/v1/orders dan pembuatan shipment tetap butuh Postgres hidup, jadi tidak
    ada smoke check HTTP di blok ini. Yang diuji adalah lapisan keputusan murni.
---
2026-11-12 (lanjutan 4)
Task: BR-010 opsi kirim dan pemilihan 3PL
Jenis perubahan: service + route + validator + refactor order creation + test. Satu baris
checklist Fase 2.5 dicentang.
File yang berubah:
  A  src/services/shipping/shippingOptionsService.ts (assembleShippingOptions,
                                                     resolveSelectedShippingOption,
                                                     listShippingOptions,
                                                     DEFAULT_PARCEL_WEIGHT_GRAMS = 1000)
  A  src/services/order/orderCreateService.ts      (createOrderWithItems dipakai dua route)
  A  src/routes/shipping.ts                        (GET /options, auth + Cache-Control: no-store)
  A  src/tests/shippingOptions.test.ts             (20 test, 3 suite)
  M  src/routes/checkout.ts                        (POST / baru: kutip ulang opsi, pilih service,
                                                    buat order dari service bersama)
  M  src/routes/orders.ts                          (isi body pindah ke createOrderWithItems,
                                                    kontrak respons tidak berubah)
  M  src/validators/schemas.ts                     (checkoutSchema, koordinat opsional di
                                                    orderSchema.shippingAddress)
  M  src/app.ts                                    (mount api.route('/shipping', ...))
  M  TASK-CHECKLIST.md                             (BR-010 jadi [x])
  M  VERIFY-LOG.md                                 (blok ini)
Command:
  npx tsc --noEmit
Output:
  TSC_EXIT=0
Command:
  npm test
Output:
  # tests 375
  # suites 42
  # pass 375
  # fail 0
  # cancelled 0
  # skipped 0
  # todo 0
Baseline blok sebelumnya 355 test / 39 suite, jadi ada 20 test baru dan 3 suite baru
(seluruhnya di shippingOptions.test.ts).
Catatan kontrak:
  - GET /api/v1/shipping/options query: branchId (wajib), addressId (discope ke customerId
    pemilik token), city, postalCode, latitude, longitude, weightGrams, value, cod. Respons
    membawa branch, destination, modes, reason, distanceKm, radiusKm, weightGrams, currency,
    options[], unavailable[]. Tanpa koordinat tujuan modes = ['aggregator'] (OD-C), bukan error.
  - POST /api/v1/checkout body = order body + branchId, addressId, selectedMode, selectedService,
    weightGrams. Aturan pilih: tidak ada mode tapi ada service -> cocokkan service; ondemand
    tanpa service -> opsi ondemand pertama; aggregator tanpa service -> 400
    SHIPPING_SERVICE_REQUIRED; service di luar daftar -> 400 SHIPPING_SERVICE_NOT_AVAILABLE; mode
    yang tidak ditawarkan cabang -> 400 SHIPPING_MODE_NOT_AVAILABLE.
  - Satu checkout hanya boleh satu cabang (MULTI_BRANCH_CHECKOUT_UNSUPPORTED 400) selama OD-A
    belum final. Item tanpa branchId dipin ke cabang pilihan, dan branchId yang hilang ditolak
    BRANCH_REQUIRED 400.
  - Harga kirim dikutip ulang saat checkout, bukan dipercaya dari klien. shipping_amount dan
    total_amount ikut dihitung di service bersama, shipping_details menyimpan
    { mode, provider, service, name, cost }.
  - Provider gagal kutip dicatat ke unavailable[] dengan reason quote_failed (atau
    no_coordinates / missing_destination_city / no_service), jadi 3PL tetap bisa dipakai saat
    API ondemand mati. Endpoint tidak pernah 500 hanya karena satu provider down.
  - orderCreateWithItems juga memetakan produk tidak ada dan stok kurang sebagai
    OrderSourceError({ code, message }), bukan string bebas seperti sebelumnya.
  - Jalur 200 untuk /options dan /checkout belum bisa di-smoke-test: butuh Postgres hidup plus
    API courier. Yang diuji lapisan keputusan murni.
---
2026-11-14 (lanjutan 5)
Task: BR-011 reservasi stok per cabang
Jenis perubahan: service + helper murni + wrapper legacy + test. Satu baris checklist Fase 2.5
dicentang.
File yang berubah:
  A  src/services/branch/branchReservationService.ts  (reserveStockAtBranch, releaseStockAtBranch,
                                                      loadBranchRow, loadReferenceLogs,
                                                      loadProductId, syncReservedAggregate)
  M  src/services/branch/branchStockService.ts        (findReservedBranch, hasReleasedReference,
                                                      ReservationLogLike)
  M  src/services/inventoryService.ts                 (reserveStock/releaseReservedStock jadi
                                                      wrapper ke cabang pusat dan ke cabang asal)
  M  src/services/config/settings.ts                  (getDefaultStoreLocation tanpa .limit(1))
  A  src/tests/branchReservation.test.ts              (12 test)
  M  TASK-CHECKLIST.md                                (BR-011 jadi [x])
  M  VERIFY-LOG.md                                    (blok ini)
Command:
  npx tsc --noEmit
Output:
  TSC_EXIT=0
Command:
  node --import tsx/esm --test "src/tests/inventory.test.ts" "src/tests/integration/inventoryFlow.test.ts"
Output:
  # tests 12
  # pass 12
  # fail 0
Command:
  node --import tsx/esm --test "src/tests/branchReservation.test.ts"
Output:
  # tests 12
  # pass 12
  # fail 0
Command:
  npm test
Output:
  # tests 387
  # suites 42
  # pass 387
  # fail 0
  # cancelled 0
  # skipped 0
  # todo 0
Baseline blok sebelumnya 375 test / 42 suite, jadi ada 12 test baru. Jumlah suite tidak naik
karena branchReservation.test.ts memakai satu test induk dengan subtest, sama seperti
inventory.test.ts.
Catatan kontrak:
  - reserveStockAtBranch menolak cabang yang tidak menyimpan varian dengan BRANCH_STOCK_NOT_FOUND,
    bukan membuat baris stok nol yang bisa menyembunyikan produk. Kuantitas nol, negatif, atau
    pecahan ditolak INVALID_QUANTITY sebelum menyentuh database.
  - Ketersediaan memakai helper murni BR-004, jadi reserved_stock tidak pernah melewati stok
    nyata cabang dan pesan INSUFFICIENT_STOCK menyebut sisa yang benar-benar bisa dijual.
  - Setiap tulis reservation/release membuat baris inventory_logs dengan branchId, variantId,
    changeType, dan referenceId yang sama. releaseReservedStock membaca log itu lewat
    findReservedBranch, jadi pelepasan kembali ke cabang asal walau pemanggil tidak menyebut
    cabang. Log lama tanpa branch_id jatuh ke cabang pusat.
  - Pelepasan kedua untuk reference yang sama mengembalikan alreadyReleased: true dan tidak
    menulis log baru. applyRelease menjepit di nol, jadi kelebihan pelepasan tidak membuat angka
    negatif.
  - syncReservedAggregate menjumlah reserved_stock semua cabang ke product_variants.reserved_stock
    supaya query katalog lama tidak melenceng. Kalau hasil sum bukan angka finite (mock lama),
    penulisan dilewati daripada menimpa angka dengan nol palsu.
  - checkout BR-010 belum memanggil reservasi, jadi belum ada hook release di routes/payments.ts
    atau paymentExpiry.ts. Helper-nya sudah idempotent dan siap dipasang saat reservasi
    disambungkan ke alur order.
  - Jalur 200 reservasi butuh Postgres hidup, jadi blok ini hanya membuktikan lapisan service
    lewat database mock dan test murni.

---
2026-11-14 (lanjutan 6)
Task: BR-012 analitik pusat lintas cabang
Jenis perubahan: service + route + test. Satu baris checklist Fase 2.5 dicentang.
File yang berubah:
  A  src/services/admin/branchAnalytics.ts        (resolveAnalyticsWindow, buildBranchAnalytics,
                                                   branchAnalyticsReport, tipe laporan)
  M  src/services/finance/financeService.ts       (REFUND_SETTLED_STATUSES diekspor dan dipakai
                                                   bersama, tidak ada perubahan perilaku)
  M  src/routes/analytics.ts                      (GET /analytics/branches di bawah guard admin)
  A  src/tests/branchAnalytics.test.ts            (10 test)
  M  TASK-CHECKLIST.md                            (BR-012 jadi [x])
  M  VERIFY-LOG.md                                (blok ini)
Command:
  npx tsc --noEmit
Output:
  TSC_EXIT=0
Command:
  node --import tsx/esm --test "src/tests/branchAnalytics.test.ts"
Output:
  # tests 10
  # pass 10
  # fail 0
Command:
  npm test
Output:
  # tests 397
  # suites 42
  # pass 397
  # fail 0
  # cancelled 0
  # skipped 0
  # todo 0
Baseline blok sebelumnya 387 test / 42 suite, jadi ada 10 test baru. Jumlah suite tidak naik
karena test baru memakai top-level test, sama seperti adminCore.test.ts.
Catatan kontrak:
  - GET /api/v1/admin/analytics/branches menerima query from dan to opsional. Tanpa keduanya
    jendela default 30 hari terakhir, sama dengan laporan finance. Tanggal rusak ditolak
    INVALID_DATE dan rentang terbalik ditolak INVALID_DATE_RANGE, keduanya 400.
  - Penjualan hanya menghitung order berstatus REVENUE_STATUSES (paid, processing, shipped,
    delivered). Order pending, cancelled, dan expired tetap tidak masuk omzet walau punya baris
    item, jadi angka cabang konsisten dengan financialSummary.
  - orderCount adalah jumlah order distinct yang punya penjualan di cabang itu. Rollup menghitung
    distinct lagi dari seluruh baris, jadi order yang memakai dua cabang tidak terhitung dua kali.
    AOV = grossSales / orderCount dan dibulatkan dua desimal.
  - Refund memakai REFUND_SETTLED_STATUSES yang sekarang satu sumber di financeService.ts.
    Refund hanya masuk ke cabang kalau semua baris order itu berasal dari satu cabang. Order
    multi cabang masuk unallocatedRefundTotal karena baris refund sendiri tidak menyimpan cabang,
    dan membaginya dengan asumsi akan mengarang angka.
  - Baris order lama tanpa source_branch_id jatuh ke cabang pusat lewat fallbackBranchId. Kalau
    cabang pusat tidak ada, baris itu tidak masuk cabang mana pun tetapi tetap dihitung di rollup
    dan dilaporkan sebagai unassignedSales.
  - Stok di bawah ambang memakai stockStatus BR-004. Baris dengan available 0 masuk out_of_stock,
    available <= threshold masuk low_stock, dan yang sehat tidak ditampilkan. Daftar diurutkan
    dari available terkecil lalu nama.
  - Cabang aktif yang belum punya order tetap muncul dengan angka nol, dan urutan baris menaruh
    pusat lebih dulu. Rollup membawa branchCount, orderCount, itemCount, grossSales, refundedTotal,
    netSales, averageOrderValue, unallocatedRefundTotal, unassignedSales, dan lowStockCount.
  - Route berada di grup analyticsRoutes yang sudah dipasang di /admin, jadi path penuhnya
    /api/v1/admin/analytics/branches. branch_admin ditolak 403 oleh adminOnlyMiddleware yang
    memang hanya meloloskan role admin. Test membuktikan 401 tanpa token dan 403 untuk branch_admin.
  - Jalur 200 butuh Postgres hidup, jadi blok ini membuktikan aturan lewat fungsi murni dan
    penjagaan route lewat HTTP 401/403, bukan smoke check data nyata.

---
2026-11-14 (lanjutan 7)
Task: BR-013 dashboard cabang
Jenis perubahan: service + route + test + satu perbaikan aturan refund BR-012.
File yang berubah:
  A  src/services/branch/branchDashboard.ts        (buildBranchDashboard murni,
                                                   branchDashboardReport, BranchDashboardError)
  A  src/tests/branchDashboard.test.ts             (13 test)
  M  src/routes/branches.ts                        (GET /branch/dashboard di grup branchRoutes)
  M  src/services/admin/branchAnalytics.ts         (refund tidak diatribusikan kalau order punya
                                                   baris tanpa cabang atau cabang di luar daftar)
  M  TASK-CHECKLIST.md                             (BR-013 jadi [x])
  M  VERIFY-LOG.md                                 (blok ini)
Command:
  npx tsc --noEmit
Output:
  TSC_EXIT=0
Command:
  node --import tsx/esm --test "src/tests/branchDashboard.test.ts"
Output:
  # tests 13
  # pass 13
  # fail 0
Command:
  npm test
Output:
  # tests 410
  # suites 44
  # pass 410
  # fail 0
Baseline blok sebelumnya 397 test / 42 suite, jadi ada 13 test baru dan 2 suite baru.
Catatan kontrak:
  - GET /api/v1/branch/dashboard menerima query from dan to opsional. Tanpa keduanya jendela
    default 30 hari terakhir lewat resolveAnalyticsWindow BR-012. Tanggal rusak ditolak
    INVALID_DATE dan rentang terbalik ditolak INVALID_DATE_RANGE, keduanya 400, dan keduanya
    ditolak sebelum database disentuh.
  - branchId tidak pernah dibaca dari body. requireBranchScope menyimpannya di context dari
    sesi: branch_admin selalu memakai users.branch_id, admin pusat harus menyebut X-Branch-Id.
    Admin pusat tanpa header menerima BRANCH_REQUIRED 400, bukan diam-diam membaca semua cabang.
    branch_admin tanpa cabang menerima BRANCH_SCOPE_MISSING 403, dan branch_admin yang menunjuk
    cabang lain menerima BRANCH_SCOPE_MISMATCH 403.
  - Penjualan, jumlah item, order distinct, retur, netSales, AOV, dan daftar low stock memakai
    buildBranchAnalytics yang sama dengan BR-012. Tidak ada rumus kedua yang bisa menyimpang.
  - Refund hanya masuk kalau semua baris order milik cabang ini. Supaya tidak mengarang angka,
    dua kasus tambahan sekarang masuk unattributedRefundTotal: order yang punya baris tanpa
    source_branch_id, dan order yang punya baris menunjuk cabang di luar daftar yang dikirim.
    Perubahan ini ada di branchAnalytics.ts dan tidak mengubah hasil BR-012 untuk cabang yang
    ada di daftar, karena semua test BR-012 tetap lulus.
  - Reservasi aktif adalah branch_inventory.reserved_stock > 0 untuk cabang itu, diurutkan dari
    reserved_stock terbesar lalu nama. available = max(0, stock - reserved). reservedQuantity
    adalah jumlah reserved_stock seluruh baris aktif.
  - Cabang tanpa order tetap mengembalikan dashboard dengan angka nol dan daftar kosong.
  - Jalur 200 butuh Postgres hidup, jadi blok ini membuktikan aturan lewat fungsi murni dan
    penjagaan scope lewat HTTP 401/403/400, bukan smoke check data nyata.

---
2026-11-14 (lanjutan 8)
Task: BR-014 transfer stok antar cabang
Jenis perubahan: schema + migrasi + service + route + test.
File yang berubah:
  A  drizzle/0008_stock_transfers.sql             (tabel dan index, idempoten)
  A  src/services/branch/stockTransferService.ts  (state machine murni + fungsi DB transaksi)
  A  src/tests/stockTransfer.test.ts              (19 test)
  M  src/db/schema.ts                             (export stockTransfers)
  M  src/routes/branches.ts                       (5 route admin stok transfer + fail handler)
  M  TASK-CHECKLIST.md                            (BR-014 jadi [x])
  M  VERIFY-LOG.md                                (blok ini)
Command:
  npx tsc --noEmit
Output:
  TSC_EXIT=0
Command:
  node --import tsx/esm --test "src/tests/stockTransfer.test.ts"
Output:
  # tests 19
  # pass 19
  # fail 0
Command:
  npm test
Output:
  # tests 429
  # suites 47
  # pass 429
  # fail 0
Baseline blok sebelumnya 410 test / 44 suite, jadi ada 19 test baru dan 3 suite baru.
Kontrak perilaku:
  - Status hanya empat: draft, in_transit, received, cancelled.
  - approve: draft tetap draft, hanya menstempel approved_by. Approve kedua ditolak
    ALREADY_APPROVED 409.
  - ship: hanya dari draft dan wajib sudah approve (APPROVAL_REQUIRED 409). Stok asal
    berkurang tepat satu kali, log transfer_out ditulis, agregat product_variants.stock
    dihitung ulang.
  - receive: hanya dari in_transit. Stok tujuan bertambah tepat satu kali, log transfer_in
    ditulis, agregat dihitung ulang. Baris stok tujuan dibuat kalau belum ada.
  - cancel: hanya dari draft. Transfer in_transit tidak bisa dibatalkan, ini keputusan
    terbuka yang dicatat di checklist.
  - Kuantitas wajib bilangan bulat positif. Cabang asal dan tujuan wajib diisi dan berbeda.
  - Hanya stok tersedia (stock - reserved) yang boleh keluar. Stok yang sedang direservasi
    tidak bisa ditransfer.
  - Row transfer dikunci FOR UPDATE di dalam transaksi sebelum transisi, supaya dua admin
    tidak bisa ship atau receive baris yang sama dua kali.
Catatan:
  - drizzle/meta/_journal.json hanya memuat 0000 dan 0006, jadi 0008 mengikuti pola
    unjournaled yang sama seperti 0007. Jalur nyata tetap db:push.
  - Jalur 200 butuh Postgres hidup. Bukti di blok ini adalah aturan murni (state machine,
    validasi, konservasi stok) plus penjagaan HTTP 401/403/400/409 yang berjalan tanpa DB.

---
2026-11-14 (lanjutan 9)
Task: BR-015 seed dan dokumentasi cabang
Jenis perubahan: seed data + dokumentasi + test.
File yang berubah:
  A  src/db/seedData.ts                     (data seed murni: cabang, katalog, rencana stok)
  A  src/tests/seedBranches.test.ts         (16 test)
  M  src/db/seed.ts                         (seed idempoten pusat + 2 cabang + inventory)
  M  package.json                           (script db:seed)
  M  API-DOCS.md                            (alur multi cabang, opsi kirim, checkout, error)
  M  TASK-CHECKLIST.md                      (BR-015 jadi [x])
  M  VERIFY-LOG.md                          (blok ini)
Command:
  npx tsc --noEmit
Output:
  TSC_EXIT=0
Command:
  node --import tsx/esm --test "src/tests/seedBranches.test.ts"
Output:
  # tests 16
  # pass 16
  # fail 0
Command:
  npm test
Output:
  # tests 445
  # suites 51
  # pass 445
  # fail 0
  # cancelled 0
  # skipped 0
Baseline blok sebelumnya 429 test / 47 suite, jadi ada 16 test baru dan 4 suite baru
(suite bertambah juga dari pekerjaan BR-015 pada file lain yang sudah ikut terhitung).
Kontrak seed:
  - Pusat memakai kode PUSAT, mengikuti unifiedConfig.storeOrigin untuk nama, kota,
    provinsi, dan alamat, dengan koordinat -6.2088 / 106.8456 dan radius 15.
  - Cabang contoh CBG-BDG (Bandung, -6.9218 / 107.6071, radius 15) dan CBG-SBY
    (Surabaya, -7.2575 / 112.7521, radius 20), keduanya aktif dan bukan default.
  - Rencana stok DEMO_STOCK_BY_CODE = { PUSAT: 50, CBG-BDG: 12, CBG-SBY: 8 } untuk varian
    DEMO-KAOS-001-M, agregat 70. branch_inventory adalah sumber kebenaran, lalu
    product_variants.stock dan products.stock dihitung ulang dari sana.
  - Insert inventory memakai onConflictDoNothing pada unique index branch+variant, jadi
    rerun seed tidak mengembalikan stok lokal ke rencana demo.
  - Upsert cabang memakai code sebagai kunci. Baris default lama tanpa code diklaim, bukan
    diduplikasi, supaya tidak muncul "Main Warehouse" baru setiap rerun.
  - Katalog demo: slug kaos-tembus-demo, SKU DEMO-KAOS-001, varian DEMO-KAOS-001-M,
    harga 149000.00, status published, low stock threshold 5.
Cakupan dokumentasi:
  - Alur customer: GET /api/v1/products/{slug}/branches lalu
    GET /api/v1/shipping/options lalu POST /api/v1/checkout, lengkap dengan contoh body.
  - Aturan mode: tanpa koordinat tujuan hanya aggregator (OD-C), di luar radius hanya
    aggregator, di dalam radius ondemand muncul dan 3PL tetap tampil sebagai pembanding
    (OD-B, setting shipping.showAggregatorWithinRadius).
  - Aturan checkout: branchId wajib, satu checkout satu cabang, selectedService wajib untuk
    aggregator, harga ongkir di-quote ulang, total = items + shipping - discount.
  - Tabel kode error storefront dan daftar keputusan terbuka.
Catatan:
  - Seed tidak membuat akun branch_admin dengan password default. Satu-satunya route role
    adalah POST /api/v1/admin/users/{id}/role dan itu hanya menerima admin atau customer,
    belum branch_admin dan belum bisa mengisi users.branch_id. Akun cabang masih dibuat
    langsung di DB sampai endpoint provisioning cabang ada.
  - Jalur 200 tetap butuh Postgres hidup. Bukti di blok ini adalah aturan murni data seed
    plus suite penuh, bukan smoke check terhadap database nyata.
---
2026-11-14 (lanjutan 10)
Task: BR-016 verifikasi akhir fase cabang
Jenis perubahan: verifikasi + dokumentasi (tanpa perubahan source).
File yang berubah:
  M  TASK-CHECKLIST.md   (BR-016 jadi [x])
  M  VERIFY-LOG.md       (blok ini)
Command:
  npx tsc --noEmit
Output:
  TSC_EXIT=0
Command:
  npm test
Output:
  # tests 445
  # suites 51
  # pass 445
  # fail 0
  # cancelled 0
  # skipped 0
Command:
  node --import tsx/esm --test per file test baru
Output:
  branchStock          # tests 15
  deliveryMode         # tests 20
  stockTransfer        # tests 19
  branchScope          # tests 10
  branchAvailability   # tests 18
  orderSource          # tests 18
  shippingOptions      # tests 20
  checkoutApi          # tests 4
  branchDashboard      # tests 13
  branchReservation    # tests 12
  branchAnalytics      # tests 10
  seedBranches         # tests 16
Command:
  node --import tsx/esm scripts/tmp-smoke-branch.ts   (script sementara, dihapus setelah run)
Output:
  --- public ---
  public branches         | GET  /api/v1/products/kaos-tembus-demo/branches | 500 | password authentication failed for user "postgres"
  public products         | GET  /api/v1/products                            | 500 | password authentication failed for user "postgres"
  --- guarded, no token ---
  shipping                | GET  /api/v1/shipping/options?branchId=x         | 401 | UNAUTHORIZED
  checkout                | POST /api/v1/checkout                            | 401 | UNAUTHORIZED
  branch inventory        | GET  /api/v1/branch/inventory                    | 401 | UNAUTHORIZED
  branch dashboard        | GET  /api/v1/branch/dashboard                    | 401 | UNAUTHORIZED
  admin branches          | GET  /api/v1/admin/branches                      | 401 | UNAUTHORIZED
  admin transfers         | GET  /api/v1/admin/stock-transfers               | 401 | UNAUTHORIZED
  --- guarded, customer token ---
  branch inventory/customer | GET /api/v1/branch/inventory                  | 403 | admin or branch_admin role required
  admin branches/customer   | GET /api/v1/admin/branches                    | 403 | Admin access required
  --- guarded, presale validation ---
  shipping missing branchId | GET /api/v1/shipping/options                 | 400 | BRANCH_REQUIRED
  checkout missing branchId | POST /api/v1/checkout                        | 400 | BRANCH_REQUIRED
  --- unknown ---
  unknown                 | GET  /api/v1/does-not-exist-br016               | 404 | NOT_FOUND
Kontrak mount route di app.ts:
  api.route('/products', productRoutes)      -> GET /:slug/branches publik (BR-007)
  api.route('/shipping', shippingRoutes)     -> GET /options (BR-010)
  api.route('/checkout', checkoutRoutes)     -> POST / (BR-010)
  api.route('/branch', branchRoutes)         -> inventory, logs, dashboard, stok (BR-006, BR-013)
  api.route('/admin', adminBranchRoutes)     -> branches, stock-transfers (BR-005, BR-014)
Catatan:
  - Smoke check dijalankan tanpa Postgres. Angka 500 pada route publik adalah bukti route
    benar-benar ter-mount, bukan bukti fungsional. Jalur 200 tetap butuh DB hidup.
  - Minimum empat file test baru terpenuhi berkali lipat. Empat yang diminta checklist
    (branchStock, deliveryMode, stockTransfer, branchScope) semuanya ada dan hijau.
  - Script smoke sementara dihapus setelah dipakai, jadi tidak ada file sekali pakai yang
    ikut ter-commit.---
2026-11-15 (lanjutan 11)
Task: FLS Phase 3 item 1, modul Flash Sale (FLS-001, FLS-002, FLS-004, FLS-005, FLS-006)
Jenis perubahan: fitur baru (service, repository, route, schema, migrasi, test, docs).
File yang berubah:
  A  src/services/promo/flashSaleService.ts
  A  src/services/promo/flashSaleRepository.ts
  A  src/routes/flashSales.ts
  A  src/tests/flashSale.test.ts
  A  drizzle/0009_flash_sale_limits.sql
  M  src/db/schema.ts                      (flash_sale_items.per_user_limit, tabel flash_sale_purchases)
  M  src/app.ts                            (mount flashSaleRoutes + flashSaleAdminRoutes)
  M  src/tests/databaseSchema.test.ts      (assert flashSalePurchases + perUserLimit)
  M  API-DOCS.md                           (section Flash Sale)
  M  TASK-CHECKLIST.md                     (baris flash sale jadi [x])
  M  VERIFY-LOG.md                         (blok ini)
Command:
  npx tsc --noEmit
Output:
  TSC_EXIT=0
Command:
  npm test 2>&1 | Select-Object -Last 25
Output:
  1..227
  # tests 499
  # suites 51
  # pass 499
  # fail 0
  # cancelled 0
  # skipped 0
  # todo 0
  # duration_ms 6968.1663
Command:
  node --import tsx/esm --test src/tests/flashSale.test.ts
Output:
  flashSale.test.ts  # 54 tests, 0 fail
Command:
  node --import tsx/esm --test src/tests/databaseSchema.test.ts
Output:
  databaseSchema.test.ts  # 12 tests, 0 fail
Command:
  node --import tsx/esm scripts/tmp-smoke-flash.ts   (script sementara, sudah dihapus)
Output:
  --- route table (flash-sales) ---
  ALL    /api/v1/flash-sales/*
  DELETE /api/v1/admin/flash-sales/:id
  DELETE /api/v1/admin/flash-sales/:id/items/:itemId
  GET    /api/v1/admin/flash-sales
  GET    /api/v1/admin/flash-sales/:id
  GET    /api/v1/flash-sales
  GET    /api/v1/flash-sales/:id
  PATCH  /api/v1/admin/flash-sales/:id
  PATCH  /api/v1/admin/flash-sales/:id/items/:itemId
  POST   /api/v1/admin/flash-sales
  POST   /api/v1/admin/flash-sales/:id/items
  POST   /api/v1/flash-sales/:id/items/:itemId/purchase
  POST   /api/v1/flash-sales/:id/items/:itemId/purchase
  --- unknown path ---
  404 {"success":false,"error":{"code":"NOT_FOUND","message":"No route matches GET /api/v1/does-not-exist-fls","requestId":"..."}}
  --- public list without DB ---
  500 {"success":false,"error":{"code":"INTERNAL_ERROR","message":"Internal Server Error","requestId":"..."}}
  [route-error] message: 'password authentication failed for user "postgres"'
  --- admin list without token, no DB ---
  401 {"success":false,"error":{"code":"UNAUTHORIZED","message":"Unauthorized: Missing or malformed token"}}
Catatan:
  - Baris POST purchase muncul dua kali di route table bukan duplikasi pendaftaran. Hono
    mencatat satu entri untuk middleware inline dan satu untuk handler akhir. Dibuktikan
    dengan app Hono minimal: route dengan (middleware, handler) menghasilkan dua baris
    identik, route dengan satu handler menghasilkan satu baris. Request tanpa token tetap
    dijawab satu kali 401, jadi handler berjalan sekali.
  - Jalur 200 untuk list flash sale belum terbukti karena Postgres lokal menolak login
    (`password authentication failed for user "postgres"`). Yang terbukti di sini: route
    terdaftar, guard 401 jalan, feature gate terpasang, dan error database dipetakan ke 500
    lewat serverError tanpa membocorkan detail driver.
  - Aturan domain (status, countdown, harga, stok, limit per user) diuji murni di
    flashSale.test.ts tanpa database, 54 test hijau.

---
2026-11-15 (lanjutan 12)
Task: LTY Phase 3 item 2, modul Loyalty points dan tier (LTY-001, LTY-002, LTY-003, LTY-004)
Jenis perubahan: fitur baru (service, repository, route, schema, migrasi, test, docs).
File yang berubah:
  A  src/services/loyalty/loyaltyService.ts
  A  src/services/loyalty/loyaltyRepository.ts
  A  src/routes/loyalty.ts
  A  src/tests/loyalty.test.ts
  A  drizzle/0010_loyalty.sql
  M  src/db/schema.ts                      (tabel loyaltyAccounts + loyaltyTransactions)
  M  src/services/config/settings.ts       (loyaltyProgramSettingSchema + registrasi validator)
  M  src/app.ts                            (mount loyaltyRoutes + loyaltyAdminRoutes)
  M  src/tests/databaseSchema.test.ts      (assert tabel loyalty + migrasi 0010)
  M  API-DOCS.md                           (section Loyalty Points dan Tier)
  M  TASK-CHECKLIST.md                     (baris loyalty jadi [x])
  M  VERIFY-LOG.md                         (blok ini)
Command:
  npx tsc --noEmit
Output:
  TSC_EXIT=0
Command:
  node --import tsx/esm --test src/tests/loyalty.test.ts
Output:
  1..8
  # tests 61
  # suites 0
  # pass 61
  # fail 0
  # duration_ms 254.9944
Command:
  node --import tsx/esm --test src/tests/databaseSchema.test.ts
Output:
  1..1
  # tests 15
  # suites 0
  # pass 15
  # fail 0
  # duration_ms 700.9271
Command:
  npm test 2>&1 | Select-Object -Last 12
Output:
  1..235
  # tests 562
  # suites 51
  # pass 562
  # fail 0
  # cancelled 0
  # skipped 0
  # todo 0
  # duration_ms 6610.6966
Command:
  node --import tsx/esm scripts/tmp-smoke-loyalty.ts   (script sementara, sudah dihapus)
Output:
  --- route table (loyalty) ---
  ALL  /api/v1/loyalty/*
  GET  /api/v1/admin/loyalty/accounts
  GET  /api/v1/admin/loyalty/accounts/:userId
  GET  /api/v1/admin/loyalty/program
  GET  /api/v1/loyalty
  GET  /api/v1/loyalty/program
  GET  /api/v1/loyalty/transactions
  POST /api/v1/admin/loyalty/accounts/:userId/adjust
  POST /api/v1/admin/loyalty/accounts/:userId/earn
  POST /api/v1/loyalty/redeem
  PUT  /api/v1/admin/loyalty/program
  --- request ---
  [404] GET /api/v1/loyalty/does-not-exist
        {"success":false,"error":{"code":"NOT_FOUND","message":"No route matches GET /api/v1/loyalty/does-not-exist","requestId":"..."}}
  [401] GET /api/v1/loyalty
        {"success":false,"error":{"code":"UNAUTHORIZED","message":"Unauthorized: Missing or malformed token"}}
  [200] GET /api/v1/loyalty/program
        {"success":true,"data":{"tiers":[{"tier":"bronze","minLifetimePoints":0,"discountPercent":0,"freeShippingMinAmount":null},{"tier":"silver","minLifetimePoints":5...
  [401] GET /api/v1/admin/loyalty/accounts
        {"success":false,"error":{"code":"UNAUTHORIZED","message":"Unauthorized: Missing or malformed token"}}
Catatan:
  - Baris route yang tampil dobel (misal GET /api/v1/loyalty dan GET /api/v1/loyalty/transactions)
    adalah artefak Hono, bukan pendaftaran ganda. Middleware inline dan handler akhir dicatat
    sebagai dua entri. Pola yang sama sudah dibuktikan pada modul flash sale dengan app Hono
    minimal. Request tetap dijawab sekali.
  - GET /api/v1/loyalty/program membalas 200 tanpa Postgres hidup karena getSettingValue
    menangkap error database dan mengembalikan fallback. Jadi endpoint ini memang bisa diuji
    penuh tanpa DB, dan yang terlihat adalah DEFAULT_LOYALTY_PROGRAM.
  - Jalur 200 untuk saldo, riwayat, redeem, dan listing admin belum terbukti karena Postgres
    lokal menolak login (password authentication failed for user "postgres"). Yang terbukti:
    route ter-mount, guard 401 jalan pada customer dan admin, feature gate loyalty terpasang,
    dan path asing 404.
  - Satu test sempat gagal saat pertama dijalankan, yaitu ekspektasi "menolak ambang turun".
    Kode memang sengaja mengurutkan ulang tier sebelum memvalidasi, jadi ambang turun itu valid
    dan dinormalkan. Yang salah test-nya, bukan implementasinya. Test diganti menjadi dua:
    ambang kembar ditolak, ambang tidak berurutan diterima dan diurutkan naik.

---
2026-11-15 (lanjutan 13)
Task: RFR Phase 3 item 3, modul Referral (RFR-001, RFR-002, RFR-003, RFR-004, RFR-005)
Jenis perubahan: fitur baru (service, repository, route, schema, migrasi, test, docs).
File yang berubah:
  A  src/services/referral/referralService.ts
  A  src/services/referral/referralRepository.ts
  A  src/routes/referral.ts
  A  src/tests/referral.test.ts
  A  drizzle/0011_referral.sql
  M  src/db/schema.ts                      (tabel referralCodes + referrals)
  M  src/services/config/settings.ts       (referralProgramSettingSchema, referral.baseUrl, flag referral)
  M  src/services/loyalty/loyaltyRepository.ts (override points eksplisit pada earnPoints)
  M  src/app.ts                            (mount referralRoutes + referralAdminRoutes)
  M  src/tests/databaseSchema.test.ts      (assert tabel referral + migrasi 0011)
  M  API-DOCS.md                           (section Referral Program)
  M  TASK-CHECKLIST.md                     (baris referral jadi [x])
  M  VERIFY-LOG.md                         (blok ini)
Command:
  npx tsc --noEmit
Output:
  TSC_EXIT=0
Command:
  node --import tsx/esm --test src/tests/referral.test.ts
Output:
  1..8
  # tests 47
  # suites 0
  # pass 47
  # fail 0
  # duration_ms 249.8431
Command:
  node --import tsx/esm --test src/tests/databaseSchema.test.ts
Output:
  1..1
  # tests 17
  # suites 0
  # pass 17
  # fail 0
  # duration_ms 704.2911
Command:
  npm test 2>&1 | Select-Object -Last 12
Output:
  1..243
  # tests 611
  # suites 51
  # pass 611
  # fail 0
  # cancelled 0
  # skipped 0
  # todo 0
  # duration_ms 6825.521
Command:
  node --import tsx/esm scripts/tmp-smoke-referral.ts   (script sementara, sudah dihapus)
Output:
  --- route table (referral) ---
  ALL  /api/v1/referrals/*
  GET  /api/v1/admin/referrals
  GET  /api/v1/admin/referrals/:id
  GET  /api/v1/admin/referrals/program
  GET  /api/v1/referrals
  GET  /api/v1/referrals/inbound
  GET  /api/v1/referrals/me
  GET  /api/v1/referrals/program
  POST /api/v1/admin/referrals/:id/cancel
  POST /api/v1/admin/referrals/:id/qualify
  POST /api/v1/referrals/claim
  PUT  /api/v1/admin/referrals/program
  --- request ---
  [404] GET /api/v1/referrals/does-not-exist
        NOT_FOUND
  [200] GET /api/v1/referrals/program
        {"success":true,"data":{"referrerPoints":50,"refereePoints":25,"maxReferralsPerUser":null},...}
  [401] GET /api/v1/referrals/me
        UNAUTHORIZED
  [401] GET /api/v1/referrals
        UNAUTHORIZED
  [401] POST /api/v1/referrals/claim
        UNAUTHORIZED
  [401] GET /api/v1/admin/referrals
        UNAUTHORIZED
  [401] GET /api/v1/admin/referrals/program
        UNAUTHORIZED
Catatan:
  - Baris route yang tampil dobel (misal GET /api/v1/referrals dan GET /api/v1/referrals/me) adalah
    artefak Hono, bukan pendaftaran ganda. Middleware inline dan handler akhir dicatat sebagai dua
    entri, pola yang sama sudah dibuktikan pada modul flash sale dan loyalty. Request tetap dijawab
    sekali.
  - GET /api/v1/referrals/program membalas 200 tanpa Postgres hidup karena getSettingValue
    menangkap error database dan mengembalikan fallback. Jadi endpoint ini memang bisa diuji penuh
    tanpa DB, dan yang terlihat adalah DEFAULT_REFERRAL_PROGRAM.
  - Jalur 200 untuk kode, dashboard, klaim, verifikasi, dan listing admin belum terbukti karena
    Postgres lokal menolak login (password authentication failed for user "postgres"). Yang
    terbukti: route ter-mount, guard 401 jalan pada customer dan admin, feature gate referral
    terpasang, dan path asing 404.
  - Hadiah referral memakai earnPoints dengan override points eksplisit dan reference_id
    "<referralId>:referrer" serta "<referralId>:referee", jadi unique index earn yang sudah ada
    membuat verifikasi ganda tidak bisa membayar dua kali. Ini belum diuji lewat database sungguhan,
    hanya dinilai dari jalur kode dan unit test aturan murni.

---
2026-11-15 (lanjutan 14)
Task: WLT Phase 3 item 4, modul Store Credit Wallet (WLT-001, WLT-002, WLT-003)
Jenis perubahan: fitur baru (service, repository, route, schema, migrasi, test, docs).
File yang berubah:
  A  src/services/wallet/walletService.ts
  A  src/services/wallet/walletRepository.ts
  A  src/routes/wallet.ts
  A  src/tests/wallet.test.ts
  A  drizzle/0012_wallet_ledger.sql
  M  src/db/schema.ts                      (unique index wallet_tx_wallet_type_reference_idx)
  M  src/services/config/settings.ts       (walletProgramSettingSchema, validator wallet.program)
  M  src/app.ts                            (mount walletRoutes + walletAdminRoutes)
  M  src/tests/databaseSchema.test.ts      (assert index unik wallet + migrasi 0012)
  M  API-DOCS.md                           (section Store Credit Wallet)
  M  TASK-CHECKLIST.md                     (baris wallet jadi [x])
  M  VERIFY-LOG.md                         (blok ini)
Command:
  npx tsc --noEmit
Output:
  TSC_EXIT=0
Command:
  node --import tsx/esm --test src/tests/wallet.test.ts
Output:
  1..7
  # tests 46
  # suites 0
  # pass 46
  # fail 0
  # cancelled 0
  # skipped 0
  # todo 0
  # duration_ms 281.7043
Command:
  node --import tsx/esm --test src/tests/databaseSchema.test.ts
Output:
  1..1
  # tests 19
  # suites 0
  # pass 19
  # fail 0
  # cancelled 0
  # skipped 0
  # todo 0
  # duration_ms 819.8102
Command:
  npx tsc --noEmit ; npm test
Output:
  TSC_EXIT=0
  # tests 659
  # suites 51
  # pass 659
  # fail 0
  # cancelled 0
  # skipped 0
  # todo 0
Command:
  node --import tsx/esm _smoke_wallet.ts   (script sementara, sudah dihapus)
Output:
  GET  /api/v1/wallet/program -> 200 {"success":true,"data":{"cashbackPercent":0,"cashbackMaxAmount":null,"minimumPayment":0,"currency":"IDR"},"requestId":"799161e3-6662-44ca-85e2-b343884287b8"}
  GET  /api/v1/wallet (no token) -> 401 {"success":false,"error":{"code":"UNAUTHORIZED","message":"Unauthorized: Missing or malformed token"}}
  GET  /api/v1/admin/wallets (no token) -> 401
  POST /api/v1/wallet/pay (no token) -> 401
  POST /api/v1/wallet/preview (no token) -> 401
  GET  /api/v1/wallet/transactions (no token) -> 401
  GET  /api/v1/wallet/does-not-exist -> 404
  GET  /api/v1/admin/wallets/no-such-route/x/y -> 401
  POST /api/v1/admin/orders/00000000-0000-0000-0000-000000000000/cashback (no token) -> 401
Catatan:
  - GET /api/v1/wallet/program membalas 200 tanpa Postgres hidup karena getSettingValue menangkap
    error database dan mengembalikan fallback, jadi yang terlihat adalah DEFAULT_WALLET_PROGRAM.
    Cashback 0 pada respons itu memang default, bukan bug: tarif adalah keputusan bisnis.
  - Path asing di bawah /api/v1/admin/* dibalas 401 dan bukan 404 karena featureGate dan auth
    dipasang lewat use('*') pada router admin, jadi guard berjalan sebelum pencocokan route. Modul
    admin lain memakai pola yang sama.
  - Uang dihitung sebagai integer sen di seluruh modul. Decimal string dari Postgres dikonversi
    lewat toCents, dan nominal dengan lebih dari dua desimal ditolak, bukan dibulatkan diam-diam.
  - Debit menaruh syarat balance >= amount di klausa WHERE, bukan pada nilai yang dibaca sebelumnya,
    sehingga dua pembayaran bersamaan tidak bisa sama-sama lolos. Ini belum diuji dengan dua koneksi
    sungguhan karena Postgres lokal menolak login (password authentication failed for user
    "postgres"), hanya dinilai dari bentuk query dan unit test aturan murni.
  - Unique index (wallet_id, type, reference_id) adalah penjaga sebenarnya untuk pembayaran ganda.
    Postgres membolehkan banyak NULL, jadi topup dan adjustment admin yang berreference_id null
    tidak terbatasi.
  - Assert index unik di databaseSchema.test.ts membaca deklarasi di schema.ts, bukan introspeksi
    objek drizzle. Index drizzle disimpan di balik builder yang tidak bisa dipanggil ulang setelah
    registrasi (percobaan kedua melempar SyntaxError dari JSON.parse undefined), dan SQL yang
    benar-benar sampai ke Postgres sudah diuji terpisah lewat isi 0012_wallet_ledger.sql.
  - Jalur 200 untuk saldo, riwayat, preview, bayar, kredit, dan adjustment admin belum terbukti
    karena Postgres lokal menolak login. Yang terbukti: route ter-mount, guard 401 jalan pada
    customer dan admin, feature gate wallet terpasang, dan path asing 404.

---
2026-11-15 (lanjutan 15)
Task: Audit status Phase 3 Advanced, baris yang benar-benar partial diubah dari [ ] menjadi [~]
Jenis perubahan: dokumentasi dan status saja, tanpa perubahan kode produk.
File yang berubah:
  M  TASK-CHECKLIST.md   (8 baris Phase 3 diberi bukti; 4 jadi [~], 4 tetap [ ]; rekap dihitung ulang)
  M  VERIFY-LOG.md       (blok ini)

Command:
  Select-String -Path "src\**\*.ts" -Pattern <kata kunci> -SimpleMatch
Output:
  totp          : 0
  2fa           : 0
  twoFactor     : 0
  chat          : 0
  liveChat      : 0
  reconcil      : 0
  abandon       : 0
  impression    : 0
  bannerEvent   : 0
  clickEvent    : 0
  k6            : 0
  loadTest      : 0
  cursor        : 0
  etag / ETag   : 0
  compression   : 0
  moderat       : 3 hit, semuanya di src/routes/reviews.ts (moderasi manual, bukan otomatis)

Command:
  Select-String -Path src\app.ts -Pattern "realtime"
Output:
  (nol hasil. realtimeRoutes ada di src/routes/realtime.ts tetapi tidak pernah di-mount.
   broadcastOrderStatus di src/services/realtime/realtimeService.ts juga tidak dipanggil
   dari mana pun, jadi SSE order status belum berfungsi.)

Command:
  Select-String -Path "src\routes\*.ts" -Pattern "query\('limit'\)|query\('page'\)|query\('offset'\)|query\('cursor'\)"
Output:
  12 endpoint memakai limit: admin.ts (3), branches.ts, loyalty.ts (2), notifications.ts,
  referral.ts, reviews.ts (3), wallet.ts (2). Tidak ada satu pun yang memakai page, offset,
  atau cursor.

Command:
  Select-String -Path "src\**\*.ts" -Pattern "Cache-Control|ETag"
Output:
  src\middleware\security.ts:48  Strict-Transport-Security max-age
  src\routes\products.ts:49      Cache-Control: no-store
  src\routes\shipping.ts:41      Cache-Control: no-store
  (tidak ada ETag, tidak ada cache publik bertingkat)

Command:
  Select-String -Path "..\brand-store-prd\PRD-Brand-Store-Template.md" -Pattern "FIN-"
Output:
  (nol hasil. Hanya FIN-001 yang dirujuk checklist dari sumber lain. FIN-002..004 tidak
   didefinisikan di PRD, jadi cakupannya tidak dikarang di checklist.)

Command:
  hitung checkbox TASK-CHECKLIST.md di luar code fence
Output:
  x=147  p=6  n=35  total=188
  Sebelum audit: x=147  p=2  n=39  total=188. Rekap lama menulis 171 item dengan 22/26/123,
  angka itu sudah usang dan diperbarui menjadi 147/6/35 dari 188.

Command:
  cd brand-store-app && npx tsc --noEmit
Output:
  [tsc exit: 0]

Command:
  cd brand-store-app && npm test
Output:
  1..250
  # tests 659
  # suites 51
  # pass 659
  # fail 0
  # cancelled 0
  # skipped 0
  # todo 0
  # duration_ms 6561.1024

Keputusan status per baris (alasannya ditulis juga di TASK-CHECKLIST.md):
  [~] Analytics lanjutan + rekonsiliasi (FIN-002..004)
      Ada finance summary JSON/CSV, dashboard, reports/sales, reports/products, analytics/branches.
      Belum ada rekonsiliasi gateway, settlement, pajak, jurnal, deteksi selisih.
  [~] Optimasi API untuk mobile
      Ada amplop seragam, requestId, header rate limit, 12 endpoint berlimit.
      Belum ada cursor pagination, ETag, kompresi, fields, endpoint batch.
  [~] Moderasi gambar/teks otomatis (MOD-003, MOD-004)
      Ada antrean moderasi manual review dan report.
      Belum ada NSFW, filter kata kasar, skor keyakinan, penolakan otomatis.
      MOD-003 nol, MOD-004 baru manual.
  [~] Banner analytics (CMS-004) dan targeting (CMS-003)
      Ada CRUD banner, jadwal tayang, filter placement per halaman.
      Belum ada targeting segmen user, view/click, CTR, laporan, tabel event.
  [ ] Live chat (RTC-003)
      Hanya kerangka SSE yang tidak di-mount dan tidak punya pemancar event. Aturan repo:
      route yang tidak di-mount dihitung belum, jadi tidak diberi [~].
  [ ] Abandoned cart (CRT-009)
      Tabel carts dan cart_items ada di schema, tetapi cartService masih memakai Map memori
      dan tidak menyentuh tabel itu, jadi tidak ada data idle untuk dipindai. Tidak ada job,
      status, token pemulihan, atau pengingat.
  [ ] Admin 2FA TOTP (AUT-012)
      OTP SMS customer ada, tetapi itu faktor berbeda dan tidak terpasang di login admin.
      Tidak ada secret TOTP, otpauth, QR, recovery code, enrollment, atau langkah kedua.
  [ ] Load test
      Tidak ada skrip k6/artillery, skenario, ambang SLA, hasil p95, atau bukti concurrent.

Catatan:
  - Tidak ada kode produk yang diubah pada blok ini, jadi tsc dan npm test hanya membuktikan
    baseline tetap hijau (659 test, 51 suite, 0 gagal), bukan menguji fitur baru.
  - Postgres lokal masih menolak login (password authentication failed for user "postgres"),
    jadi audit ini murni statis: membaca route, service, schema, dan hasil grep.
  - Satu baris checklist memakai karakter panah U+2194 pada judul live chat. Karakter itu
    dipertahankan apa adanya, dan tidak ada em dash yang ditambahkan pada baris baru.

2026-11-16 (lanjutan 16)
Task: Sisa Phase 3 yang bisa dikerjakan kode: optimasi API untuk mobile (cursor, ETag, kompresi, fields) dan banner analytics plus targeting (CMS-003, CMS-004). Baris load test hanya artefak, belum dijalankan.
Jenis perubahan: kode produk, migrasi, test, dan dokumen.

File yang berubah:
  M  brand-store-app/src/app.ts                                (compress global, etag hanya rute baca anonim)
  M  brand-store-app/src/db/schema.ts                          (banners.audience, bannerEvents, 3 indeks pagination)
  M  brand-store-app/src/routes/content.ts                     (banner publik per segmen, POST event, admin analytics)
  M  brand-store-app/src/routes/orders.ts                      (cursor pagination my-orders dan admin/all)
  M  brand-store-app/src/routes/products.ts                    (limit, cursor, fields, cache publik)
  M  brand-store-app/src/services/content/bannerService.ts     (audience, event, CTR, getBannerAnalytics)
  M  brand-store-app/src/tests/content.test.ts                 (+7 test)
  M  brand-store-app/src/tests/databaseSchema.test.ts          (+2 test)
  A  brand-store-app/src/utils/pagination.ts
  A  brand-store-app/src/tests/pagination.test.ts
  A  brand-store-app/drizzle/0013_banner_events.sql
  A  brand-store-app/drizzle/0014_pagination_indexes.sql
  A  brand-store-app/loadtest/k6-smoke.js
  A  brand-store-app/loadtest/README.md
  M  TASK-CHECKLIST.md
  M  VERIFY-LOG.md

Command:
  cd brand-store-app && npx tsc --noEmit
Output:
  tsc exit: 0

Command:
  cd brand-store-app && npm test
Output:
  # tests 676
  # suites 51
  # pass 676
  # fail 0
  # cancelled 0
  # skipped 0
  # todo 0

Command:
  node --import tsx/esm --test src/tests/pagination.test.ts
Output:
  # tests 9
  # pass 9
  # fail 0

Command:
  node --import tsx/esm --test src/tests/content.test.ts
Output:
  # tests 13
  # pass 13
  # fail 0

Command:
  node --import tsx/esm --test src/tests/databaseSchema.test.ts
Output:
  # tests 21
  # pass 21
  # fail 0

Command (smoke tanpa Postgres, skrip sementara smoke-p3.ts lalu dihapus):
  node --import tsx/esm smoke-p3.ts
Output:
  [HTTP] GET http://localhost/api/v1/products?cursor=zzz - 400 (8ms)
  [HTTP] GET http://localhost/api/v1/admin/banners/analytics - 401 (1ms)
  [HTTP] POST http://localhost/api/v1/banners/00000000-0000-0000-0000-000000000000/events - 500 (35ms)
  [HTTP] GET http://localhost/health - 200 (39ms)
  [HTTP] GET http://localhost/health - 304 (38ms)
  [HTTP] GET http://localhost/health - 200 (37ms)
  [HTTP] GET http://localhost/api/v1/products?limit=5&fields=id,title - 500 (146ms)
  - GET /products?cursor=zzz: 400 {"success":false,"error":{"code":"INVALID_CURSOR","message":"Cursor tidak valid"}}
  - GET /admin/banners/analytics (no token): 401
  - POST /banners/:id/events (no db): 500
  - GET /health: 200 etag=yes body=168b
  - GET /health with If-None-Match: 304
  - GET /health with gzip: 200 content-encoding=gzip
  - GET /products (db down): 500
  (500 pada banner event dan products berasal dari kredensial Postgres lokal yang salah,
   bukan 404, jadi route benar-benar ter-mount dan mencapai handler.)

Command (cek em dash pada file baru):
  foreach file: hitung [char]0x2014
Output:
  drizzle/0013_banner_events.sql emdash=0
  drizzle/0014_pagination_indexes.sql emdash=0
  loadtest/k6-smoke.js emdash=0
  loadtest/README.md emdash=0
  src/tests/pagination.test.ts emdash=0
  src/utils/pagination.ts emdash=0

Command (hitung checkbox TASK-CHECKLIST.md):
Output:
  x=149 p=5 n=34 total=188
  Sebelum blok ini: x=147 p=6 n=35.
  Em dash di TASK-CHECKLIST.md tetap 83, tidak ada em dash baru.

Keputusan status:
  [x] Optimasi API untuk mobile
      Kontrak cursor murni di src/utils/pagination.ts, dipakai products dan orders, ETag
      hanya pada rute baca anonim, kompresi global, fields untuk proyeksi kolom, tiga indeks
      pendukung plus migrasi idempoten.
  [x] Banner analytics (CMS-004) dan targeting (CMS-003)
      Segmen all/guest/customer, banner_events append-only, CTR per banner dengan rentang
      tanggal, semua banner muncul termasuk yang nol event.
  [~] Load test
      Skrip dan ambang ada, belum pernah dijalankan. Baris tetap [~] sampai ada hasil p95 nyata
      beserta spesifikasi host.

Catatan:
  - Postgres lokal masih menolak login (password authentication failed for user "postgres"),
    jadi tidak ada smoke 200 yang bergantung data. Yang dibuktikan hanya status kode, header,
    dan mounting route.
  - drizzle/meta/_journal.json masih hanya memuat 0000 dan 0006, sehingga 0007 sampai 0014
    belum terjurnal. Jalur de facto tetap db:push, dan migrasi baru ditulis idempoten supaya
    aman dijalankan manual.
  - k6 belum dijalankan karena butuh Postgres dan Redis hidup plus host klien terpisah.

---

### 2026-11-17 (lanjutan 17) - live chat, abandoned cart, 2FA TOTP, dan penyeragaman entrypoint

Command:
```powershell
cd brand-store-app
npx tsc --noEmit; "tsc exit: $LASTEXITCODE"
```
Output:
```
tsc exit: 0
```

Command:
```powershell
cd brand-store-app
npm test 2>&1 | Select-String -Pattern "^not ok|^# (tests|suites|pass|fail|cancelled|skipped|todo)"
```
Output:
```
# tests 732
# suites 51
# pass 732
# fail 0
# cancelled 0
# skipped 0
# todo 0
```
Baseline blok sebelumnya adalah 676 test di 51 suite. Kenaikan 56 test berasal dari
src/tests/entrypoint.test.ts dan suite chat, cart recovery, serta TOTP.

Command (cek em dash pada file yang disentuh):
```powershell
$files = @('src/index.ts','src/app.ts','src/routes/chat.ts','src/routes/cart.ts','src/routes/auth.ts','src/routes/orders.ts','src/routes/logistics.ts','src/routes/checkout.ts','src/services/auth/totp.ts','src/services/auth/secretBox.ts','src/services/auth/totpService.ts','src/services/chat/chatHours.ts','src/services/chat/chatService.ts','src/services/cart/cartRecoveryService.ts','src/services/cart/cartPersistence.ts','src/services/realtime/realtimeService.ts','src/db/schema.ts','drizzle/0015_chat_cart_recovery_2fa.sql','src/tests/entrypoint.test.ts')
foreach ($f in $files) { $t = Get-Content $f -Raw; "$f emdash=" + ([regex]::Matches($t, [char]0x2014)).Count }
```
Output:
```
src/index.ts emdash=0
src/app.ts emdash=0
src/routes/chat.ts emdash=0
src/routes/cart.ts emdash=0
src/routes/auth.ts emdash=0
src/routes/orders.ts emdash=0
src/routes/logistics.ts emdash=0
src/routes/checkout.ts emdash=0
src/services/auth/totp.ts emdash=0
src/services/auth/secretBox.ts emdash=0
src/services/auth/totpService.ts emdash=0
src/services/chat/chatHours.ts emdash=0
src/services/chat/chatService.ts emdash=0
src/services/cart/cartRecoveryService.ts emdash=0
src/services/cart/cartPersistence.ts emdash=0
src/services/realtime/realtimeService.ts emdash=0
src/db/schema.ts emdash=0
drizzle/0015_chat_cart_recovery_2fa.sql emdash=0
src/tests/entrypoint.test.ts emdash=0
```

Command (hitung checkbox TASK-CHECKLIST.md):
Output:
```
x=154 p=5 n=33 total=192
Sebelum blok ini: x=149 p=5 n=34 total=188.
Em dash di TASK-CHECKLIST.md turun dari 83 menjadi 82 karena dua baris realtime yang
ditulis ulang di blok ini tidak lagi memakai em dash.
```

Keputusan status:
  [x] Live chat customer ke admin (RTC-003)
      SSE satu arah plus REST POST untuk mengirim, satu stream per user, routing cabang
      disimpan sekali saat percakapan dibuat dengan urutan explicit_branch, product_stock,
      default_branch, fallback_pusat, unrouted. Jam operasional bisa dioverride per cabang.
  [x] Abandoned cart recovery (CRT-009)
      Cart persisten di database, terpisah dari cartService memori yang lama. Token 24 byte
      sekali pakai, policy default 60 menit idle, maksimal 2 pengingat, TTL 72 jam, dan
      checkout menandai cart converted. Scanner berkala opsional lewat env.
  [x] Admin 2FA TOTP (AUT-012)
      TOTP RFC 6238 dengan toleransi satu langkah, secret AES-256-GCM, sepuluh recovery code
      berhash dan sekali pakai, challenge token 300 detik, login dua langkah hanya untuk
      admin dan branch_admin yang sudah mengaktifkan 2FA.
  [ ] Indikator mengetik (RTC-004) dan status online agen (RTC-006)
      Tetap kosong. Keduanya butuh keputusan produk, bukan hanya kode.

Catatan:
  - src/index.ts sebelumnya membangun Hono sendiri dengan prefix /api, sehingga chat, cart,
    2FA, dan mayoritas route Phase 2/3 hanya hidup di dalam test. Sekarang src/index.ts hanya
    mengekspor app dari src/app.ts, dan src/tests/entrypoint.test.ts mengunci perilaku itu.
  - broadcastOrderStatus sebelumnya tidak dipanggil dari mana pun. Sekarang dipanggil dari
    tiga jalur mutasi nyata, jadi klien tracking akhirnya menerima event.
  - Postgres lokal masih menolak login (password authentication failed for user "postgres"),
    jadi tidak ada smoke berbasis data. Bukti yang ada adalah tsc, unit test, dan pembacaan
    jalur kode.
  - drizzle/meta/_journal.json masih hanya memuat 0000 dan 0006, sehingga 0007 sampai 0015
    belum terjurnal. Migrasi baru ditulis idempoten supaya aman dijalankan manual.

### 2026-11-17 (lanjutan 18) - indikator mengetik (RTC-004) dan kehadiran agen (RTC-006)

Command:
```powershell
cd brand-store-app
npx tsc --noEmit; "tsc exit: $LASTEXITCODE"
```
Output:
```
tsc exit: 0
```

Command (suite baru saja):
```powershell
cd brand-store-app
node --import tsx/esm --test src/tests/chatPresence.test.ts 2>&1 | Select-String -Pattern "^not ok|^# (tests|pass|fail)"
```
Output:
```
# tests 18
# pass 18
# fail 0
```

Command (seluruh suite):
```powershell
cd brand-store-app
npm test 2>&1 | Select-String -Pattern "^not ok|^# (tests|suites|pass|fail|cancelled|skipped|todo)"
```
Output:
```
# tests 750
# suites 51
# pass 750
# fail 0
# cancelled 0
# skipped 0
# todo 0
```
Baseline blok sebelumnya 732 test di 51 suite. Kenaikan 18 test berasal dari
src/tests/chatPresence.test.ts.

Command (cek em dash pada file yang disentuh):
```powershell
cd brand-store-app
$files = @('src/services/chat/chatPresence.ts','src/services/realtime/realtimeService.ts','src/routes/chat.ts','src/tests/chatPresence.test.ts','..\README.md','..\TASK-CHECKLIST.md')
foreach ($f in $files) { $t = Get-Content $f -Raw; "$f emdash=" + ([regex]::Matches($t, [char]0x2014)).Count }
```
Output:
```
src/services/chat/chatPresence.ts emdash=0
src/services/realtime/realtimeService.ts emdash=0
src/routes/chat.ts emdash=0
src/tests/chatPresence.test.ts emdash=0
..\README.md emdash=0
..\TASK-CHECKLIST.md emdash=82
```
Angka 82 pada TASK-CHECKLIST.md adalah em dash lama di baris lain, tidak bertambah oleh blok ini.

Command (hitung checkbox TASK-CHECKLIST.md):
Output:
```
x=156 p=5 n=31 total=192
Sebelum blok ini: x=154 p=5 n=33 total=192.
```
Baris RTC-006 sempat dobel karena dua kali edit menyisipkan baris baru lalu mengganti baris
lama, sehingga muncul dua baris identik. Duplikat dihapus, dan angka kembali konsisten
156 + 5 + 31 = 192.

Keputusan status:
  [x] Indikator mengetik (RTC-004)
      src/services/chat/chatPresence.ts memuat TYPING_TTL_MS 6000, TYPING_THROTTLE_MS 3000,
      normalizeTypingState, typingExpiry, dan TypingThrottle. Stop selalu lolos dan mereset
      kunci, jadi mulai mengetik lagi langsung terkirim. realtimeHub.broadcastTyping
      menyiarkan event typing tanpa field body ke chat:branch:<id> dan chat:admin untuk
      pelanggan, serta ke chat:user:<conversationUserId>, chat:branch:<id>, dan chat:admin
      untuk staf. Kedua listener SSE menyaring payload.actorId === user.id supaya tidak ada
      gema ke pengirim. Rute POST /api/v1/chat/conversations/:id/typing dan
      POST /api/v1/admin/chat/conversations/:id/typing membalas emitted, state, expiresAt.
  [x] Status online/offline agen (RTC-006)
      Kehadiran disimpan di Redis lewat getRedisClient(), bukan Postgres: sorted set skor
      timestamp plus hash metadata per agen dengan expire, kunci chat:presence:all,
      chat:presence:branch:<branchId>, chat:presence:actor:<userId>, tanpa pemindaian KEYS.
      PRESENCE_AWAY_MS 45000, PRESENCE_TTL_MS 90000, PRESENCE_HEARTBEAT_MS 30000.
      recordHeartbeat mengembalikan previousStatus sehingga broadcastPresence hanya keluar
      saat status berubah. listPresence memangkas entri basi saat dibaca, mengurutkan online
      lebih dulu lalu label, dan label dimasking lewat maskLabel. Stream admin mencatat
      denyut saat terbuka dan tiap 30 detik, lalu markOffline saat abort. Rute
      POST /api/v1/admin/chat/heartbeat, GET /api/v1/admin/chat/presence,
      DELETE /api/v1/admin/chat/presence, dan GET /api/v1/admin/chat/queue sekarang membawa
      summary.agentsOnline dan summary.agentsAway.

Catatan:
  - Bug ditemukan lewat test, bukan lewat pembacaan kode: parseMeta di chatPresence.ts
    memakai Date.now() nyata, jadi entri yang ditulis dengan timestamp uji 2023 selalu
    terbaca offline. Parameter now sekarang diteruskan ke parseMeta, dan test dengan waktu
    tetap menjadi mungkin.
  - Test awal juga salah memasang listener, memakai realtimeHub.off(channel) tanpa fungsi
    listener sehingga Node melempar ERR_INVALID_ARG_TYPE. Listener sekarang disimpan di Map
    dan dilepas satu per satu.
  - Throttle typing ada di memori proses. Pada beberapa instance API tiap instance punya
    jendela throttle sendiri, efeknya hanya event typing sesekali lebih sering, bukan data
    salah.
  - Tradeoff multi-tab presence yang disengaja: menutup satu tab memanggil markOffline walau
    tab lain masih terbuka, dan tab yang tersisa mendaftar ulang pada denyut berikutnya
    (maksimal 30 detik basi).
  - Belum ada halaman daftar agen dan notifikasi beban agen di frontend. Keduanya di luar
    cakupan backend, jadi tidak diklaim selesai.
  - Postgres lokal masih menolak login, jadi tidak ada smoke berbasis data untuk blok ini.
    Bukti yang ada adalah tsc dan unit test.

### 2026-11-17 (lanjutan 19) - Phase 4: AUT-013 granular permission, verifikasi INV-007/008 dan AGG-001..004

Cakupan blok ini: menulis ulang modul permission admin (AUT-013), lalu memverifikasi tiga baris
Phase 4 yang kodenya sudah ada tetapi belum pernah dicatat sebagai selesai
(multi-warehouse inventory dan aggregator logistik multi-provider).

Command:
```powershell
cd brand-store-app
npx tsc --noEmit; "tsc exit: $LASTEXITCODE"
```
Output:
```
tsc exit: 0
```

Command (suite permission baru):
```powershell
cd brand-store-app
node --import tsx/esm --test src/tests/adminPermissions.test.ts 2>&1 | Select-String -Pattern "^not ok|^# (tests|suites|pass|fail|cancelled|skipped|todo)"
```
Output:
```
# tests 27
# suites 6
# pass 27
# fail 0
# cancelled 0
# skipped 0
# todo 0
```

Command (seluruh suite):
```powershell
cd brand-store-app
npm test 2>&1 | Select-String -Pattern "^not ok|^# (tests|suites|pass|fail|cancelled|skipped|todo)"
```
Output:
```
# tests 777
# suites 57
# pass 777
# fail 0
# cancelled 0
# skipped 0
# todo 0
```
Baseline blok sebelumnya 750 test di 51 suite. Kenaikan 27 test berasal dari
`adminPermissions.test.ts`. Angka 777 sama dengan hasil yang dipakai di `TASK-CHECKLIST.md`.

Command (bukti INV-007 dan INV-008):
```powershell
cd brand-store-app
node --import tsx/esm --test src/tests/branchStock.test.ts src/tests/stockTransfer.test.ts src/tests/branchAvailability.test.ts src/tests/branchReservation.test.ts 2>&1 | Select-String -Pattern "^not ok|^# (tests|suites|pass|fail)"
```
Output:
```
# tests 64
# suites 7
# pass 64
# fail 0
```

Command (bukti AGG-001..004):
```powershell
cd brand-store-app
node --import tsx/esm --test src/tests/logistics.test.ts src/tests/tembusLogistics.test.ts 2>&1 | Select-String -Pattern "^not ok|^# (tests|suites|pass|fail)"
```
Output:
```
# tests 22
# suites 0
# pass 22
# fail 0
```

Command (cek em dash pada berkas yang diubah):
```powershell
cd brand-store-app
$files = @('API-DOCS.md','VERIFY-LOG.md','..\TASK-CHECKLIST.md','..\README.md','src\services\auth\permissions.ts','src\services\auth\permissionRepository.ts','src\middleware\auth.ts','src\routes\admin.ts','src\tests\adminPermissions.test.ts')
foreach ($f in $files) { $hits = (Select-String -Path $f -Pattern ([char]0x2014) -AllMatches | Measure-Object).Count; "$f : $hits em dash" }
```
Output:
```
API-DOCS.md : 0 em dash
VERIFY-LOG.md : 0 em dash
..\TASK-CHECKLIST.md : 79 em dash
..\README.md : 0 em dash
src\services\auth\permissions.ts : 0 em dash
src\services\auth\permissionRepository.ts : 0 em dash
src\middleware\auth.ts : 0 em dash
src\routes\admin.ts : 0 em dash
src\tests\adminPermissions.test.ts : 0 em dash
```
Catatan: 79 em dash di `TASK-CHECKLIST.md` adalah sisa gaya lama berkas itu, bukan dari baris
Phase 4 yang baru ditulis. Baris baru memakai titik dua sebagai pemisah.

Ringkasan keputusan:
  - AUT-013 selesai. Katalog 23 scope, default role (`admin` semua, `branch_admin` subset
    operasional, `customer` kosong), override `grant`/`revoke` per user di tabel
    `admin_permission_grants` dengan unique index `(user_id, permission)`, resolver murni di
    `src/services/auth/permissions.ts`, akses DB di `permissionRepository.ts`, dan guard
    `requirePermission` di `src/middleware/auth.ts`.
  - Guard membaca override per request, bukan dari JWT. Pencabutan scope berlaku pada request
    berikutnya. Kalau tabel tidak bisa dibaca, guard membalas 503
    `PERMISSION_CHECK_UNAVAILABLE` (fail closed).
  - Endpoint baru: `GET /api/v1/admin/permissions`, `GET /api/v1/admin/users/:id/permissions`,
    `PUT /api/v1/admin/users/:id/permissions`. Route admin lama sekarang dijaga `dashboard.view`,
    `reports.export`, `users.view`, `users.manage`, `audit.view`, dan `permissions.manage`.
  - Batas yang ditegakkan: tidak boleh mengubah scope akun sendiri, tidak boleh memberi scope yang
    tidak dipegang, `permissions.manage` tidak pernah lewat override, target role `customer`
    ditolak, admin terakhir tidak boleh kehilangan `permissions.manage`, setiap perubahan menulis
    audit `user.permissions_update`.
  - INV-007 dan INV-008 dinaikkan ke `[x]` karena kode dan test-nya sudah ada sebelumnya dan
    diverifikasi ulang pada blok ini (64 test lulus).
  - AGG-001..004 dinaikkan ke `[x]` dengan alasan yang sama (22 test lulus, termasuk failover dan
    pemilihan termurah/tercepat).

Catatan:
  - `adminOnlyMiddleware` tetap membatasi seluruh grup `/api/v1/admin` ke role `admin`, jadi
    `branch_admin` belum bisa masuk walaupun punya scope. AUT-013 mempersempit admin terhadap
    admin, bukan membuka grup untuk staf cabang.
  - Tabel `admin_permission_grants` baru punya file `drizzle/0016_admin_permissions.sql` dan belum
    masuk `drizzle/meta/_journal.json`. Jalur de facto tetap `npm run db:push`, sama seperti
    migrasi 0007 sampai 0015.
  - Token mock (`mock-admin-token`, `mock-branch-admin-token-*`) memakai id non-UUID sehingga
    `loadPermissionOverrides` mengembalikan daftar kosong tanpa query DB. Test rute memakai jalur
    itu, jadi test tidak butuh Postgres.
  - Postgres lokal masih menolak login. Bukti blok ini adalah tsc dan unit test, bukan smoke
    berbasis data.
  - Item Phase 4 yang butuh kredensial atau keputusan bisnis (Stripe/DOKU/BNPL, rekomendasi AI,
    email marketing dan scheduled report, angka pricing engine) dicatat di `TASK-CHECKLIST.md`
    bagian D, tidak diklaim selesai.

---

## 2026-11-19 - Pricing Engine dan A/B Testing Banner (PRC-002..004, CMS-005)

Command (type check):
```powershell
cd brand-store-app
npx tsc --noEmit
```
Output:
```
TSC_EXIT=0
```

Command (targeted test untuk dua modul baru):
```powershell
node --import tsx/esm --test src/tests/pricingEngine.test.ts src/tests/bannerExperiment.test.ts
```
Output (ringkas):
```
1..29
# tests 29
# suites 0
# pass 29
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 992.6919
```

Command (full suite):
```powershell
npm test
```
Output (ringkas):
```
1..374
# tests 806
# suites 57
# pass 806
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 10539.6568
```

Command (cek em dash pada berkas yang diubah):
```powershell
$files = @('API-DOCS.md','VERIFY-LOG.md','..\TASK-CHECKLIST.md','src\services\pricing\pricingEngine.ts','src\services\pricing\pricingRepository.ts','src\services\order\orderCreateService.ts','src\services\content\bannerExperimentService.ts','src\services\content\bannerService.ts','src\routes\pricing.ts','src\routes\content.ts','src\app.ts','src\db\schema.ts','src\tests\pricingEngine.test.ts','src\tests\bannerExperiment.test.ts','drizzle\0017_pricing_engine.sql','drizzle\0018_banner_ab.sql')
foreach ($f in $files) { $hits = (Select-String -Path $f -Pattern ([char]0x2014) -AllMatches | Measure-Object).Count; "$f : $hits em dash" }
```
Output:
```
API-DOCS.md : 0 em dash
VERIFY-LOG.md : 0 em dash
..\TASK-CHECKLIST.md : 79 em dash
src\services\pricing\pricingEngine.ts : 0 em dash
src\services\pricing\pricingRepository.ts : 0 em dash
src\services\order\orderCreateService.ts : 0 em dash
src\services\content\bannerExperimentService.ts : 0 em dash
src\services\content\bannerService.ts : 0 em dash
src\routes\pricing.ts : 0 em dash
src\routes\content.ts : 0 em dash
src\app.ts : 0 em dash
src\db\schema.ts : 0 em dash
src\tests\pricingEngine.test.ts : 0 em dash
src\tests\bannerExperiment.test.ts : 0 em dash
drizzle\0017_pricing_engine.sql : 0 em dash
drizzle\0018_banner_ab.sql : 0 em dash
```
Catatan: 79 em dash di `TASK-CHECKLIST.md` adalah sisa gaya lama berkas itu. Baris Phase 4 yang
ditulis pada blok ini memakai titik dua sebagai pemisah dan tidak menambah em dash baru.

Ringkasan keputusan:
  - PRC-002..004 selesai. `pricingEngine.ts` murni dan bisa diuji tanpa database; `pricingRepository.ts`
    memegang query aturan, grup, anggota, dan quote. Diskon tidak ditumpuk per baris: engine memilih
    satu aturan terbaik (persentase terbesar, lalu priority, lalu nama, lalu id) supaya hasil quote
    deterministik.
  - `roundMoney` memakai pergeseran desimal lewat bentuk string (`Number(`${value}e2`)`) sehingga
    1.005 menjadi 1.01. Versi `Math.round(value * 100)` mengembalikan 1 karena float biner sedikit di
    bawah 100.5. Test `roundMoney clamps invalid input to zero and keeps two decimals` menangkap ini.
  - `validatePricingRuleInput` menambah cek generik `percentOff harus antara 0 dan 100` untuk PATCH
    yang membawa persentase tanpa `type`. Untuk `dynamic` dan `customer_group`, pesan spesifik tipe
    tetap dipakai supaya tidak muncul dua error untuk satu angka.
  - Identitas pembeli untuk quote hanya dari bearer token. Body tidak punya field grup, jadi pembeli
    tidak bisa mengaku anggota grup grosir. Token tidak valid dianggap anonim, bukan `401`.
  - Harga varian menang atas `products.basePrice`. Pada pembuatan order, varian yang bukan milik
    produk ditolak `PRODUCT_VARIANT_NOT_FOUND`.
  - Hook `orderCreateService.createOrderWithItems` membaca aturan dan grup sekali per order lalu
    menyimpan snapshot `pricing`. Kegagalan baca aturan atau grup hanya warning, order jatuh ke harga
    katalog, karena pricing tidak boleh memblokir penjualan.
  - CMS-005 selesai. `bannerExperimentService.ts` memakai hash FNV-1a `sessionId + bannerId` sehingga
    penugasan varian deterministik tanpa menyimpan sesi. Tanpa `sessionId`, resolver mengembalikan
    varian kontrol supaya banner tidak kosong.
  - Pemenang A/B dihitung dari CTR dengan ambang `minViews` (default 100). Minimal dua varian harus
    melewati ambang. Tie-break klik, lalu view, lalu `variantId`, jadi laporan yang dijalankan ulang
    tidak membalik hasil.
  - Hanya satu varian kontrol per banner. Menandai varian baru sebagai kontrol otomatis menurunkan
    kontrol lama.
  - Rekap `TASK-CHECKLIST.md` naik dari 159 ke 161 DONE, dari 28 ke 26 BELUM, total tetap 192.

Catatan:
  - Angka kebijakan pricing (zona waktu dynamic, batas tier wholesale, definisi customer group) dan
    metrik pemenang A/B tetap milik brand. Kode memakai default aman dan menerima angka itu sebagai
    data, bukan hardcode.
  - Tabel `pricing_rules`, `customer_groups`, `customer_group_members`, `banner_variants`, dan
    `banner_experiments` baru punya file `drizzle/0017_pricing_engine.sql` dan
    `drizzle/0018_banner_ab.sql`, belum masuk `drizzle/meta/_journal.json`. Jalur de facto tetap
    `npm run db:push`.
  - DDL `0017` dan `0018` belum diterapkan ke database mana pun karena Postgres lokal masih menolak
    login. Bukti blok ini adalah type check dan unit test, bukan smoke berbasis data.
  - Baseline sebelum blok ini 777 test. Kenaikan 29 test berasal dari `pricingEngine.test.ts` (13)
    dan `bannerExperiment.test.ts` (16).

## 2026-11-19 - Rekomendasi Produk (Phase 4)

Command (type check):
```powershell
cd brand-store-app
npx tsc --noEmit
```
Output:
```
TSC_EXIT=0
```

Command (prettier pada berkas baru):
```powershell
npx prettier --check "src/services/recommendations/*.ts" "src/routes/recommendations.ts" "src/tests/recommendations.test.ts"
```
Output:
```
Checking formatting...
All matched files use Prettier code style!
PRETTIER_EXIT=0
```

Command (targeted test modul rekomendasi):
```powershell
node --import tsx/esm --test src/tests/recommendations.test.ts
```
Output (ringkas):
```
1..12
# tests 12
# suites 0
# pass 12
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 952.6401
```

Command (full suite):
```powershell
npm test
```
Output (ringkas):
```
1..386
# tests 818
# suites 57
# pass 818
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 10157.8474
```

Command (smoke route tanpa Postgres, memastikan handler tercapai dan bukan 404):
```powershell
@'
import { createApp } from './src/app.ts';
const app = createApp();
for (const path of ['/api/v1/recommendations?limit=3&productIds=not-a-uuid', '/api/v1/recommendations/trending', '/api/v1/products/kaos-tembus-demo/recommendations']) {
  const res = await app.request(`http://local${path}`, { headers: { 'x-forwarded-for': '10.91.0.1' } });
  const body = await res.text();
  console.log(path, '->', res.status, body.slice(0, 160));
}
'@ | Set-Content -Path ".\rec-smoke.mts"; node --import tsx/esm ".\rec-smoke.mts"; Remove-Item ".\rec-smoke.mts"
```
Output:
```
[HTTP] GET http://local/api/v1/recommendations?limit=3&productIds=not-a-uuid - 500 (45ms)
/api/v1/recommendations?limit=3&productIds=not-a-uuid -> 500 {"success":false,"error":{"code":"RECOMMENDATION_FAILED","message":"Gagal memuat rekomendasi"}}
[HTTP] GET http://local/api/v1/recommendations/trending - 500 (34ms)
/api/v1/recommendations/trending -> 500 {"success":false,"error":{"code":"RECOMMENDATION_FAILED","message":"Gagal memuat rekomendasi"}}
[HTTP] GET http://local/api/v1/products/kaos-tembus-demo/recommendations - 500 (36ms)
/api/v1/products/kaos-tembus-demo/recommendations -> 500 {"success":false,"error":{"code":"RECOMMENDATION_FAILED","message":"Gagal memuat rekomendasi"}}
```
Catatan: 500 berasal dari Postgres yang menolak login (`password authentication failed for user
"postgres"`), bukan dari route yang tidak ter-mount. Route yang tidak ada akan membalas 404.

Command (cek em dash pada berkas yang diubah):
```powershell
$files = @('API-DOCS.md','VERIFY-LOG.md','..\TASK-CHECKLIST.md','src\services\recommendations\recommendationEngine.ts','src\services\recommendations\recommendationRepository.ts','src\routes\recommendations.ts','src\app.ts','src\tests\recommendations.test.ts')
foreach ($f in $files) { $hits = (Select-String -Path $f -Pattern ([char]0x2014) -AllMatches | Measure-Object).Count; "$f : $hits em dash" }
```
Output:
```
API-DOCS.md : 0 em dash
VERIFY-LOG.md : 0 em dash
..\TASK-CHECKLIST.md : 79 em dash
src\services\recommendations\recommendationEngine.ts : 0 em dash
src\services\recommendations\recommendationRepository.ts : 0 em dash
src\routes\recommendations.ts : 0 em dash
src\app.ts : 0 em dash
src\tests\recommendations.test.ts : 0 em dash
```
Catatan: 79 em dash di `TASK-CHECKLIST.md` adalah sisa gaya lama berkas itu. Baris Phase 4 yang
ditulis pada blok ini memakai titik dua sebagai pemisah dan tidak menambah em dash baru.

Ringkasan keputusan:
  - PRD hanya menyebut "AI recommendations" tanpa provider, jadi implementasi memakai data transaksi
    toko sendiri alih-alih memanggil model eksternal. Tidak ada kredensial yang dibutuhkan, dan tidak
    ada vendor yang dikunci sebelum brand memilihnya.
  - `recommendationEngine.ts` murni: tanpa jam, tanpa database, tanpa jaringan. `rankRecommendations`
    menggabungkan tiga sinyal, membuang seed, membuang stok kosong, dan mengembalikan skor yang sudah
    dibulatkan 4 desimal supaya respons API tidak membocorkan noise float.
  - Co-purchase dinormalisasi terhadap jumlah order seed, bukan angka mentah. Produk yang muncul di 1
    dari 2 order mengalahkan produk yang muncul di 10 dari 100 order. Rasio di-clamp 1 supaya
    `sharedOrders` yang lebih besar dari `seedOrders` tidak menghasilkan skor di atas 60.
  - Seed non-UUID dibuang sebelum query. Satu nilai rusak di query string tidak boleh menggagalkan
    seluruh query Postgres, karena literal uuid yang salah membatalkan transaksi.
  - `limit` rusak, nol, atau negatif jatuh ke default 8 dan nilai di atas 20 dipotong. Maksimal 10
    seed diterima. Semua batas ini diuji.
  - Cold start tidak menghasilkan shelf kosong: bila tidak ada sinyal sama sekali, produk published
    dan tersedia diurutkan `createdAt` terbaru, lalu judul, lalu id, sehingga urutannya stabil.
  - `meta.basis` melaporkan sinyal item teratas yang benar-benar dipakai. Shelf popularitas tidak
    boleh berlabel "sering dibeli bersama".
  - Query kandidat dibatasi: co-purchase 50, popularity 60, category 40, newest 20, lalu dedupe
    sebelum baris produk diambil. Satu shelf tidak memindai seluruh katalog.
  - Rekap `TASK-CHECKLIST.md` naik dari 161 ke 162 DONE, dari 26 ke 25 BELUM, total tetap 192.

Catatan:
  - Bobot 60/20/20 adalah default aman, bukan angka keramat. Kalau brand ingin menaikkan pengaruh
    popularitas atau menambah sinyal klik dan view, angkanya ada di engine dan datanya belum ada di
    skema saat ini.
  - Rekomendasi tidak personal per pembeli. Semua pengunjung melihat shelf yang sama untuk seed yang
    sama, sehingga respons aman di-cache 5 menit.
  - Belum ada tracking impresi atau klik pada shelf, jadi kualitas rekomendasi belum bisa dievaluasi
    dari data. Event itu harus ditambahkan lebih dulu kalau metrik dibutuhkan.
  - Bukti blok ini adalah type check, unit test, dan smoke route. Belum ada smoke berbasis data nyata
    karena Postgres lokal masih menolak login.
  - Baseline sebelum blok ini 806 test. Kenaikan 12 test berasal dari `recommendations.test.ts`.

---

## 2026-11-19 - Keamanan dan Operasional

Command (type check):
```powershell
cd brand-store-app
npx tsc --noEmit
```
Output:
```
TSC_EXIT=0
```

Command (targeted test untuk empat modul baru):
```powershell
node --import tsx/esm --test src/tests/piiMasking.test.ts src/tests/adminIpAllowlist.test.ts src/tests/metrics.test.ts src/tests/adminPasswordPolicy.test.ts
```
Output (ringkas):
```
1..35
# tests 35
# suites 0
# pass 35
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 411.1873
```

Rincian per file:
```
piiMasking            : 9 test, 9 pass, 0 fail
adminIpAllowlist      : 8 test, 8 pass, 0 fail
metrics               : 11 test, 11 pass, 0 fail
adminPasswordPolicy   : 7 test, 7 pass, 0 fail
```

Command (full suite):
```powershell
npm test
```
Output (ringkas):
```
1..421
# tests 853
# suites 57
# pass 853
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 8529.9205
```

Command (smoke route, tanpa Postgres):
```powershell
@'
import { createApp } from './src/app.ts';
const app = createApp();
for (const path of ['/metrics', '/metrics/alerts', '/api/v1/recommendations/trending']) {
  const res = await app.request('http://local' + path, { headers: { 'x-forwarded-for': '10.92.0.1' } });
  const body = await res.text();
  console.log(path, '->', res.status, body.slice(0, 120).replace(/\n/g, ' '));
}
'@ | Set-Content -Path ".\sec-smoke.mts"; node --import tsx/esm ".\sec-smoke.mts"; Remove-Item ".\sec-smoke.mts"
```
Output:
```
/metrics -> 200 {"success":true,"data":{"service":"brand-store-api","uptimeSeconds":0,"totals":{"requests":0,"errors":0,"errorRate":0,"a
/metrics/alerts -> 200 {"success":true,"data":{"status":"ok","alerts":[],"evaluatedAt":"2026-11-19T04:25:31.503Z"}}
[recommendations] password authentication failed for user "postgres"
/api/v1/recommendations/trending -> 500 {"success":false,"error":{"code":"RECOMMENDATION_FAILED","message":"Gagal memuat rekomendasi"}}
```
Catatan: route rekomendasi gagal karena Postgres lokal menolak login, bukan karena perubahan keamanan. Dua route metrics membuktikan middleware dan handler terpasang.

Command (smoke backup saat koneksi gagal):
```powershell
$dir = Join-Path $env:TEMP "tembus-backup-smoke"
Remove-Item $dir -Recurse -Force -ErrorAction SilentlyContinue
pwsh -NoProfile -File scripts/backup-db.ps1 -DatabaseUrl "postgres://nobody:Nope12345%21@127.0.0.1:59999/ghostdb" -OutputDir $dir -RetainDays 0
"BACKUP_EXIT=$LASTEXITCODE"
"FILES_LEFT=$(@(Get-ChildItem $dir -ErrorAction SilentlyContinue).Count)"
```
Output (ringkas):
```
Backup ghostdb@127.0.0.1:59999 ke C:\Users\yogis\AppData\Local\Temp\tembus-backup-smoke\ghostdb-20261119-112523.dump
pg_dump: error: connection to server at "127.0.0.1", port 59999 failed: Connection refused (0x0000274D/10061)
Exception: ... backup-db.ps1:125 ... pg_dump gagal dengan exit code 1.
BACKUP_EXIT=1
FILES_LEFT=0
```
Password dari connection string tidak muncul di output, dan file dump parsial terhapus sehingga folder tidak menyisakan backup yang terlihat sah.

Command (format file yang disentuh):
```powershell
npx prettier --check "src/services/security/piiMasker.ts" "src/middleware/metrics.ts" "src/tests/piiMasking.test.ts"
```
Output:
```
Checking formatting...
All matched files use Prettier code style!
```
Catatan: `npx prettier --check "src/**/*.ts"` masih gagal pada 177 file lama yang tidak disentuh blok ini (`src/utils/pagination.ts`, `src/validators/schemas.ts`, dan seterusnya). Itu drift format bawaan repo, bukan regresi blok ini, dan belum diperbaiki supaya diff tetap fokus.

Yang berubah:
  - `src/services/security/piiMasker.ts` plus `src/config/logger.ts`: email, telepon, token, cookie, authorization, dan query URL sensitif dimasking sebelum log ditulis. `redactUrl` membuang query string yang membawa token reset.
  - `src/middleware/security.ts`: `adminIpAllowlist` dengan parser CIDR IPv4 dan IPv6 sederhana. Daftar kosong berarti allow all supaya dev lokal dan test suite tidak pecah; produksi wajib mengisi `ADMIN_IP_ALLOWLIST`.
  - `src/services/observability/metrics.ts`, `src/middleware/metrics.ts`, `src/routes/metrics.ts`: four golden signals (latency p50/p95/p99, traffic, error rate, saturation) in-memory tanpa dependensi baru. `/metrics` terbuka di non-production, di production butuh `METRICS_TOKEN` dan menjawab 503 `METRICS_DISABLED` bila token belum diisi. `/metrics/alerts` mengevaluasi threshold dari `docs/OPERATIONS.md`.
  - `src/services/auth/adminPasswordPolicy.ts`: `KNOWN_DEFAULT_ADMIN_PASSWORDS` memuat dua password seed yang beredar (`AdminPassword123!` dari fallback kode dan `Admin12345!` dari `.env.example`). `isHashOfDefaultPassword` memverifikasi hash terhadap seluruh daftar, bukan satu nilai.
  - `src/routes/auth.ts`: login menandai `mustChangePassword` plus header `x-password-change-required`, dan `POST /auth/change-password` menolak password default serta memaksa ganti sebelum token dipakai untuk aksi admin.
  - `src/services/admin/users.ts`: `listCustomers` memasking email dan telepon. Detail customer tetap penuh karena endpoint itu dibatasi permission.
  - `docs/OPERATIONS.md`, `docs/COMPLIANCE-UU-ITE-PDP.md`, `scripts/backup-db.ps1`, `scripts/restore-db.ps1`, `API-DOCS.md`, `.env.example`.

Catatan:
  - AES-256-GCM untuk secret TOTP sudah ada di `src/services/auth/secretBox.ts`. TLS 1.3 tetap konfigurasi reverse proxy dan belum diuji di server nyata, jadi baris enkripsi tetap `[~]`.
  - Backup dan restore baru terbukti pada jalur gagal. Restore end-to-end butuh Postgres yang menerima login, dan jadwal cron atau Task Scheduler belum dipasang, jadi baris backup tetap `[~]`.
  - `docs/COMPLIANCE-UU-ITE-PDP.md` adalah checklist teknis dan gap analysis, bukan opini legal. Review pengacara tetap aksi manusia, jadi baris compliance tetap `[~]`.
  - OpenTelemetry belum ditambahkan. Tracing saat ini hanya `requestId` yang ikut di log dan response.
  - Rekap `TASK-CHECKLIST.md` naik dari 162 ke 166 DONE, dari 5 ke 8 PARTIAL, dari 25 ke 18 BELUM, total tetap 192.
  - Metrik in-memory hilang saat proses restart dan tidak agregat lintas instance. Kalau butuh histori, langkah berikutnya adalah exporter Prometheus, bukan menyimpan di proses.

## 2026-11-20 - Gate Lint dan OpenTelemetry Tracing

Dua pekerjaan dalam satu blok karena saling terkait: gate lint dipakai untuk memverifikasi kode tracing.

### 1. Gate lint yang akhirnya berjalan

Akar masalah: `typescript-eslint@8` menolak TypeScript 7.0.2 dengan pesan `typescript-eslint does not support TS 7.0`. Solusinya memasang dua TypeScript berdampingan:

- `typescript` dialias ke `@typescript/typescript6@^6.0.2` supaya parser ESLint mendapat API TS 6.
- `@typescript/native@7.0.2` tetap dipakai `npx tsc` lewat binary `tsc` yang ada di PATH.

Paket: `eslint@^9.39.5`, `@eslint/js@^9.39.5`, `typescript-eslint@^8.73.0`, `prettier@^3.10.1`.

Command:
```powershell
cd brand-store-app
npm run lint
```
Output (ekor):
```
  1:10  warning  'Context' is defined but never used. Allowed unused vars must match /^_/u  @typescript-eslint/no-unused-vars
  1:19  warning  'Next' is defined but never used. Allowed unused vars must match /^_/u     @typescript-eslint/no-unused-vars

✖ 29 problems (0 errors, 29 warnings)
LINT_EXIT=0
```

Tiga error pertama yang ditemukan gate ini sudah dibereskan:
- `src/services/tokenService.ts`: dua `catch {}` kosong diberi komentar alasan.
- `src/tests/integration/inventoryFlow.test.ts`: `let mockRecord` menjadi `const`.

Config `eslint.config.js` memakai `tseslint.config(...)` dengan `no-undef` mati untuk TS (TypeScript sudah menangani scope), `no-explicit-any` mati karena kode ini banyak memakai `any` di batas library, unused vars sebagai warning, dan ignore untuk `dist`, `node_modules`, `drizzle`, `.engram`, `loadtest`, `scripts`.

### 2. OpenTelemetry tracing

File baru:
- `src/services/observability/tracing.ts`: provider, propagator, sampler, exporter OTLP opsional, `initTracing`, `shutdownTracing`, `getTracer`, `formatTraceparent`, `resolveOtlpTracesUrl`.
- `src/middleware/tracing.ts`: server span per request, ekstraksi `traceparent` upstream, header response.
- `src/tests/tracing.test.ts`: 8 test.

Satu keputusan yang perlu dicatat: span tetap dibuat walau `OTEL_ENABLED=false`. Tanpa provider nyata, `trace.getTracer()` mengembalikan noop tracer dan trace ID menjadi `0000...`, sehingga korelasi log mati. Jadi yang dimatikan hanya export, bukan pembuatan span.

Command dan output test:
```powershell
node --import tsx/esm --test src/tests/tracing.test.ts
```
```
ok 8 - handler yang melempar error mencatat status ERROR dan exception
1..8
# tests 8
# pass 8
# fail 0
# duration_ms 878.1219
```

Typecheck setelah perubahan tipe di `src/types/hono.d.ts` (`traceId`, `spanId`):
```powershell
npx tsc --noEmit
```
```
TSC_EXIT=0
```

Suite penuh:
```powershell
npm test
```
```
1..429
# tests 861
# suites 57
# pass 861
# fail 0
# cancelled 0
# skipped 0
# todo 0
```

### 3. Smoke runtime nyata

Script sementara `smoke-tracing.ts` (dibuat, dijalankan, lalu dihapus) memanggil `initTracing({ exporter: InMemorySpanExporter })` lalu `app.request('/metrics/alerts')` dengan `traceparent` dari upstream.

Output:
```
[HTTP] GET http://localhost/metrics/alerts - 200 (4ms) trace=4bf92f3577b34da6a3ce929d0e0e4736
SMOKE status = 200
SMOKE x-trace-id = 4bf92f3577b34da6a3ce929d0e0e4736 / length 32
SMOKE traceparent = 00-4bf92f3577b34da6a3ce929d0e0e4736-549aa906db129ea2-01
SMOKE spans = 1
SMOKE span.name = GET /metrics/alerts
SMOKE span.kind = 1
SMOKE span.traceId = 4bf92f3577b34da6a3ce929d0e0e4736
SMOKE span.parentSpanId = 00f067aa0ba902b7
SMOKE span.status = 0
SMOKE span.attrs = {"http.request.method":"GET","url.path":"/metrics/alerts","url.scheme":"http","http.response.status_code":200}
```

Yang dibuktikan: trace ID upstream dipakai ulang (bukan trace baru), `parentSpanId` sama dengan span upstream, span SERVER (kind 1) tercatat, header keluar di response, dan baris log membawa `trace=`.

### 4. Format

Command:
```powershell
npx prettier --check --end-of-line auto src/services/observability/tracing.ts src/middleware/tracing.ts src/tests/tracing.test.ts src/app.ts src/index.ts src/config/logger.ts src/middleware/logging.ts src/types/hono.d.ts eslint.config.js package.json
```
```
Checking formatting...
All matched files use Prettier code style!
```

Catatan format:
- `--end-of-line auto` wajib karena file repo ber-CRLF; `prettier --check` polos selalu gagal walau isinya sudah rapi.
- `docs/OPERATIONS.md` dan `API-DOCS.md` sudah gagal `prettier --check` sejak sebelum blok ini (diverifikasi dengan `git show HEAD:...` ke file temp). Reformating seluruh dokumen akan mengubah 34 dan 203 baris yang tidak berkaitan, jadi tidak dilakukan supaya diff tetap fokus.

### 5. Dependency yang perlu dijelaskan

`ioredis@^5.11.1` dipasang eksplisit. `ioredis-mock@8.13.1` hanya punya `ioredis` sebagai peer dependency `^5`, dan install `--legacy-peer-deps` sebelumnya memangkasnya sehingga 15 suite gagal dengan `Cannot find module 'ioredis/built/utils/index'`. Setelah dipasang eksplisit, 861 test lulus.

`--legacy-peer-deps` tetap dipakai karena `typescript-eslint` belum mendukung TS 7 sebagai peer range.

### 6. Dokumentasi

- `docs/OPERATIONS.md`: section 8 baru "Distributed tracing (OpenTelemetry)" berisi tabel header, tabel env, cara menjalankan Jaeger lokal, dan batas yang diketahui; section "Yang belum ada" bergeser jadi 9 dan baris OpenTelemetry dihapus dari daftar itu.
- `API-DOCS.md`: subsection "Tracing header".
- `.env.example`: blok `OTEL_*` (91-98).

Yang berubah:
  - `TASK-CHECKLIST.md`: baris OpenTelemetry `[ ]` menjadi `[x]`, catatan item ESLint diperbarui (gate berfungsi, pre-commit hook masih kosong), blok bukti perintah memakai output baru, rekap 167/8/17.

Catatan:
  - Cakupan span hanya level HTTP. Query database dan HTTP keluar belum diinstrumentasi, jadi durasi di dalam span masih gabungan. Ini dicatat di `docs/OPERATIONS.md` dan di baris checklist.
  - Span processor memakai `BatchSpanProcessor` di produksi dan `SimpleSpanProcessor` saat exporter disuntik test, sehingga test tidak menunggu flush.
  - Rekap `TASK-CHECKLIST.md` naik dari 166 ke 167 DONE dan turun dari 18 ke 17 BELUM, total tetap 192.

---

## 2026-11-21 - Keamanan Web: Sanitasi Input dan Proteksi CSRF (baris 219)

Item ini menutup PRD "XSS prevention" dan "CSRF protection" yang sebelumnya hanya berupa stub:
`csrfMiddleware` lama cuma memeriksa ada tidaknya header, dan `sanitizationMiddleware` lama
menyimpan hasil sanitasi ke `sanitizedBody` yang tidak dibaca handler mana pun.

### 1. Typecheck

Command:
```powershell
npx tsc --noEmit
```
```
TSC_EXIT=0
```

### 2. Lint

Command:
```powershell
npm run lint
```
```
✖ 29 problems (0 errors, 29 warnings)

LINT_EXIT=0
```
29 warning adalah kode lama (unused argumen dan variabel) yang tidak berasal dari item ini.

### 3. Unit test

Command:
```powershell
npm test
```
```
1..433
# tests 884
# suites 61
# pass 884
# fail 0
# cancelled 0
# skipped 0
# todo 0
```
Naik dari 861 menjadi 884 karena `sanitization.test.ts` (18 test) dan `csrf.test.ts` (8 test)
menggantikan 3 test stub lama.

### 4. Smoke runtime CSRF lewat `app.request`

Server nyata tidak bisa dipakai di mesin ini (proses `src/index.ts` berhenti tanpa error setelah
mencetak "server running", dan `docker`/`bun` tidak terpasang), jadi verifikasi memakai `app.request`
di dalam repo lewat script sementara `scratch-csrf-smoke.ts` yang dihapus setelah dijalankan.

Script:
```ts
import { app } from './src/app.js';

const get = await app.request('/health', { method: 'GET' });
const setCookie = get.headers.get('set-cookie') ?? '';
const cookie = setCookie.split(';')[0];
// ... POST /api/v1/auth/login dengan variasi header
```
```
GET /health status = 200
set-cookie = csrf_token=07c99d44e0fb6ce8e2760e17b29a5f7ee2db58ffa1d30e336537dcc6b3142f79; Path=/; SameSite=Lax
POST login with cookie, no header = 403 CSRF_TOKEN_MISSING
POST login with wrong header = 403 CSRF_TOKEN_MISMATCH
POST login with matching double submit = 500
POST login with Bearer = 500
POST login without any cookie = 500
```

Yang dibuktikan:
- `GET /health` menerbitkan cookie `csrf_token` 64 karakter hex dengan `SameSite=Lax` dan `Path=/`,
  tanpa `HttpOnly` supaya JavaScript frontend bisa membacanya.
- POST yang membawa cookie tanpa header ditolak 403 `CSRF_TOKEN_MISSING`.
- POST dengan header tidak cocok ditolak 403 `CSRF_TOKEN_MISMATCH`.
- POST dengan nilai double submit yang cocok lolos middleware dan sampai ke handler. Status 500 di
  sini berasal dari koneksi database lokal yang menolak login, bukan dari CSRF.
- POST dengan `Authorization: Bearer` lolos.
- POST tanpa cookie sama sekali lolos, jadi login, guest checkout, dan callback tetap jalan.

### 5. Format

Command:
```powershell
npx prettier --check --end-of-line auto src/app.ts src/middleware/csrf.ts src/middleware/sanitization.ts src/tests/csrf.test.ts src/tests/sanitization.test.ts
```
```
Checking formatting...
All matched files use Prettier code style!
PRETTIER_EXIT=0
```

Catatan format:
- `npx prettier --check --end-of-line auto "src/**/*.ts"` untuk seluruh repo masih gagal di 133 file
  yang sudah tidak rapi sejak HEAD, jadi pemeriksaan per item dibatasi ke file yang disentuh.
- `docs/OPERATIONS.md` sudah gagal `prettier --check` sejak HEAD. Section 9 yang baru diverifikasi
  terpisah: salinan file dijalankan lewat `prettier --write`, lalu `git diff --no-index` menunjukkan
  hunk hanya di baris 14, 30, 52, 181, 222, dan 234, semuanya di luar section baru.
- `src/services/chat/chatService.ts`, `reviewService.ts`, `pageService.ts`, dan `routes/products.ts`
  juga sudah gagal prettier sejak HEAD (diverifikasi dengan `git show HEAD:...` ke file temp).
  `prettier --write` pada file-file itu menghasilkan churn 118/65/40/59 baris, jadi perubahan
  dikembalikan ke bentuk HEAD lalu diedit minimal.

### 6. Yang berubah

- `src/middleware/sanitization.ts`: `sanitizePlainText`, `sanitizeRichText`, `sanitizeValue`,
  `isSafeUrl`, dan `sanitizationMiddleware` yang membaca `c.req.raw.clone()`.
- `src/middleware/csrf.ts`: double submit cookie dengan `timingSafeEqual`, opsi `exemptPaths`,
  `allowBearerClients`, `secure`, dan `cookieDomain`.
- `src/app.ts`: memasang `csrfMiddleware` (exempt `/webhooks/*`, `/api/v1/payments/webhooks/*`,
  `/api/v1/banners/:id/events`) dan `sanitizationMiddleware` setelah `requestLogger`.
- `src/routes/products.ts`: sanitasi pada create, dan update memakai `productSchema.partial()`
  sebagai allowlist kolom sehingga body mentah tidak lagi disebar ke `db.update`.
- `src/services/content/pageService.ts`: title, content, metaTitle, metaDescription disanitasi pada
  create dan update.
- `src/services/reviews/reviewService.ts`: `comment` disanitasi sebagai plain text.
- `src/services/chat/chatService.ts`: `appendMessage` memakai `sanitizePlainText`.
- `src/tests/csrf.test.ts` (8 test) dan `src/tests/sanitization.test.ts` (18 test).
- `docs/OPERATIONS.md`: section 9 baru "CSRF dan sanitasi input", section "Yang belum ada" menjadi 10.
- `TASK-CHECKLIST.md`: baris 219 lengkap dengan detail implementasi, Section B dibersihkan dari baris
  migration yang sudah selesai, blok bukti perintah memakai output 884 test, catatan format repo.

### 7. Batas yang diketahui

- CSRF hanya menahan request yang membawa cookie `csrf_token`. API ini Bearer-only
  (`src/middleware/auth.ts` hanya membaca `Authorization`), jadi tidak ada cookie sesi yang bisa
  dipakai lintas situs hari ini. Middleware ini menjadi lapisan siap pakai saat frontend web mulai
  memakai cookie.
- Sanitasi adalah pengaman batas tulis, bukan pengganti escaping output. Renderer tetap wajib
  meng-escape saat menampilkan HTML.
- Enkripsi field sensitif, TLS 1.3, dan backup terjadwal tetap di luar item ini dan tetap `[~]`.


---

## 2026-11-22 - Ongkir Gratis Cross-Subsidy per Cabang (PRC-005)

Item ini menambahkan gratis ongkir yang dikonfigurasi admin cabang sendiri, dengan super admin
hanya memantau laba/rugi tanpa approval. Ongkir untuk satu produk target dapat ditanggung dengan
tiga mode: `absorb_on_target`, `cross_subsidy`, atau `manual`. Rekomendasi dihitung dari data
transaksi cabang sendiri, bukan model eksternal.

### 1. Typecheck

Command:
```powershell
npx tsc --noEmit
```
```
TSC_EXIT=0
```

### 2. Lint

Command:
```powershell
npm run lint
```
```
✖ 29 problems (0 errors, 29 warnings)

LINT_EXIT=0
```
29 warning tetap kode lama, tidak ada warning baru dari item ini.

### 3. Unit test item

Command:
```powershell
npx tsx --test src/tests/shippingSubsidy.test.ts
```
```
1..10
# tests 32
# suites 10
# pass 32
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 2260.0856
```

### 4. Unit test penuh

Command:
```powershell
npm test
```
```
1..443
# tests 916
# suites 71
# pass 916
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 10565.899
```
Naik dari 884 test / 61 suite menjadi 916 test / 71 suite karena `shippingSubsidy.test.ts`
menambah 32 test di 10 suite.

### 5. Format file baru

Command:
```powershell
npx prettier --check --end-of-line auto `
  src/services/subsidy/subsidyEngine.ts src/services/subsidy/subsidyRepository.ts `
  src/routes/subsidy.ts src/tests/shippingSubsidy.test.ts
```
```
Checking formatting...
All matched files use Prettier code style!
[prettier exit: 0]
```
Empat file baru dirapikan dengan `prettier --write --end-of-line auto` sebelum check. File lama
yang ikut disentuh tetap membawa drift format baseline HEAD, jadi tidak dijadikan gate.

### 6. Bug yang ditemukan dan diperbaiki

- `clipped` di `subsidyEngine.ts` sebelumnya membandingkan persentase yang sudah dipotong ceiling
  dengan dirinya sendiri, sehingga selalu `false`. `buildAllocation` sekarang menerima
  `requestedMarkupPercent` (persentase sebelum clamp) dan membandingkannya dengan nilai yang
  benar-benar dipakai. Peta `requestedPercent` mengikuti penambahan pada putaran realokasi.
- Dua ekspektasi test salah hitung: 15% dari 33.333 adalah 4.999,95 (bukan 499,95) dan total
  `markupCollected` untuk 2 unit adalah 9.999,9. Engine sudah benar, test yang dikoreksi.
- Token admin test dikoreksi ke `mock-admin-token` sesuai `src/middleware/auth.ts`.

### 7. Yang berubah

- `src/services/subsidy/subsidyEngine.ts`: mesin murni untuk mode, plafon markup
  (`min(maxMarkupPercent, ruang ke compareAtPrice)`), pembagian revenue share donor, alokasi
  berulang dengan `unallocatedAmount`, rekomendasi, verdict, dan penerapan markup ke baris cart.
- `src/services/subsidy/subsidyRepository.ts`: baca kandidat donor dari transaksi cabang, snapshot
  rekomendasi ke plan, CRUD plan, ledger `shippingSubsidyEvents`, dan laporan monitoring.
- `src/routes/subsidy.ts`: `GET /api/v1/branch/subsidy/plans`,
  `POST /api/v1/branch/subsidy/plans/recommendation`, `POST /api/v1/branch/subsidy/plans`,
  `PATCH`/`DELETE /api/v1/branch/subsidy/plans/:id`, `GET /api/v1/branch/subsidy/performance`,
  dan `GET /api/v1/admin/subsidy/monitoring`. Cabang selalu diambil dari `branchScope`, bukan body.
- `src/services/order/orderCreateService.ts`: memilih satu plan aktif per order (plan tertua yang
  targetnya ada di keranjang), menerapkan markup snapshot, dan menulis ledger hanya untuk order
  satu cabang.
- `src/services/auth/permissions.ts`: scope `subsidy.view` dan `subsidy.manage` masuk
  `ADMIN_PERMISSIONS`, `PERMISSION_DESCRIPTIONS`, dan `BRANCH_ADMIN_DEFAULTS`.
- `src/db/schema.ts`: tabel `shippingSubsidyPlans` dan `shippingSubsidyEvents`.
- `drizzle/0019_shipping_subsidy.sql`: DDL idempoten untuk dua tabel dan indeks unik
  `(branch_id, target_product_id)`.
- `src/app.ts`: mount `/api/v1/branch/subsidy` dan `/api/v1/admin`.
- `src/tests/shippingSubsidy.test.ts`: 32 test, termasuk guard route 401/403.

### 8. Batas yang diketahui

- Subsidi hanya berlaku untuk order satu cabang. Order multi cabang memakai ongkir normal supaya
  nominal yang diserap tidak ambigu.
- Rekomendasi memakai data transaksi yang sudah ada (unit terjual, omzet, `compareAtPrice`). Kalau
  brand ingin sinyal klik atau view, datanya belum ada di skema.
- Verifikasi route memakai `app.request` karena PostgreSQL lokal masih menolak login dan listener
  nyata tidak tersedia di mesin ini.

## 2026-11-22 - Console Admin Tahap 1 (admin-console)

Item ini menambahkan UI admin terpisah di folder `admin-console/`, setelah PRC-005 menyediakan
endpoint subsidi. Backend tidak diubah. Console melayani admin pusat (`admin`) dan admin cabang
(`branch_admin`), dengan navigasi dan halaman awal mengikuti scope yang diberikan server.

### 1. Typecheck

Command:
```powershell
cd admin-console
npm run typecheck
```
```
> tembus-admin-console@0.1.0 typecheck
> tsc --noEmit

TYPECHECK_EXIT=0
```

### 2. Lint

Command:
```powershell
npm run lint
```
```
> tembus-admin-console@0.1.0 lint
> eslint src tests vite.config.ts

LINT_EXIT=0
```
Tidak ada warning dan tidak ada error. `admin-console/` memakai flat config sendiri, terpisah dari
konfigurasi backend.

### 3. Unit test dan SSR render test

Command:
```powershell
npm test
```
```
# tests 36
# pass 36
# fail 0
TEST_EXIT=0
```
Test menutup format angka Indonesia, aturan izin dan navigasi, validasi form rencana, HTTP client
(envelope, header, 401, error jaringan), serta render login dan metrik subsidi lewat
`react-dom/server`.

### 4. Build produksi

Command:
```powershell
npm run build
```
```
vite v8.3.8 building client environment for production...
✓ 108 modules transformed.
dist/index.html                   0.49 kB │ gzip:   0.29 kB
dist/assets/index-C-twFxII.css   25.80 kB │ gzip:   5.88 kB
dist/assets/index-BC8YbSyO.js   378.08 kB │ gzip: 112.82 kB
✓ built in 223ms
BUILD_EXIT=0
```

### 5. Preview hasil build

Command:
```powershell
npm run preview -- --port 4173
Invoke-WebRequest http://localhost:4173/ -UseBasicParsing
Invoke-WebRequest http://localhost:4173/subsisdy-tidak-ada -UseBasicParsing
```
```
STATUS: 200
SPA FALLBACK STATUS: 200
```
`dist/index.html` tersaji dan rute yang tidak dikenal tetap membalas 200 supaya router sisi klien
yang menampilkan halaman 404. Preview dihentikan setelah dua request.

### 6. Bug yang ditemukan dan diperbaiki

- Test `manual mode demands at least one donor and rejects a broken row` gagal karena
  `validatePlanForm` menyimpan error per baris sebagai `manualMarkups.<index>.<field>`, sedangkan
  assertion memeriksa kunci `manualMarkups`. Kode editor sudah benar dan memang membaca kunci per
  baris, jadi assertion yang dikoreksi menjadi `manualMarkups.0.productId` dan
  `manualMarkups.0.markupPercent`.
- `tests/http.test.ts` gagal typecheck karena `let seen: Headers | null = null` menyempit ke `never`
  setelah closure. Diganti objek `captured` supaya tipe tidak menyempit.
- Import `SkeletonRows` yang tidak terpakai di halaman performa dihapus setelah tabel rencana per
  rencana dipindah ke pola tanpa skeleton ganda.

### 7. Yang berubah

- `admin-console/`: scaffold Vite, TypeScript, Tailwind v4, QueryClient, router, dan ESLint flat
  config.
- `admin-console/src/lib/`: HTTP client dengan envelope dan `ApiError`, session storage, format
  Rupiah dan tanggal Indonesia, aturan izin, helper validasi subsidi.
- `admin-console/src/auth/`: provider sesi, guard login, guard scope, penolakan role di luar staf.
- `admin-console/src/features/`: query per domain dan komponen dashboard, subsidi, serta metrik
  bersama.
- `admin-console/src/pages/`: login, dashboard, daftar rencana, editor rencana, performa cabang,
  monitoring pusat, tanpa akses, dan 404.
- `admin-console/tests/`: 36 test tanpa database.
- `admin-console/README.md`: cara jalan, peran, isi tahap 1, dan batas yang diketahui.

### 8. Batas yang diketahui

- Console tahap 1 belum punya storefront customer, CRUD produk, pesanan, kurir, editor izin,
  manajemen pengguna, maupun ekspor CSV/PDF.
- Verifikasi tidak menembak backend hidup karena PostgreSQL lokal menolak login dan Docker tidak
  tersedia. Bukti yang ada adalah typecheck, lint, unit test, SSR render test, build, dan preview
  statis, bukan klik-tembus ke API nyata.
- Saat mengedit rencana lama, label produk donor bisa tampil sebagai potongan ID karena backend
  menyimpan `appliedMarkups` hanya sebagai `productId`.

### 9. Commit dan push

Command:
```powershell
git add -A -- ':!*.file'
git -c user.name="tembus-bot" -c user.email="bot@tembus.local" commit -m "feat(admin-console): UI admin pusat dan cabang tahap 1"
git push origin main
git rev-list --left-right --count origin/main...HEAD
```
```
2b0dc68 feat(admin-console): UI admin pusat dan cabang tahap 1
To https://github.com/tembuslintasteknologi-tech/template_brand_store.git
   d2de2b3..2b0dc68  main -> main
0	0
```
Working tree setelah push hanya menyisakan `.file` yang tidak ikut di-commit.


## 2026-11-22 - Verifikasi Live Console Admin dan Perbaikan CSRF

Blok ini menutup catatan di dua blok sebelumnya yang menyebut verifikasi belum menembak backend
hidup. Docker dinyalakan, Postgres uji dibuat di port 55432 dan Redis di port 56379 supaya stack
LANCAR di port 5432/6379 tidak tersentuh. Backend dijalankan dengan `bun src/index.ts` plus override
env, lalu console diuji lewat browser nyata.

### 1. Perbaikan CSRF di klien console dan CORS backend

Gejala: setiap `POST` dari console dibalas 403 `CSRF_TOKEN_MISSING` walau cookie sesi sudah ada,
karena klien hanya mengirim header `Authorization` tanpa header CSRF. Proteksi tidak dimatikan,
justru klien yang diperbaiki.

Perubahan:
- `admin-console/src/lib/http.ts`: opsi `getCsrfToken`, pembacaan cookie `csrf_token`, priming GET
  `/products?limit=1` bila cookie belum ada, lalu header `X-CSRF-Token` pada setiap request mutasi.
- `brand-store-app/src/app.ts` baris 119: `X-CSRF-Token` ditambahkan ke `allowHeaders` CORS supaya
  deployment lintas origin tetap bisa memakai header itu.
- `admin-console/tests/http.test.ts`: 2 test baru untuk jalur priming dan jalur cookie yang sudah
  ada. Total test menjadi 38.

Command:
```powershell
cd admin-console
npm test
```
```
# tests 38
# pass 38
# fail 0
TEST_EXIT=0
```

Verifikasi lint backend untuk file yang diubah:
```powershell
cd brand-store-app
npx eslint src/app.ts
```
```
ESLINT_EXIT=0
```

### 2. Health backend uji

Command:
```powershell
Invoke-WebRequest -Uri "http://localhost:3000/health" -UseBasicParsing
```
```
STATUS 200
{"success":true,"data":{"status":"degraded","service":"brand-store-api","version":"2.0.0","uptimeSeconds":901,"checks":{"database":"up","redis":"up","storage":"down"}}}
```
Database dan Redis hidup. Storage (MinIO) belum jalan, jadi upload tetap di luar bukti blok ini.

### 3. Login dua peran dan semua endpoint console

Command login memakai cookie jar, priming GET untuk mengambil `csrf_token`, lalu
`POST /api/v1/auth/login`:
```
BRANCH_TOKEN_LEN=60 ADMIN_TOKEN_LEN=16
```
Panjang token berbeda karena satu token asli (60 karakter) dan satu token mock (16 karakter).

Endpoint yang dibalas 200 pada backend uji:
```
GET /api/v1/admin/permissions 200
GET /api/v1/admin/dashboard 200
GET /api/v1/admin/dashboard/charts?days=7 200
GET /api/v1/admin/alerts 200
GET /api/v1/admin/subsidy/monitoring 200
GET /api/v1/branch/subsidy/plans 200
GET /api/v1/branch/subsidy/performance 200
```
`branch_admin` mencoba `/admin/*` tetap 403, jadi guard backend tidak berubah oleh console.

### 4. Rekomendasi subsidi dari riwayat transaksi

Command:
```
POST /api/v1/branch/subsidy/plans/recommendation
```
```
STATUS 200
donors: []
expectedRecovery: 0
unallocatedAmount: 15000
verdict: "loss"
```
Cabang uji belum punya riwayat penjualan produk donor, jadi rekomendasi jujur mengembalikan nol
donor dan menandai seluruh ongkir sebagai tidak terpulihkan. Panel "Rugi" di UI menampilkan angka
yang sama.

### 5. Siklus hidup rencana lewat UI

Rencana `Gratis ongkir kaos demo` dibuat lewat halaman editor console dengan mode `cross_subsidy`
dan ongkir `15000`.
```
POST /api/v1/branch/subsidy/plans 201
PATCH /api/v1/branch/subsidy/plans/102fd9d6-e4a7-48dd-89c6-7f9b4a29ace8 200
PATCH /api/v1/branch/subsidy/plans/102fd9d6-e4a7-48dd-89c6-7f9b4a29ace8 200
DELETE /api/v1/branch/subsidy/plans/102fd9d6-e4a7-48dd-89c6-7f9b4a29ace8 200
```
Toggle nonaktif lalu aktif terbukti di database:
```
is_active = f  lalu  is_active = t
updated_at berubah pada kedua langkah
```
Hapus rencana lewat dialog konfirmasi "Hapus rencana?" berhasil, daftar berubah menjadi empty state
"Belum ada rencana". Setelah itu:
```
select count(*) from shipping_subsidy_plans;  -> 0
select plan_id, shipping_absorbed, markup_collected from shipping_subsidy_events;
                 plan_id | shipping_absorbed | markup_collected
-------------------------+-------------------+------------------
                         |          15000.00 |             0.00
```
Event ledger tetap ada dengan `plan_id` NULL, jadi riwayat tidak ikut terhapus saat rencana dihapus.

### 6. Rentang 7/30/90 hari

Klik tiga tombol rentang memicu tiga request berbeda dan `aria-pressed` ikut berpindah:
```
GET /api/v1/branch/subsidy/performance?from=2026-11-15...&to=... 200
GET /api/v1/branch/subsidy/performance?from=2026-10-23...&to=... 200
GET /api/v1/branch/subsidy/performance?from=2026-08-24...&to=... 200
```

### 7. Order nyata dan ledger subsidi

Checkout HTTP penuh belum bisa dipakai karena `listShippingOptions` butuh kuotasi kurir Tembus API
yang belum tersedia di lingkungan ini. Order uji dibuat lewat `createOrderWithItems`, jalur service
yang sama dengan `POST /api/v1/orders` dan `POST /api/v1/checkout`, memakai env uji 55432/56379.

```
{
  "orderId": "9c10edf2-83b3-4734-ad5d-56f1db06b8b7",
  "orderNumber": "ORD-1795338860843-417",
  "status": "pending",
  "itemsTotal": 298000,
  "shippingAmount": 0,
  "totalAmount": 298000,
  "subsidy": { "shippingAbsorbed": 15000, "markupCollected": 0, "netAmount": -15000 }
}
```
Baris ledger:
```
               order_id               |               plan_id                |     mode      | shipping_absorbed | markup_collected | net_amount
--------------------------------------+--------------------------------------+---------------+-------------------+------------------+------------
 9c10edf2-83b3-4734-ad5d-56f1db06b8b7 | 102fd9d6-e4a7-48dd-89c6-7f9b4a29ace8 | cross_subsidy |          15000.00 |             0.00 |  -15000.00
```
Order tersimpan dengan `shipping_amount 0.00` dan status `pending`. Stok `branch_inventory` cabang
Bandung masih 12 setelah order `pending`, jadi pengurangan stok belum terjadi di titik ini dan
belum diklaim sebagai bug.

### 8. Agregasi monitoring memakai ledger, bukan proyeksi rencana

Performance cabang:
```
STATUS 200
{"success":true,"data":{"from":"2026-10-23T16:14:33.000Z","to":"2026-11-22T09:14:33.000Z","branch":{"branchId":"6c62fedc-01d2-4c0f-ad36-65aea66ffdd6","branchName":"TEMBUS Cabang Bandung","shippingAbsorbed":15000,"markupCollected":0,"netAmount":-15000,"netPerOrder":-15000,"recoveryPercent":0,"orderCount":1,"verdict":"loss","plans":[{"planId":"102fd9d6-e4a7-48dd-89c6-7f9b4a29ace8","planName":"Gratis ongkir kaos demo","mode":"cross_subsidy","shippingAbsorbed":15000,"markupCollected":0,"netAmount":-15000,"netPerOrder":-15000,"recoveryPercent":0,"orderCount":1,"verdict":"loss"}]},"totals":{"shippingAbsorbed":15000,"markupCollected":0,"netAmount":-15000,"netPerOrder":-15000,"recoveryPercent":0,"orderCount":1,"verdict":"loss"}}}
```
Monitoring pusat:
```
STATUS 200
activePlanCount: 1
branches[0].branchName: "TEMBUS Cabang Bandung"
branches[0].shippingAbsorbed: 15000
branches[0].markupCollected: 0
branches[0].netAmount: -15000
branches[0].orderCount: 1
branches[0].verdict: "loss"
```
UI cabang menampilkan `Rp 15.000 diserap`, `Rp 0 markup`, `-Rp 15.000 selisih`, `0%`, `1 pesanan`,
dan badge `Rugi`. UI pusat menampilkan angka yang sama plus tabel per cabang dan per rencana.

### 9. Rencana terhapus tetap muncul di laporan

Setelah rencana dihapus, halaman performa cabang tetap menampilkan baris historis:
```
Rencana sudah dihapus
Nama rencana tidak ditemukan
Cross-subsidy antar produk   Rp 15.000   Rp 0   -Rp 15.000   1   Rugi
```
Ini membuktikan laporan membaca event ledger dengan left join ke rencana, bukan hanya rencana yang
masih aktif.

### 10. Verifikasi statis ulang setelah perbaikan

Command:
```powershell
cd admin-console
npm run typecheck
npm run lint
npm test
```
```
TYPECHECK_EXIT=0
LINT_EXIT=0
# tests 38
# pass 38
# fail 0
```

### 11. Yang berubah pada blok ini

- `admin-console/src/lib/http.ts`
- `admin-console/tests/http.test.ts`
- `brand-store-app/src/app.ts`

### 12. Batas yang masih terbuka

- Checkout HTTP penuh belum diuji karena kuotasi kurir Tembus API belum tersedia.
- Storage belum jalan, jadi unggah berkas belum diuji.
- `drizzle-kit migrate` gagal dengan `Cannot find module './src/config/unifiedConfig.js'` dari
  `drizzle.config.ts`. Skema uji dipasang lewat `drizzle-kit push` dengan config sementara, dan
  config itu sudah dihapus setelah dipakai. Drift antara SQL migrasi dan `schema.ts` belum
  dilaporkan sebagai temuan terpisah.
- Pengurangan stok untuk order `pending` belum terlihat, perlu dicek apakah memang terjadi saat
  pembayaran.

---

## 2026-11-22 - Perbaikan Jalur Migrasi Database (Runner SQL + Baseline)

### 1. Masalah

`npm run db:migrate` dan `bun run db:migrate` tidak bisa dipakai pada repo ini. Ada dua sebab
terpisah, dan keduanya harus dibereskan supaya database baru bisa dibangun dari nol.

- `drizzle.config.ts` mengimpor `./src/config/unifiedConfig.js`. drizzle-kit membundel file config
  dengan esbuild sendiri, sehingga specifier `.js` yang menunjuk sumber TypeScript tidak resolve
  dan perintah gagal sebelum menyentuh database.
- `drizzle/meta/_journal.json` hanya mencatat dua entry, `0000_init` dan `0006_complete_db_tables`,
  padahal folder `drizzle/` berisi 20 file SQL tulisan tangan. `drizzle-kit migrate` mengikuti
  journal, jadi `0001` sampai `0005` dan `0007` sampai `0019` akan dilewati dan database baru
  berakhir setengah jadi.

### 2. Bukti journal tidak lengkap

Command:
```powershell
Get-Content drizzle/meta/_journal.json -Raw
(Get-ChildItem drizzle -Filter *.sql).Count
```
```
{
  "version": "7",
  "dialect": "postgresql",
  "entries": [
    {
      "idx": 0,
      "version": "7",
      "when": 1794285949477,
      "tag": "0000_init",
      "breakpoints": true
    },
    {
      "idx": 6,
      "version": "7",
      "when": 1731257756000,
      "tag": "0006_complete_db_tables",
      "breakpoints": true
    }
  ]
}
20
```

### 3. Drift yang ditemukan lebih dulu

Sebelum runner ditulis, 20 file SQL yang ada dijalankan berurutan ke database kosong
`brand_store_probe` lewat `psql -v ON_ERROR_STOP=1`. Semua file OK, tetapi jumlah tabelnya tidak
sama dengan database acuan.

Command:
```powershell
Get-ChildItem drizzle -Filter "*.sql" | Sort-Object Name | ForEach-Object {
  Get-Content $_.FullName -Raw | docker exec -i tembus-brandstore-db psql -U postgres -d brand_store_probe -v ON_ERROR_STOP=1 -q -f -
}
```
```
OK   0000_init.sql
OK   0001_shipments.sql
OK   0002_admin_logs.sql
OK   0003_schema_drift.sql
OK   0004_content.sql
OK   0005_notifications.sql
OK   0006_complete_db_tables.sql
OK   0007_branches.sql
OK   0008_stock_transfers.sql
OK   0009_flash_sale_limits.sql
OK   0010_loyalty.sql
OK   0011_referral.sql
OK   0012_wallet_ledger.sql
OK   0013_banner_events.sql
OK   0014_pagination_indexes.sql
OK   0015_chat_cart_recovery_2fa.sql
OK   0016_admin_permissions.sql
OK   0017_pricing_engine.sql
OK   0018_banner_ab.sql
OK   0019_shipping_subsidy.sql
```
```
brand_store_probe : 55 tabel
brand_store       : 57 tabel
only in brand_store: review_helpful_votes, user_devices
only in probe      : (kosong)
```
Dua tabel itu ada di `src/db/schema.ts` dan dipakai `reviewService.ts` serta `pushService.ts`,
tetapi tidak pernah dibuat oleh file migrasi mana pun. Keduanya hanya masuk lewat `drizzle-kit
push`, jadi instalasi baru dari SQL selalu kehilangan dua tabel tersebut.

### 4. Migrasi baru 0020

`drizzle/0020_review_votes_devices.sql` menutup drift itu. Ditulis idempotent
(`CREATE TABLE IF NOT EXISTS`, `CREATE INDEX IF NOT EXISTS`) supaya database yang sudah punya
tabelnya tidak gagal, dan nama index serta constraint ditulis eksplisit supaya cocok dengan
`schema.ts`:

- `review_helpful_votes`: PK `id`, `review_id`, `user_id`, `created_at`, unique
  `review_helpful_review_user_idx (review_id, user_id)`, index `review_helpful_review_idx`,
  FK ke `reviews` dan `users` dengan `ON DELETE CASCADE`.
- `user_devices`: PK `id`, `user_id`, `platform`, `token`, `device_name`, `app_version`,
  `is_active`, `last_used_at`, `created_at`, `updated_at`, unique `user_devices_token_unique`,
  index `user_devices_user_idx`, `user_devices_platform_idx`, FK ke `users` dengan cascade.

### 5. Runner `src/db/migrate.ts`

`drizzle-kit migrate` tidak dipakai. Penggantinya runner SQL kecil dengan aturan yang eksplisit:

- Membaca semua `drizzle/*.sql`, urut nama file.
- Ledger `public.schema_migrations (name PK, checksum, applied_at)`. Nama ini sengaja beda dari
  `__drizzle_migrations` milik drizzle-kit, jadi tidak bertabrakan.
- Checksum sha256 per file. File yang sudah tercatat lalu isinya berubah akan menghentikan proses
  dengan exit 1, bukan dilewati diam-diam.
- Tiap file dijalankan dalam satu transaksi bersama insert ledger-nya, jadi satu file gagal tidak
  meninggalkan skema setengah jadi.
- `pg_advisory_lock` menjaga dua proses tidak menjalankan migrasi bersamaan. Koneksi dibatasi
  `max: 1` supaya lock dan insert memakai koneksi fisik yang sama.
- Mode `--dry-run`, `--status`, dan `--baseline`.
- `--baseline` hanya mencatat file sebagai sudah diterapkan tanpa menjalankan SQL. Ini untuk
  database lama yang skemanya sudah lengkap tetapi belum punya ledger (misalnya dibangun
  `drizzle-kit push`). Ditolak kalau ledger sudah berisi baris, dan ditolak kalau database masih
  kosong.

Pemeriksaan pendukung: tidak ada file migrasi yang memuat `BEGIN`/`COMMIT`/`ROLLBACK` eksplisit
maupun `CONCURRENTLY`, jadi membungkus tiap file dalam transaksi aman.

Command:
```powershell
(Select-String -Path "drizzle\*.sql" -Pattern '^\s*(BEGIN|COMMIT|ROLLBACK)\s*;' | Measure-Object).Count
(Select-String -Path "drizzle\*.sql" -Pattern 'CONCURRENTLY' | Measure-Object).Count
(Select-String -Path "drizzle\*.sql" -Pattern '\$\$' | Measure-Object).Count
```
```
0
0
0
```

### 6. Bukti apply pada database kosong

Command:
```powershell
docker exec tembus-brandstore-db psql -U postgres -c "CREATE DATABASE brand_store_migrate_test"
$env:DATABASE_URL="postgres://postgres:postgres@localhost:55432/brand_store_migrate_test"
node --import tsx/esm src/db/migrate.ts --status
node --import tsx/esm src/db/migrate.ts
```
```
Tercatat : 0 file
Menunggu : 21 file
  pending  0000_init.sql
  pending  0001_shipments.sql
  ...
```
```
  ok  0000_init.sql (130 ms)
  ok  0001_shipments.sql (23 ms)
  ok  0002_admin_logs.sql (18 ms)
  ok  0003_schema_drift.sql (34 ms)
  ok  0004_content.sql (32 ms)
  ok  0005_notifications.sql (37 ms)
  ok  0006_complete_db_tables.sql (298 ms)
  ok  0007_branches.sql (50 ms)
  ok  0008_stock_transfers.sql (28 ms)
  ok  0009_flash_sale_limits.sql (21 ms)
  ok  0010_loyalty.sql (39 ms)
  ok  0011_referral.sql (51 ms)
  ok  0012_wallet_ledger.sql (8 ms)
  ok  0013_banner_events.sql (20 ms)
  ok  0014_pagination_indexes.sql (14 ms)
  ok  0015_chat_cart_recovery_2fa.sql (53 ms)
  ok  0016_admin_permissions.sql (16 ms)
  ok  0017_pricing_engine.sql (54 ms)
  ok  0018_banner_ab.sql (34 ms)
  ok  0019_shipping_subsidy.sql (39 ms)
  ok  0020_review_votes_devices.sql (33 ms)

Selesai. Diterapkan sekarang: 21, total tercatat: 21.
```

### 7. Bukti bentuk akhir skema sama dengan database acuan

Command:
```powershell
docker exec tembus-brandstore-db psql -U postgres -d brand_store_migrate_test -t -c "select count(*) from information_schema.tables where table_schema='public'"
# lalu bandingkan daftar tabel dengan brand_store, ledger dikecualikan
Compare-Object (daftar brand_store) (daftar brand_store_migrate_test tanpa schema_migrations)
```
```
58            (termasuk schema_migrations)
57            (tabel bisnis)
IDENTIK       (selisih daftar tabel vs brand_store: kosong)
```

### 8. Bukti idempotensi (re-run)

Command:
```powershell
node --import tsx/esm src/db/migrate.ts
```
```
Semua 21 migrasi sudah diterapkan. Tidak ada yang dijalankan.
exit=0
```

### 9. Bukti checksum drift ditolak

Command:
```powershell
docker exec tembus-brandstore-db psql -U postgres -d brand_store_migrate_test -q -c "update schema_migrations set checksum='deadbeef' where name='0006_complete_db_tables.sql'"
node --import tsx/esm src/db/migrate.ts
```
```
CHECKSUM BERUBAH 0006_complete_db_tables.sql
  tercatat: deadbeef
  sekarang: 66b6a281fd3694d9a98028ae6973d8cb03146fed3d8db914d781ee3e6ea4e409
  File yang sudah pernah diterapkan tidak boleh diubah. Buat migrasi baru.
exit=1
```

### 10. Bukti `--baseline` untuk database lama

Database `brand_store_baseline_test` diisi 21 file SQL lewat `psql` tanpa ledger, persis kondisi
database yang dibangun `drizzle-kit push`. Hasilnya 57 tabel, ledger belum ada.

Command:
```powershell
$env:DATABASE_URL="postgres://postgres:postgres@localhost:55432/brand_store_baseline_test"
node --import tsx/esm src/db/migrate.ts --baseline
node --import tsx/esm src/db/migrate.ts
node --import tsx/esm src/db/migrate.ts --baseline
```
```
Baseline selesai: 21 file dicatat sebagai sudah diterapkan (57 tabel terdeteksi). Tidak ada SQL yang dijalankan.
```
```
Semua 21 migrasi sudah diterapkan. Tidak ada yang dijalankan.
```
```
Baseline dibatalkan: schema_migrations sudah berisi 21 baris. Baseline hanya boleh sekali, sebelum ada migrasi yang benar-benar dijalankan.
exit=1
```
Baseline pada database kosong juga ditolak, supaya tidak ada yang mengira skema sudah terbentuk:
```
Baseline dibatalkan: database masih kosong. Jalankan db:migrate biasa supaya SQL-nya benar-benar dieksekusi.
exit=1
```

### 11. Bukti jalur perintah `bun run db:migrate`

Command:
```powershell
docker exec tembus-brandstore-db psql -U postgres -c "CREATE DATABASE brand_store_bun_test"
$env:DATABASE_URL="postgres://postgres:postgres@localhost:55432/brand_store_bun_test"
cd brand-store-app
bun run db:migrate
```
```
$ node --import tsx/esm src/db/migrate.ts
Folder migrasi : ...\brand-store-app\drizzle
Jumlah file    : 21
Database       : postgres://***@localhost:55432/brand_store_bun_test

  ok  0000_init.sql (120 ms)
  ...
  ok  0020_review_votes_devices.sql (33 ms)

Selesai. Diterapkan sekarang: 21, total tercatat: 21.
exit=0
```
Verifikasi tabel pada database itu, termasuk dua tabel yang sebelumnya hilang:
```
58   (termasuk schema_migrations)
57   (tabel bisnis)

Table "public.review_helpful_votes"
 "review_helpful_review_idx" btree (review_id)
 "review_helpful_review_user_idx" UNIQUE, btree (review_id, user_id)
 "review_helpful_votes_review_id_reviews_id_fk" FOREIGN KEY (review_id) REFERENCES reviews(id) ON DELETE CASCADE
 "review_helpful_votes_user_id_users_id_fk" FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE

Table "public.user_devices"
 "user_devices_platform_idx" btree (platform)
 "user_devices_token_unique" UNIQUE CONSTRAINT, btree (token)
 "user_devices_user_idx" btree (user_id)
 "user_devices_user_id_users_id_fk" FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
```

### 12. Bukti `drizzle.config.ts` sudah bisa dimuat

Command:
```powershell
Remove-Item Env:DATABASE_URL
npx drizzle-kit export
```
```
CREATE TABLE "admin_logs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"actor_id" uuid,
	"action" varchar(100) NOT NULL,
	...
exit=0
```
Config sekarang hanya memakai `dotenv` plus `process.env.DATABASE_URL`, tanpa impor dari `src/`,
jadi perintah drizzle-kit lain (`generate`, `push`, `studio`) tidak lagi gagal di tahap config.

### 13. Gate statis dan suite test

Command:
```powershell
npx tsc --noEmit
npx eslint "src/db/migrate.ts"
$env:DATABASE_URL="postgres://postgres:postgres@localhost:55432/brand_store_migrate_test"
$env:REDIS_URL="redis://localhost:56379"
node --import tsx/esm --test "src/tests/**/*.test.ts"
```
```
tsc exit=0
eslint exit=0
# tests 916
# suites 71
# pass 916
# fail 0
# cancelled 0
# skipped 0
```

### 14. Yang berubah pada blok ini

- `brand-store-app/src/db/migrate.ts` (baru)
- `brand-store-app/drizzle/0020_review_votes_devices.sql` (baru)
- `brand-store-app/drizzle.config.ts`
- `brand-store-app/package.json` (`db:migrate`, `db:migrate:status`, `db:migrate:baseline`)

### 15. Batas yang masih terbuka

- `drizzle/meta/_journal.json` tetap tidak lengkap dan sengaja tidak disentuh. `db:generate` akan
  membandingkan `schema.ts` dengan snapshot `0000`, jadi hasilnya tidak bisa dipakai langsung.
  Jalur resmi sekarang runner SQL; `db:generate` dan `db:push` sebaiknya tidak dipakai lagi untuk
  membentuk skema.
- Database yang sudah hidup (`brand_store`, staging, produksi) harus menjalankan
  `db:migrate --baseline` sekali sebelum `db:migrate` berikutnya. Ini belum dijalankan ke database
  bersama mana pun, hanya ke database uji terpisah di port 55432.
- `src/db/migrate.ts` belum punya unit test khusus. Buktinya berupa eksekusi nyata pada enam
  database uji (kosong, re-run, checksum drift, baseline, baseline ditolak, `bun run`).
- Runner belum menangani migrasi yang sengaja butuh di luar transaksi (misalnya
  `CREATE INDEX CONCURRENTLY`). Kalau nanti dibutuhkan, perlu penanda per file.

## 2026-12-19 - Upload Media Produk dan Object Storage (CAT-004)

Menutup baris CAT-004 (`Upload gambar produk, maks 10 + 1 video`) dan baris pendukung
`Setup file storage S3/MinIO + upload helper` serta `/health` storage.

### 1. File yang berubah

- `brand-store-app/src/services/storage/storageService.ts` (baru): validasi batch upload,
  batas gambar/video, daftar MIME yang diizinkan, key object dengan guard traversal, klien
  `@aws-sdk/client-s3`, `ensureBucket` otomatis, `putObject`, `getObject` (Range), `deleteObject`,
  `isStorageHealthy` (HeadBucket), dan pemetaan error ke HTTP.
- `brand-store-app/src/routes/uploads.ts` (baru): `POST /api/v1/admin/uploads` (multipart,
  admin only), `DELETE /api/v1/admin/uploads?key=...` (admin only), dan proxy publik
  `GET /api/v1/uploads/<key>` dengan ETag, 304, Range 206, Cache-Control immutable, nosniff.
- `brand-store-app/src/config/unifiedConfig.ts`: blok `storage` membaca `STORAGE_*` dengan
  fallback `MINIO_*`, lalu default. Batas default: gambar 5 MB, video 50 MB, 10 gambar, 1 video.
- `brand-store-app/src/app.ts`: mount route upload dan health storage memakai `isStorageHealthy()`.
- `brand-store-app/src/db/schema.ts`: kolom `products.video_url`.
- `brand-store-app/drizzle/0021_product_video.sql` (baru): tambah kolom `video_url`.
- `brand-store-app/drizzle/0022_schema_drift_catalog_wishlists.sql` (baru): penutup drift idempoten
  untuk tabel katalog/wishlist yang sebelumnya hanya ada di database acuan.
- `brand-store-app/src/validators/schemas.ts`: `mediaUrlSchema` (http(s) absolut atau path proxy
  dengan satu leading slash; protocol-relative `//host` ditolak), dipakai `images` (maks 10) dan
  `videoUrl` nullable.
- `brand-store-app/src/routes/products.ts`: `PUT /:id` menerima dan membersihkan `videoUrl`.
- `brand-store-app/src/routes/flashSales.ts`, `loyalty.ts`, `referral.ts`, `wallet.ts`: middleware
  gate dan auth di-scope ke path sub-app masing-masing, bukan `.use('*')`, supaya route sibling
  seperti `/admin/uploads` tidak ikut terkena gate `flash_sale`.
- `docker-compose.yml`: service `storage` (`adobe/s3mock:5.2.3`) dengan volume dan healthcheck;
  API mendapat env `STORAGE_*` dan `depends_on: storage`.
- `brand-store-app/.env.example`: blok konfigurasi `STORAGE_*` dan fallback `MINIO_*`.
- `brand-store-app/package.json` + `package-lock.json`: dependensi `@aws-sdk/client-s3`.
- `brand-store-app/src/tests/storage.test.ts` (baru, 20 test) dan tambahan assertion di
  `src/tests/config.test.ts`.

### 2. Migrasi database uji

Database baru `brand_store_cat004` di Postgres port 55432, terpisah dari stack LANCAR.

```powershell
$env:DATABASE_URL="postgres://postgres:postgres@localhost:55432/brand_store_cat004"
node --import tsx/esm src/db/migrate.ts --status
```

```text
Jumlah file    : 23
Database       : postgres://***@localhost:55432/brand_store_cat004

Tercatat : 23 file
Menunggu : 0 file
  applied  0000_init.sql
  ...
  applied  0021_product_video.sql
  applied  0022_schema_drift_catalog_wishlists.sql
status_exit=0
```

### 3. Konfigurasi storage dan health

`/health` memakai `isStorageHealthy()` (HeadBucket), bukan TCP connect.

```powershell
curl.exe -s -i http://localhost:3100/health
```

```text
health=200 {"success":true,"data":{"status":"ok","service":"brand-store-api","version":"2.0.0","uptimeSeconds":33,"checks":{"database":"up","redis":"up","storage":"up"}}}
```

Bucket `brand-store` terkonfirmasi ada lewat SDK `ListBucketsCommand` ke endpoint storage uji:
`buckets=brand-store`.

### 4. Upload live

Batch 10 gambar + 1 video dalam satu request multipart:

```text
POST /api/v1/admin/uploads -> 201
key gambar: uploads/images/2026/12/...png
key video : uploads/videos/2026/12/a6be17a9-c592-4ea3-bac6-9cadd8a45279.mp4
```

Probe ulang setelah container uji di-restart (bucket kosong karena container uji dibuat tanpa
volume, jadi `ensureBucket` membuat ulang bucket saat upload pertama):

```powershell
curl.exe -s -H "Authorization: Bearer mock-admin-token" -F "kind=image" -F "files=@img1.png;type=image/png" http://localhost:3100/api/v1/admin/uploads
```

```text
HTTP 201
{"success":true,"data":{"files":[{"key":"uploads/images/2026/12/56b9c7b4-32f1-4d5d-81dc-a862ff1e149d.png","url":"/api/v1/uploads/uploads/images/2026/12/56b9c7b4-32f1-4d5d-81dc-a862ff1e149d.png","contentType":"image/png","size":70,"kind":"image","fileName":"img1.png"}],"images":["/api/v1/uploads/uploads/images/2026/12/56b9c7b4-32f1-4d5d-81dc-a862ff1e149d.png"],"videoUrl":null,"limits":{"maxImageBytes":5242880,"maxVideoBytes":52428800,"maxImages":10,"maxVideos":1}}}
```

### 5. Proxy publik: GET, Range, ETag, byte identik

```text
GET /api/v1/uploads/uploads/images/2026/12/56b9c7b4-32f1-4d5d-81dc-a862ff1e149d.png
http=200 size=70 type=image/png
X-Content-Type-Options: nosniff
Cache-Control: public, max-age=31536000, immutable
Accept-Ranges: bytes
ETag: "2cd8bde463f5d82aae0f0cec061d6b8f"
Content-Length: 70
bytes_equal=True

Range video bytes=0-5
HTTP/1.1 206 Partial Content
Content-Range: bytes 0-5/24
Content-Length: 6
range_bytes=00-00-00-18-66-74

If-None-Match: <etag> -> 304
```

### 6. Validasi upload live

```text
11 gambar                 -> 400 TOO_MANY_IMAGES
2 video                   -> 400 TOO_MANY_VIDEOS
text/plain                -> 415 UNSUPPORTED_MEDIA_TYPE
gambar 5.1 MB             -> 413 FILE_TOO_LARGE
body JSON non-multipart   -> 415 INVALID_CONTENT_TYPE
tanpa auth                -> 401 UNAUTHORIZED
token branch admin        -> 403 FORBIDDEN
```

Contoh respons MIME dan role terbaru:

```text
{"success":false,"error":{"code":"UNSUPPORTED_MEDIA_TYPE","message":"Tipe file tidak didukung: text/plain;charset=utf-8"}} http=415
{"success":false,"error":{"code":"FORBIDDEN","message":"Forbidden: Admin access required"}} http=403
```

### 7. Hapus objek dan guard key

```text
DELETE /api/v1/admin/uploads?key=uploads/images/2026/12/56b9c7b4-32f1-4d5d-81dc-a862ff1e149d.png
-> 200 {"success":true,"data":{"key":"...","deleted":true}}
GET URL yang sama -> 404 {"success":false,"error":{"code":"NOT_FOUND","message":"File tidak ditemukan"}}
DELETE tanpa key -> 400 KEY_REQUIRED
DELETE ?key=products/../secret -> 400 INVALID_KEY
GET /api/v1/uploads/products/..%2Fsecret -> 400 INVALID_KEY
```

### 8. Update produk dengan videoUrl

```text
PUT /api/v1/products/<id> videoUrl valid -> 200
GET /api/v1/products/kaos-tembus-demo -> 200
  title=Kaos TEMBUS Demo
  videoUrl=/api/v1/uploads/uploads/videos/2026/12/a6be17a9-c592-4ea3-bac6-9cadd8a45279.mp4
  imagesCount=9
  firstImage=/api/v1/uploads/uploads/images/2026/12/69fd6698-4afb-4b5f-8cb4-27a7a3201860.png
PUT videoUrl "//evil.example/x.mp4" -> 400
  {"success":false,"error":{"_errors":[],"videoUrl":{"_errors":["URL media harus http(s) absolut atau path absolut"]}}}
```

Catatan lingkungan: container storage uji (`tembus-brandstore-storage`) dijalankan lewat
`docker run` tanpa volume, jadi objek dari batch sebelumnya hilang saat container restart dan URL
lama di produk demo mengembalikan 404. Compose repo sendiri sudah memberi volume `s3mockdata`.

### 9. Regresi feature gate route admin

Setelah gate sub-route di-scope per path:

```text
GET /api/v1/admin/referrals -> 200
GET /api/v1/admin/referrals/program -> 200
GET /api/v1/admin/flash-sales -> 403 FEATURE_DISABLED (fitur tetap off, bukan bocor)
GET /api/v1/admin/loyalty -> 403 FEATURE_DISABLED
GET /api/v1/admin/wallet -> 403 FEATURE_DISABLED
GET /api/v1/admin/subscriptions -> 404
/admin/referrals tanpa auth -> 401
/admin/referrals token branch admin -> 403 FORBIDDEN
```

### 10. Gate statis dan test

```powershell
npx tsc --noEmit
npm run lint
npx prettier --check --end-of-line auto src/routes/uploads.ts src/services/storage/storageService.ts src/tests/storage.test.ts
node --import tsx/esm --test src/tests/storage.test.ts src/tests/config.test.ts
npm test
```

```text
tsc_exit=0
lint_exit=0 (29 warnings, 0 errors)
All matched files use Prettier code style! (prettier_check_exit=0)
# tests 26
# suites 7
# pass 26
# fail 0
test_exit=0

Full suite (env DB 55432 / brand_store_cat004, Redis 56379, storage 59000):
# tests 936
# suites 77
# pass 936
# fail 0
# cancelled 0
# skipped 0
test_exit=0
```

### 11. Compose dan Docker build

```text
docker compose config --quiet -> exit 0
docker build -f brand-store-app/Dockerfile -t tembus-brandstore-api:cat004 .
-> sukses, image sha256:f343712ecc3c24a4b36918f64da9d6c505b5eade27ec94a77c9afa149d90cf83
   size 763897796 byte (~764 MB)
```

### 12. Batas yang masih terbuka

- UI upload di `admin-console/` belum dibuat. Item CAT-004 di checklist adalah endpoint backend
  dan storage; console upload adalah pekerjaan lanjutan terpisah.
- Tier gratis `adobe/s3mock` menyimpan objek di memori bila container dijalankan tanpa volume.
  Compose repo sudah memasang volume `s3mockdata`; deployment nyata tinggal mengganti endpoint,
  kredensial, dan bucket ke S3/MinIO.
- Belum ada virus scan atau transcoding video; validasi hanya MIME dari klien, ukuran, jumlah,
  dan key guard. File disajikan dengan `nosniff` dan tanpa eksekusi server-side.
- `drizzle-kit generate` tetap tidak dipakai karena journal tidak lengkap; jalur migrasi resmi
  tetap runner SQL `src/db/migrate.ts`.

## 2026-12-30 - Peran Produksi, Payment Gateway, Akun Cabang, Analitik Cabang (PROD-001)

Lingkup: role `super_admin`, konfigurasi payment gateway (secret terenkripsi, response redacted, key dilindungi dari endpoint settings generik), pengelolaan akun `branch_admin` oleh admin pusat, analitik per cabang di console, pengerasan webhook pembayaran, dokumentasi aturan kerja.

### 1. Backend

```powershell
cd "E:\TEMBUS LINTAS TEKNOLOGI\TEMPLATE WEB MARKETPLACE\brand-store-app"
npx tsc --noEmit
-> exit 0

npm run lint
-> 27 problems (0 errors, 27 warnings), exit 0

npm test
# tests 948
# suites 78
# pass 948
# fail 0
# cancelled 0
# skipped 0
# todo 0
-> exit 0
```

Test baru: `src/tests/paymentGateway.test.ts` (guard role, validasi schema, enkripsi dan redaksi secret, payload rusak, proteksi setting, validasi akun cabang). Tambahan assertion di `adminPermissions.test.ts`, `branchScope.test.ts`, dan `payment.test.ts`.

### 2. Admin console

```powershell
cd "E:\TEMBUS LINTAS TEKNOLOGI\TEMPLATE WEB MARKETPLACE\admin-console"
npm run typecheck
-> exit 0

npm run lint
-> exit 0

npm test
# tests 42
# pass 42
# fail 0
-> exit 0

npm run build
vite v8.3.8 building client environment for production...
114 modules transformed.
built in 389ms
-> exit 0
```

File baru: `src/pages/BranchAnalyticsPage.tsx`, `src/pages/BranchAccountsPage.tsx`, `src/pages/PaymentGatewayPage.tsx`, `src/features/branchAnalytics/api.ts`, `src/features/branchAccounts/api.ts`, `src/features/paymentGateway/api.ts`.

### 3. Batas verifikasi yang belum dijalankan

- Postgres lokal di port 5432 menolak kredensial `.env` (`password authentication failed for user "postgres"`), dan Docker daemon tidak berjalan (`open //./pipe/dockerDesktopLinuxEngine: The system cannot find the file specified`), jadi verifikasi live DB dan browser untuk alur baru belum dijalankan.
- Verifikasi webhook dengan kredensial Midtrans/Xendit asli tetap menunggu staging dan kredensial owner.
- Ringkasan dan matriks peran ada di `docs/PRODUCTION-READINESS.md`; bukti terstruktur ada di `docs/task-evidence/PROD-001.md`.

## 2026-12-31 - Pengerasan Autentikasi, Rotasi Refresh, Guard Produksi (PROD-002)

Lingkup: hapus token mock dari `authMiddleware`, login hanya menerbitkan JWT bertanda tangan, lockout 429, akun nonaktif 403, refresh rotation sekali pakai dan penolakan replay, logout mencabut access dan refresh, `productionGuard` menolak secret default/placeholder/kurang dari 32 karakter dan CORS `*`, console menyimpan refresh token dan refresh single-flight saat 401, migrasi test ke helper JWT bertanda tangan.

### 1. Backend

```powershell
cd "E:\TEMBUS LINTAS TEKNOLOGI\TEMPLATE WEB MARKETPLACE\brand-store-app"
npx tsc --noEmit
-> exit 0

npm run lint
-> 27 problems (0 errors, 27 warnings), exit 0

npm test
# tests 961
# pass 961
# fail 0
# skipped 0
-> exit 0
```

Test baru: `src/tests/authTokenSecurity.test.ts` (token mock ditolak 401, token tanpa `typ` access ditolak, refresh token ditolak sebagai bearer, token dari `issueTokenPair` diterima, rotasi refresh dan replay ditolak, logout mencabut token, signature asing ditolak, token kedaluwarsa ditolak, production guard menolak default dan placeholder `.env.example`). Helper baru: `src/tests/helpers/authTokens.ts`. Migrasi bearer token di 7 file test: `adminPermissions`, `branchDashboard`, `branchRoutes`, `paymentGateway`, `shippingSubsidy`, `stockTransfer`, `storage`. Perbaikan tanggal tetap di `promoStacking.test.ts` (`now` eksplisit) agar test tidak bergantung jam dinding.

### 2. Admin console

```powershell
cd "E:\TEMBUS LINTAS TEKNOLOGI\TEMPLATE WEB MARKETPLACE\admin-console"
npm run typecheck
-> exit 0
npm run lint
-> exit 0
npm test
# tests 44
# pass 44
# fail 0
-> exit 0
npm run build
-> exit 0 (114 modules transformed, built in 1.11s)
```

Perubahan: `src/types/api.ts`, `src/lib/session.ts`, `src/lib/http.ts`, `src/auth/AuthProvider.tsx`, `tests/http.test.ts`.

### 3. Verifikasi live DB, API, dan guard produksi

Lingkungan: PostgreSQL 17 sementara `127.0.0.1:55433` database `brand_store_prod001` (23 migrasi diterapkan, seed admin@tembus.test dan owner@tembus.test), API `bun run src/index.ts` port 3187, console Vite port 5173 dengan `VITE_PROXY_TARGET=http://127.0.0.1:3187`.

```text
node live-check.mjs
summary: 32/32 checks passed

Termasuk: health database up, login admin/super_admin/customer dengan token pair 900/604800 detik,
token mock lama 401, customer 403 di admin, admin 403 di payment gateway, super_admin baca/simpan
gateway redacted tanpa plaintext, admin buat/list/suspend/aktifkan branch_admin, akun suspended 403,
branch_admin login membawa branchId dan bisa dashboard cabang, branch_admin 403 di payment gateway,
akun cabang, dan analitik lintas cabang, admin 200 di analitik cabang, webhook midtrans signature
palsu 401, refresh rotate dan replay 401, token hasil rotasi valid, logout mencabut access dan refresh,
lockout 5 percobaan gagal 429 + Retry-After, refresh super_admin berhasil.
```

```text
Query PostgreSQL:
settings payment.gateways: has_plaintext=f, has_encrypted=t, hint=****9315
admin_logs: branch_account.create=1, branch_account.update=2, payment.gateway_update=1
```

```text
NODE_ENV=production bun run src/index.ts (tanpa override secret, .env placeholder)
exit 1
error: Konfigurasi produksi belum aman:
- JWT_SECRET wajib diisi dengan nilai acak minimal 32 karakter
- JWT_REFRESH_SECRET wajib diisi dengan nilai acak minimal 32 karakter
- TOTP_ENCRYPTION_KEY wajib diisi (minimal 32 byte / 64 hex)
- CORS_ORIGIN wajib diisi origin console yang eksplisit, bukan *
```

Catatan: `/health` sesi ini melaporkan `database: up`, `redis: up`, `storage: down` karena S3Mock tidak dijalankan; verifikasi storage CAT-004 2026-12-19 tetap bukti terpisah.

### 4. Verifikasi browser console

```text
http://127.0.0.1:5173/login
- login admin@tembus.test -> /dashboard, nav tanpa Payment gateway
- /branch-accounts -> akun Admin Cabang Live CBG-BDG tampil
- /branch-analytics -> laporan 3 cabang tampil
- token localStorage dirusak -> reload -> 1 request /auth/refresh -> token pulih 3 bagian, halaman tetap tampil
- Akun -> Keluar dari console -> /login, localStorage session null
- login owner@tembus.test -> nav Payment gateway muncul -> /payment-gateway menampilkan Server key tersimpan (****9315)
- login admin@tembus.test -> /payment-gateway menampilkan AKSES DITOLAK
- login branch_admin -> nav hanya Rencana ongkir dan Performa cabang, /payment-gateway AKSES DITOLAK, /subsidy menampilkan empty state
```

### 5. Batas yang masih terbuka

- Webhook Midtrans/Xendit nyata di staging tetap butuh kredensial dan akses staging milik owner.
- Secret produksi (`JWT_SECRET`, `JWT_REFRESH_SECRET`, `TOTP_ENCRYPTION_KEY`, `CORS_ORIGIN`, `SUPER_ADMIN_*`) wajib diisi owner; guard sekarang menolak placeholder `.env.example`.
- Bukti terstruktur ada di `docs/task-evidence/PROD-002.md` dan pembaruan `docs/task-evidence/PROD-001.md`.

---

## 2026-12-31 - Smoke Test Live, State Machine Order, Restore DB (PROD-003)

Perubahan: `scripts/smoke-test.mjs` ditulis ulang mengikuti kontrak API saat ini; `src/routes/orders.ts` menegakkan `validateTransition` pada `PATCH /api/v1/orders/admin/:id/status` (400 `INVALID_TRANSITION`); `scripts/restore-db.ps1` mengirim `--dbname` ke `pg_restore`.

### 1. Backend, console, dan format

```powershell
cd "E:\TEMBUS LINTAS TEKNOLOGI\TEMPLATE WEB MARKETPLACE\brand-store-app"
npx tsc --noEmit
-> exit 0
npm run lint
-> 27 problems (0 errors, 27 warnings)
-> exit 0
npm test
# tests 961
# pass 961
# fail 0
# skipped 0
-> exit 0
npx prettier --check src/routes/orders.ts scripts/smoke-test.mjs
Checking formatting...
All matched files use Prettier code style!
-> exit 0

cd "E:\TEMBUS LINTAS TEKNOLOGI\TEMPLATE WEB MARKETPLACE\admin-console"
npm run typecheck
-> exit 0
npm test
# tests 44
# pass 44
# fail 0
# skipped 0
-> exit 0
```

### 2. Live API dengan PostgreSQL, Redis, dan S3Mock

Lingkungan: PostgreSQL 17 sementara `127.0.0.1:55433` database `brand_store_smoke` (23 migrasi, seed admin dan super_admin), Redis container `127.0.0.1:56379`, S3Mock `127.0.0.1:59000` bucket `brand-store`, API `bun run src/index.ts` port 3187. Nilai secret pengujian hanya di environment proses.

```powershell
$env:DATABASE_URL='postgres://postgres@127.0.0.1:55433/brand_store_smoke'
$env:ADMIN_EMAIL='admin@brandstore.com'
$env:ADMIN_PASSWORD='<nilai seed dari environment pengujian, tidak dicatat>'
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

curl http://127.0.0.1:3187/health
{"success":true,"data":{"status":"ok","service":"brand-store-api","version":"2.0.0","uptimeSeconds":182,"checks":{"database":"up","redis":"up","storage":"up"}}}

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

### 3. Backup dan restore database end-to-end

```powershell
$env:DATABASE_URL='postgres://postgres@127.0.0.1:55433/brand_store_smoke'
./scripts/backup-db.ps1 -OutputDir <temp>
Backup brand_store_smoke@127.0.0.1:55433 ke <temp>\brand_store_smoke-20261231-102036.dump
Selesai: brand_store_smoke-20261231-102036.dump (0.16 MB)
dump=brand_store_smoke-20261231-102036.dump size=172695

$env:DATABASE_URL='postgres://postgres@127.0.0.1:55433/brand_store_restore'
./scripts/restore-db.ps1 -File <dump> -Force
Restore <dump> ke brand_store_restore@127.0.0.1:55433
Restore selesai. Jalankan hitungan pada tabel inti untuk membuktikan isi database.
source_counts=6,3,2,3
restore_counts=6,3,2,3
match=True
```

Catatan: sebelum perbaikan `restore-db.ps1`, `pg_restore` gagal exit 1 karena tidak menerima nama database; setelah `--dbname $conn.Database` ditambahkan restore berhasil. Server API, PostgreSQL sementara, S3Mock, Redis uji, direktori data sementara, dan dump sementara sudah dihentikan dan dihapus setelah verifikasi. Batas: verifikasi storage memakai S3Mock, bukan MinIO produksi; webhook provider asli di staging, jadwal backup cron, dan secret produksi tetap gate owner. Bukti terstruktur di `docs/task-evidence/PROD-003.md`.

### 4. Smoke alur lengkap dan load test k6 smoke lokal (PROD-004, 2026-12-31)

Lingkungan: PostgreSQL 17 sementara port 55433 database `brand_store_smoke` (23 migrasi, seed admin, super_admin, katalog demo), Redis container port 56379, S3Mock port 59000 bucket `brand-store`, API `bun run src/index.ts` port 3187. Stub Tembus lokal dijalankan oleh skrip smoke di port 59100 lewat `SMOKE_EXTENDED=1`; kunci pembayaran dan secret webhook hanya nilai uji di environment proses.

```powershell
# Backend
cd brand-store-app
npx tsc --noEmit
# tsc_exit=0
npm run lint
# 27 problems (0 errors, 27 warnings), lint_exit=0
npm test
# tests 961, suites 80, pass 961, fail 0, test_exit=0
npx prettier --check loadtest/k6-smoke.js scripts/smoke-test.mjs scripts/smoke-flows.mjs
# All matched files use Prettier code style! prettier_exit=0

# Console
cd admin-console
npm run typecheck
# typecheck_exit=0
npm run lint
# lint_exit=0
npm test
# tests 44, pass 44, fail 0, test_exit=0
npm run build
# built in 297ms, build_exit=0

# Smoke default (tanpa stub provider)
cd brand-store-app
$env:API_BASE='http://127.0.0.1:3187'
$env:ADMIN_EMAIL='admin@brandstore.com'
$env:ADMIN_PASSWORD='<nilai seed dari environment pengujian, tidak dicatat>'
node scripts/smoke-test.mjs
# SKIP alur checkout, webhook pembayaran, dan logistik (set SMOKE_EXTENDED=1)
# summary: 50/50 checks passed
# default_smoke_exit=0

# Smoke extended (stub Tembus lokal dan webhook bertanda tangan)
$env:SMOKE_EXTENDED='1'
$env:SMOKE_STUB_PORT='59100'
$env:MIDTRANS_SERVER_KEY='<kunci uji, tidak dicatat>'
$env:TEMBUS_WEBHOOK_SECRET='<secret uji, tidak dicatat>'
node scripts/smoke-test.mjs
# PASS customer can read an empty persistent cart
# PASS customer can add an item to the persistent cart
# PASS customer can update cart quantity
# PASS customer can remove a cart line
# PASS customer cannot read cart recovery summary (403)
# PASS admin can read cart recovery summary
# PASS customer can review a delivered order as verified purchase
# PASS public review list includes the new review
# PASS customer can mark a review helpful
# PASS customer can report a review
# PASS admin can see pending review reports
# PASS admin can reply to a review
# PASS hidden review disappears from the public list
# PASS unhidden review returns to the public list
# PASS admin can resolve a review report
# PASS seeded demo product is available for branch checkout
# PASS admin can list branches and find PUSAT
# PASS checkout creates an order with ondemand shipping
# PASS signed Midtrans webhook marks the order paid
# PASS duplicate payment webhook is idempotent
# PASS invalid payment webhook signature is rejected (401)
# PASS customer cannot create a shipment (403)
# PASS admin can create an AWB for the paid order
# PASS tracking returns in_transit and moves order to shipped
# PASS signed logistics webhook marks shipment and order delivered
# PASS customer sees the delivered order in my-orders
# PASS refresh rotates to a new token pair
# PASS reusing a rotated refresh token is rejected
# PASS rotated access token authenticates
# PASS logout succeeds
# PASS logout revokes the access token
# PASS logout revokes the refresh token
# PASS account locks after 5 failed logins (429 + Retry-After)
# PASS admin is blocked from payment gateway config (403)
# PASS admin can upload an image to storage
# PASS uploaded image can be read back from storage
# PASS admin can delete uploaded image
# PASS deleted image is no longer served
# summary: 61/61 checks passed
# smoke_exit=0

# Load test k6 smoke (10 VU, 30 detik)
k6 run -e BASE_URL=http://127.0.0.1:3187 loadtest/k6-smoke.js
# k6_exit=0 samples=19 pg_max_connections=11 redis_max_clients=1
# business_failures: 'rate<0.01' rate=0.00%
# http_req_duration: 'p(95)<200' p(95)=19.45ms
# http_req_failed: 'rate<0.01' rate=0.00%
# checks: 750/750 (100.00%), iterations: 150, http_reqs: 450
# http_req_duration: avg=9.45ms min=2.09ms med=8.06ms max=25.74ms p(90)=16.26ms p(95)=19.45ms
# machine: AMD Ryzen 7 5800H, cores=8, logical=16, ram_gb=13.9 (API, PostgreSQL, Redis, S3Mock, k6 di mesin yang sama)
```

Catatan: run k6 pertama sebelum perbaikan skrip keluar `k6_exit=99` dengan `http_req_failed` 49.54% karena seluruh VU berbagi IP `127.0.0.1` dan terkena rate limiter 100 request/menit; log API mencatat 429. Setelah skrip mengirim `X-Forwarded-For` per VU dan jeda 2 detik, run kedua lulus semua ambang. Batas: stub Tembus dan kunci Midtrans uji bukan provider asli; skenario load 10.000 VU belum dijalankan. Server API, PostgreSQL sementara, container Redis/S3Mock uji, dan direktori data sementara dihentikan dan dihapus setelah verifikasi. Bukti terstruktur di `docs/task-evidence/PROD-004.md`.

### 5. Trusted proxy IP klien dan Redis nyata (PROD-005, 2026-12-31)

Perubahan: `clientIp` di `src/middleware/security.ts` membaca IP koneksi Bun (`requestIP`) dan hanya memercayai header forwarding dari alamat di `TRUST_PROXY` (rantai `x-forwarded-for` dibaca kanan ke kiri); `rateLimiterMiddleware` memakai `clientIp`; `src/config/redis.ts` memakai `ioredis` nyata saat `REDIS_URL` diisi dan mock hanya saat kosong; `productionGuard` mewajibkan `REDIS_URL` di production; `src/tests/setup-env.mjs` membuat suite tes memakai mock deterministik. Koreksi: smoke dan k6 PROD-004 sebelumnya memakai Redis mock; blok ini mengulang dengan Redis container nyata.

Lingkungan live sama seperti PROD-004: PostgreSQL 17 sementara port 55433 database `brand_store_smoke` (23 migrasi, seed admin, super_admin, katalog demo), Redis container port 56379, S3Mock port 59000 bucket `brand-store`, API `bun run src/index.ts` port 3187. `TRUST_PROXY=127.0.0.1` untuk run normal; tanpa `TRUST_PROXY` untuk uji spoofing. Kunci uji hanya di environment proses.

```powershell
# Backend (cwd brand-store-app)
npx tsc --noEmit
# tsc_exit=0
npm run lint
# 27 problems (0 errors, 27 warnings), lint_exit=0
npm test
# tests 965, suites 80, pass 965, fail 0, test_exit=0
npx prettier --check --end-of-line auto src/middleware/security.ts src/middleware/rateLimiter.ts src/config/redis.ts src/config/productionGuard.ts src/tests/security.test.ts src/tests/authTokenSecurity.test.ts src/tests/setup-env.mjs scripts/smoke-test.mjs package.json
# All matched files use Prettier code style! prettier_exit=0

# Health dengan Redis nyata
GET http://127.0.0.1:3187/health
# {"success":true,"data":{"status":"ok","service":"brand-store-api","version":"2.0.0","uptimeSeconds":5,"checks":{"database":"up","redis":"up","storage":"up"}}}

# Smoke default dan extended dengan TRUST_PROXY=127.0.0.1 dan Redis nyata
node scripts/smoke-test.mjs
# summary: 50/50 checks passed, smoke_default_exit=0
$env:SMOKE_EXTENDED='1'; $env:SMOKE_STUB_PORT='59100'
node scripts/smoke-test.mjs
# summary: 61/61 checks passed, smoke_exit=0
docker exec tembus-smoke-redis-prod5 redis-cli KEYS 'ratelimit:*'
# redis_ratelimit_keys=80 sample=ratelimit:auth:10.0.0.73 ratelimit:api:10.0.0.56 ratelimit:api:10.0.0.23

# k6 smoke dengan Redis nyata dan TRUST_PROXY=127.0.0.1
k6 run -e BASE_URL=http://127.0.0.1:3187 loadtest/k6-smoke.js
# checks_succeeded: 100.00% 750 out of 750
# business_failures: 0.00% 0 out of 450
# http_req_failed: 0.00% 0 out of 450
# http_req_duration: avg=21.39ms min=2.88ms med=16.45ms max=201.16ms p(90)=40.91ms p(95)=52.54ms
# http_reqs: 450, iterations: 150, k6_exit=0

# Tanpa TRUST_PROXY, allowlist admin 10.0.0.0/8, Redis di-flush
# 101 request GET /api/v1/products?limit=1 dengan x-forwarded-for berputar 203.0.113.x
# spoof_rotating_xff_statuses={"200":100,"429":1}
# GET /api/v1/admin/dashboard dengan x-forwarded-for: 10.0.0.5
# admin_spoof_xff_no_trust_status=403 body={"success":false,"error":{"code":"IP_NOT_ALLOWED",...}}

# Dengan TRUST_PROXY=127.0.0.1, allowlist admin 10.0.0.0/8
# GET /api/v1/admin/dashboard dengan x-forwarded-for: 10.0.0.5
# admin_allowed_ip_unauth_status=401
# GET /api/v1/admin/dashboard dengan x-forwarded-for: 203.0.113.9
# admin_disallowed_ip_status=403 body={"success":false,"error":{"code":"IP_NOT_ALLOWED","message":"This IP address is not allowed to access admin endpoints",...}}
```

Pembersihan: proses API dihentikan, PostgreSQL sementara dihentikan, container Redis/S3Mock uji dihapus, direktori sementara dihapus; port 3187, 55433, 56379, 59000, dan 59100 bebas. Batas: `TRUST_PROXY` produksi dan verifikasi proxy asli tetap gate owner; k6 load 10.000 VU dan webhook provider asli belum dijalankan. Bukti terstruktur di `docs/task-evidence/PROD-005.md`.

## 2026-12-31 STORE-001: storefront pelanggan

Storefront baru di `storefront/`, backend tidak diubah. Verifikasi lokal memakai PostgreSQL 17 sementara `127.0.0.1:55432` database `brand_store` (23 migrasi, seed admin dan katalog demo), Redis `127.0.0.1:56379`, stub logistik lokal `127.0.0.1:59110`, API `bun run src/index.ts` port 3000, dan Vite storefront port 5174. Semua akun, order, dan pembayaran uji adalah data sintetis di cluster sementara, bukan data produksi.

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

Live browser dengan storefront `http://localhost:5174` dan API `http://localhost:3000`:

```text
POST /api/v1/auth/register -> 201, redirect /masuk dengan email terisi dan pesan pendaftaran berhasil
POST /api/v1/auth/login -> 200, sesi pelanggan tersimpan, header menampilkan nama pelanggan
Katalog: produk demo seed tampil; pencarian tanpa hasil menampilkan state kosong "Produk tidak ditemukan"
Detail produk: harga Rp 149.000, stok tersedia, wishlist tersimpan lalu terhapus dari halaman akun
Keranjang: tambah 1 item, ubah jumlah tersedia, kosongkan keranjang menampilkan state kosong
Checkout: alamat Bandung, pilih TEMBUS Cabang Bandung stok 12, stub aggregator mengembalikan JNE Regular Rp 20.000
POST /api/v1/checkout -> 201, redirect /pesanan/<orderId>, total tagihan Rp 169.000
POST /api/v1/payments/create (manual_bank) -> instruksi BCA 1234567890 a.n. PT TEMBUS LINTAS TEKNOLOGI, status pending
Daftar pesanan: ORD-1798692221200-374 tampil dengan total Rp 169.000 dan layanan JNE Regular
Lacak paket palsu TIDAKADA123 -> state error "Data resi gagal dimuat" dari API 404
Halaman tidak dikenal -> 404 "Halaman tidak ditemukan"
Checkout kedua setelah perbaikan: network DELETE /api/v1/cart -> 200, GET /api/v1/cart -> kosong, header "Keranjang" tanpa hitungan
Tab baru halaman pesanan: tidak ada console error; /favicon.svg -> 200
```

Verifikasi lanjutan pada cluster sementara kedua (data sintetis):

```text
Login admin@brandstore.test di /masuk -> alert "Akun ini bukan akun pelanggan. Staf dapat masuk lewat TEMBUS Console.", URL tetap /masuk, localStorage tembus.store.session null
POST /logistics/admin/shipments (order 166cf12b-7b2d-4fb9-8a8f-ea7efc86e7f6, provider tembus_aggregator, service JNE_REG) -> AWB STORE-AWB-1798693346811
GET /logistics/track/STORE-AWB-1798693346811 -> status in_transit, 2 history
/lacak?awb=STORE-AWB-1798693346811 -> "Paket dalam perjalanan", asal Bandung, tujuan Jakarta, "Riwayat perjalanan" 2 item, console error kosong
Daftar pesanan track.1798693346475@example.test -> ORD-1798693346699-936 dengan tautan "Lacak paket" yang membuka /lacak?awb=STORE-AWB-1798693346811
Checkout cabang Bandung + alamat Bandung + override navigator.geolocation level halaman (-6.9218, 107.6071) -> koordinat terisi, opsi Tembus On-Demand p2p Rp 15.000, JNE Regular Rp 20.000, JNT Regular Rp 20.000, total Rp 164.000
```

Verifikasi putaran ketiga pada cluster sementara baru (data sintetis) memakai Playwright Chromium headless dengan viewport mobile 390x844 (deviceScaleFactor 3, `isMobile`, `hasTouch`), locale `id-ID`, dan izin geolocation diberikan lewat konteks Playwright (`permissions: ['geolocation']`, latitude -6.9218, longitude 107.6071):

```text
PASS login pelanggan via UI mobile :: mobile.1798696215682@example.test
PASS mobile overflow beranda :: {"doc":390,"body":390,"win":390}
PASS mobile overflow katalog :: {"doc":390,"body":390,"win":390}
PASS mobile overflow detail produk :: {"doc":390,"body":390,"win":390}
PASS mobile overflow keranjang kosong :: {"doc":390,"body":390,"win":390}
PASS mobile overflow akun :: {"doc":390,"body":390,"win":390}
PASS mobile overflow pesanan kosong :: {"doc":390,"body":390,"win":390}
PASS mobile overflow lacak :: {"doc":390,"body":390,"win":390}
PASS mobile overflow 404 :: {"doc":390,"body":390,"win":390}
PASS tambah keranjang di mobile
PASS geolocation asli Playwright mengisi koordinat :: Koordinat tujuan terisi (-6.9218, 107.6071). Pengiriman ondemand bisa dihitung bila cabang dalam radius layanan.
PASS mobile overflow checkout :: {"doc":390,"body":390,"win":390}
PASS opsi ondemand tampil setelah izin lokasi :: Tembus On-Demand p2p tembus_ondemand - estimasi same day Rp 15.000
PASS checkout ondemand membuat order :: c347fd83-f654-4671-9209-b914a22acb71 Pesanan ORD-1798696222089-782
PASS total ondemand Rp 164.000 :: Total tagihan Rp 164.000
PASS mobile overflow pesanan baru :: {"doc":390,"body":390,"win":390}
PASS keranjang kosong setelah checkout ondemand
PASS pembayaran manual_bank dibuat dari UI mobile
PASS mobile overflow pembayaran :: {"doc":390,"body":390,"win":390}
PASS status lunas tampil setelah verifikasi manual
PASS mobile overflow pesanan lunas :: {"doc":390,"body":390,"win":390}
PASS mobile overflow daftar pesanan :: {"doc":390,"body":390,"win":390}
PASS tracking sukses dari tautan pesanan :: STORE-AWB-1798696222626
PASS mobile overflow lacak sukses :: {"doc":390,"body":390,"win":390}
PASS tidak ada page error
PASS tidak ada console error
SUMMARY total=26 pass=26 fail=0
```

Catatan: percobaan awal putaran ketiga sempat gagal karena batas rate limit backend 100 request per 60 detik per IP (429 pada `POST /cart/items`), bukan bug storefront; setelah jendela rate limit lewat, seluruh 26 check lulus.

Batas yang tidak diklaim: prompt izin geolocation interaktif peramban belum diuji (izin diberikan lewat konteks Playwright), tantangan 2FA staf belum diuji live, webhook Midtrans/Xendit/Tembus asli dan status `paid`/`delivered` dari provider belum diuji (status lunas diverifikasi lewat verifikasi manual bank oleh admin), tracking dengan kurir asli/API Tembus dan AWB nyata belum diuji (tracking sukses diuji dengan shipment dan AWB sintetis lewat endpoint admin dan stub lokal), audit Lighthouse belum dijalankan (tidak tersedia di OpenCode desktop dan binary tidak terpasang). Pembersihan: proses API, Vite, stub, Redis sementara, dan PostgreSQL sementara dihentikan; direktori sementara `storefront-verify`, `storefront-verify2`, dan `storefront-verify3` dihapus; port 3000, 5174, 55432, 56379, dan 59110 bebas. Bukti terstruktur di `docs/task-evidence/STORE-001.md`.
