// Smoke test end-to-end terhadap API nyata (PostgreSQL + Redis + object storage hidup).
// Jalankan: API_BASE=http://127.0.0.1:3100 ADMIN_EMAIL=... ADMIN_PASSWORD=... node scripts/smoke-test.mjs
// Untuk lokal, start API dengan TRUST_PROXY=127.0.0.1 agar header x-forwarded-for per request dihormati.
// Alur checkout, webhook pembayaran, dan logistik memakai stub Tembus lokal bila SMOKE_EXTENDED=1.
import { runExtendedSmoke } from './smoke-flows.mjs';

const BASE = process.env.API_BASE || 'http://127.0.0.1:3100';
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'admin@brandstore.com';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'Admin12345!';
const results = [];
let failures = 0;

let ipCounter = 0;
async function call(method, path, body, token, ip, extraHeaders = {}) {
  const headers = { 'x-forwarded-for': ip || `10.0.0.${(ipCounter % 200) + 10}`, ...extraHeaders };
  ipCounter += 1;
  let payload;
  if (body instanceof FormData) {
    payload = body;
  } else if (typeof body === 'string') {
    headers['Content-Type'] = 'application/json';
    payload = body;
  } else if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${BASE}${path}`, { method, headers, body: payload });
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    json = null;
  }
  return { status: res.status, body: json, headers: res.headers };
}

async function fetchRaw(path, token) {
  const res = await fetch(`${BASE}${path}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  return {
    status: res.status,
    contentType: res.headers.get('content-type') || '',
    bytes: new Uint8Array(await res.arrayBuffer()),
  };
}

function check(name, condition, detail) {
  if (condition) {
    results.push(`PASS ${name}`);
  } else {
    failures += 1;
    results.push(`FAIL ${name} :: ${JSON.stringify(detail)}`);
  }
}

const stamp = Date.now();
const customerEmail = `buyer${stamp}@example.com`;
const password = 'Customer12345!';

// 1. health: ketiga dependency harus hidup
const health = await call('GET', '/health');
check(
  'GET /health returns 200 with database, redis, and storage up',
  health.status === 200 &&
    health.body?.data?.status === 'ok' &&
    health.body?.data?.checks?.database === 'up' &&
    health.body?.data?.checks?.redis === 'up' &&
    health.body?.data?.checks?.storage === 'up',
  health.body
);

// 2. register customer
const register = await call('POST', '/api/v1/auth/register', {
  email: customerEmail,
  password,
  fullName: 'Buyer Satu',
});
check(
  'POST /api/v1/auth/register creates a customer',
  register.status === 201 && register.body?.data?.role === 'customer',
  register.body
);

// 3. duplicate register ditolak 400
const dup = await call('POST', '/api/v1/auth/register', {
  email: customerEmail,
  password,
  fullName: 'Buyer Satu',
});
check('duplicate register is rejected with 400', dup.status === 400, dup.body);

// 4. login customer: JWT pair dan TTL
const login = await call('POST', '/api/v1/auth/login', { email: customerEmail, password });
const customerToken = login.body?.data?.token;
check(
  'POST /api/v1/auth/login returns signed access + refresh token',
  login.status === 200 && !!customerToken && !!login.body?.data?.refreshToken,
  login.body
);
check(
  'access token lifetime is 900s',
  login.body?.data?.expiresIn === 900,
  login.body?.data?.expiresIn
);
check(
  'refresh token lifetime is 604800s',
  login.body?.data?.refreshExpiresIn === 604800,
  login.body?.data?.refreshExpiresIn
);

// 5. login admin seed
const adminLogin = await call('POST', '/api/v1/auth/login', {
  email: ADMIN_EMAIL,
  password: ADMIN_PASSWORD,
});
const adminToken = adminLogin.body?.data?.token;
check(
  'seeded admin can log in with a signed token pair',
  adminLogin.status === 200 &&
    adminLogin.body?.data?.user?.role === 'admin' &&
    !!adminToken &&
    !!adminLogin.body?.data?.refreshToken,
  adminLogin.body
);

// 6. token customer membuka route terproteksi
const myOrdersInitial = await call('GET', '/api/v1/orders/my-orders', undefined, customerToken);
check(
  'customer token reaches protected my-orders',
  myOrdersInitial.status === 200 && Array.isArray(myOrdersInitial.body?.data),
  myOrdersInitial.body
);

// 7. customer ditolak di group admin
const forbidden = await call('GET', '/api/v1/admin/dashboard', undefined, customerToken);
check(
  'customer token gets 403 on /api/v1/admin/dashboard',
  forbidden.status === 403,
  forbidden.body
);

// 8. admin membuat produk
const slug = `kaos-premium-${stamp}`;
const product = await call(
  'POST',
  '/api/v1/products',
  {
    title: 'Kaos Premium',
    slug,
    description: 'Kaos katun',
    basePrice: 150000,
    stock: 25,
    status: 'published',
  },
  adminToken
);
check('admin can create a product', product.status === 201 && product.body?.data?.id, product.body);
const productId = product.body?.data?.id;

// 9. customer tidak boleh membuat produk
const productDenied = await call(
  'POST',
  '/api/v1/products',
  { title: 'Nope', slug: `nope-${stamp}`, basePrice: 1000, stock: 1 },
  customerToken
);
check('customer cannot create a product (403)', productDenied.status === 403, productDenied.body);

// 10. listing publik dengan cursor pagination
const list = await call('GET', '/api/v1/products?limit=10');
check(
  'GET /api/v1/products returns published items with cursor page metadata',
  list.status === 200 &&
    Array.isArray(list.body?.data) &&
    list.body.data.some((item) => item.slug === slug) &&
    typeof list.body?.page?.limit === 'number',
  list.body
);

// 11. cursor rusak ditolak 400
const badCursor = await call('GET', '/api/v1/products?cursor=zzz');
check(
  'invalid cursor is rejected with 400 INVALID_CURSOR',
  badCursor.status === 400 && badCursor.body?.error?.code === 'INVALID_CURSOR',
  badCursor.body
);

// 12. detail produk by slug
const detail = await call('GET', `/api/v1/products/${slug}`);
check(
  'GET /api/v1/products/:slug returns the product',
  detail.status === 200 && detail.body?.data?.slug === slug,
  detail.body
);

// 13. admin membuat promo
const promoCode = `HEMAT${stamp}`;
const promo = await call(
  'POST',
  '/api/v1/promos',
  {
    code: promoCode,
    discountType: 'percentage',
    discountValue: 10,
    minOrderAmount: 100000,
    maxDiscount: 50000,
    usageLimit: 100,
    startDate: new Date(Date.now() - 86400000).toISOString(),
    endDate: new Date(Date.now() + 7 * 86400000).toISOString(),
  },
  adminToken
);
check(
  'admin can create a promo',
  promo.status === 201 && promo.body?.data?.code === promoCode,
  promo.body
);

// 14. validasi promo: 10% dari 300000 = 30000, di bawah cap 50000
const validate = await call('POST', '/api/v1/promos/validate', {
  code: promoCode,
  subtotal: 300000,
});
check(
  'promo validation applies 10% discount (30000)',
  validate.status === 200 &&
    validate.body?.data?.valid === true &&
    validate.body?.data?.discountAmount === 30000,
  validate.body
);

// 15. customer membuat order
const order = await call(
  'POST',
  '/api/v1/orders',
  {
    items: [{ productId, quantity: 2 }],
    shippingAddress: {
      recipientName: 'Buyer Satu',
      phone: '0812',
      addressLine: 'Jl. Mawar 1',
      city: 'Bandung',
      province: 'Jawa Barat',
      postalCode: '40111',
    },
  },
  customerToken
);
check(
  'customer can create an order',
  order.status === 201 &&
    typeof order.body?.data?.orderNumber === 'string' &&
    order.body.data.orderNumber.length > 0,
  order.body
);
const orderId = order.body?.data?.orderId;

// 16. order terlihat di my-orders milik customer
const myOrders = await call('GET', '/api/v1/orders/my-orders', undefined, customerToken);
check(
  'customer sees the order in my-orders',
  myOrders.status === 200 &&
    Array.isArray(myOrders.body?.data) &&
    myOrders.body.data.some((item) => item.id === orderId),
  myOrders.body
);

// 17. transisi valid pending -> paid
const paid = await call(
  'PATCH',
  `/api/v1/orders/admin/${orderId}/status`,
  { status: 'paid' },
  adminToken
);
check(
  'admin can move order pending -> paid',
  paid.status === 200 && paid.body?.data?.status === 'paid',
  paid.body
);

// 18. transisi tidak valid paid -> shipped ditolak state machine
const skip = await call(
  'PATCH',
  `/api/v1/orders/admin/${orderId}/status`,
  { status: 'shipped' },
  adminToken
);
check(
  'state machine rejects paid -> shipped',
  skip.status === 400 &&
    skip.body?.error?.code === 'INVALID_TRANSITION' &&
    skip.body?.error?.reason === 'INVALID_TRANSITION',
  skip.body
);

// 19. transisi valid paid -> processing -> shipped -> delivered
const processing = await call(
  'PATCH',
  `/api/v1/orders/admin/${orderId}/status`,
  { status: 'processing' },
  adminToken
);
const shipped = await call(
  'PATCH',
  `/api/v1/orders/admin/${orderId}/status`,
  { status: 'shipped' },
  adminToken
);
const delivered = await call(
  'PATCH',
  `/api/v1/orders/admin/${orderId}/status`,
  { status: 'delivered' },
  adminToken
);
check(
  'admin can advance order to delivered',
  processing.status === 200 &&
    shipped.status === 200 &&
    delivered.status === 200 &&
    delivered.body?.data?.status === 'delivered',
  delivered.body
);

// 20. dashboard admin
const dashboard = await call('GET', '/api/v1/admin/dashboard', undefined, adminToken);
check(
  'GET /api/v1/admin/dashboard returns KPI',
  dashboard.status === 200 &&
    dashboard.body?.data?.kpi?.totalOrders >= 1 &&
    dashboard.body?.data?.kpi?.totalProducts >= 1,
  dashboard.body
);

// 21. laporan penjualan
const today = new Date().toISOString().slice(0, 10);
const report = await call(
  'GET',
  `/api/v1/admin/reports/sales?dateFrom=${today}&dateTo=${today}`,
  undefined,
  adminToken
);
check(
  'sales report returns summary',
  report.status === 200 && report.body?.data?.summary?.orderCount >= 1,
  report.body
);

// 21b. cart, review, checkout, webhook pembayaran, dan logistik
await runExtendedSmoke({
  call,
  check,
  adminToken,
  customerToken,
  productId,
  orderId,
  orderNumber: order.body?.data?.orderNumber,
  totalAmount: order.body?.data?.totalAmount,
  stamp,
});

// 22. refresh rotation
const refreshed = await call('POST', '/api/v1/auth/refresh', {
  refreshToken: login.body?.data?.refreshToken,
});
const newAccess = refreshed.body?.data?.token;
const newRefresh = refreshed.body?.data?.refreshToken;
check(
  'refresh rotates to a new token pair',
  refreshed.status === 200 &&
    !!newAccess &&
    newAccess !== customerToken &&
    !!newRefresh &&
    newRefresh !== login.body?.data?.refreshToken,
  refreshed.body
);

const reuseOld = await call('POST', '/api/v1/auth/refresh', {
  refreshToken: login.body?.data?.refreshToken,
});
check('reusing a rotated refresh token is rejected', reuseOld.status === 401, reuseOld.body);

// 23. access token hasil rotasi berlaku
const afterRotate = await call('GET', '/api/v1/orders/my-orders', undefined, newAccess);
check('rotated access token authenticates', afterRotate.status === 200, afterRotate.body);

// 24. logout mencabut access dan refresh token
const logout = await call('POST', '/api/v1/auth/logout', { refreshToken: newRefresh }, newAccess);
check(
  'logout succeeds',
  logout.status === 200 && logout.body?.data?.loggedOut === true,
  logout.body
);
const afterLogout = await call('GET', '/api/v1/orders/my-orders', undefined, newAccess);
check('logout revokes the access token', afterLogout.status === 401, afterLogout.body);
const refreshAfterLogout = await call('POST', '/api/v1/auth/refresh', { refreshToken: newRefresh });
check(
  'logout revokes the refresh token',
  refreshAfterLogout.status === 401,
  refreshAfterLogout.body
);

// 25. brute force lockout 429 + Retry-After
const lockEmail = `lock${stamp}@example.com`;
await call('POST', '/api/v1/auth/register', {
  email: lockEmail,
  password,
  fullName: 'Lock Target',
});
for (let i = 0; i < 5; i += 1) {
  await call('POST', '/api/v1/auth/login', { email: lockEmail, password: 'wrong-password' });
}
const locked = await call('POST', '/api/v1/auth/login', { email: lockEmail, password });
check(
  'account locks after 5 failed logins (429 + Retry-After)',
  locked.status === 429 &&
    locked.body?.error?.code === 'ACCOUNT_LOCKED' &&
    Number(locked.headers.get('retry-after')) > 0,
  { status: locked.status, body: locked.body, retryAfter: locked.headers.get('retry-after') }
);

// 26. payment gateway hanya untuk super_admin
const gateway = await call('GET', '/api/v1/admin/payment-gateway', undefined, adminToken);
check('admin is blocked from payment gateway config (403)', gateway.status === 403, gateway.body);

// 27. storage: upload, baca ulang, hapus
const png = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64'
);
const form = new FormData();
form.append('kind', 'image');
form.append('file', new Blob([png], { type: 'image/png' }), 'smoke.png');
const upload = await call('POST', '/api/v1/admin/uploads', form, adminToken);
const uploaded = upload.body?.data?.files?.[0];
check(
  'admin can upload an image to storage',
  upload.status === 201 &&
    uploaded?.url?.startsWith('/api/v1/uploads/') &&
    uploaded?.key?.startsWith('uploads/'),
  upload.body
);

if (uploaded) {
  const stored = await fetchRaw(uploaded.url);
  check(
    'uploaded image can be read back from storage',
    stored.status === 200 &&
      stored.contentType === 'image/png' &&
      stored.bytes.length === png.length,
    { status: stored.status, contentType: stored.contentType, size: stored.bytes.length }
  );
  const removed = await call(
    'DELETE',
    `/api/v1/admin/uploads?key=${encodeURIComponent(uploaded.key)}`,
    undefined,
    adminToken
  );
  check(
    'admin can delete uploaded image',
    removed.status === 200 && removed.body?.data?.deleted === true,
    removed.body
  );
  const gone = await fetchRaw(uploaded.url);
  check('deleted image is no longer served', gone.status === 404, { status: gone.status });
} else {
  check('uploaded image can be read back from storage', false, 'upload failed');
  check('admin can delete uploaded image', false, 'upload failed');
  check('deleted image is no longer served', false, 'upload failed');
}

console.log(results.join('\n'));
console.log(`\nsummary: ${results.length - failures}/${results.length} checks passed`);
process.exit(failures === 0 ? 0 : 1);
