// Alur live tambahan untuk smoke test: cart, review, checkout, webhook pembayaran, dan logistik.
// Provider Tembus diganti stub lokal hanya bila SMOKE_EXTENDED=1; API harus diarahkan ke stub yang sama.
import crypto from 'node:crypto';
import http from 'node:http';

function startTembusStub(port) {
  const requests = [];
  const server = http.createServer((req, res) => {
    let raw = '';
    req.on('data', (chunk) => (raw += chunk));
    req.on('end', () => {
      requests.push({ method: req.method, url: req.url });
      const url = new URL(req.url, 'http://127.0.0.1');
      const send = (status, body) => {
        res.writeHead(status, { 'content-type': 'application/json' });
        res.end(JSON.stringify(body));
      };

      if (req.method === 'POST' && url.pathname === '/quotes') {
        return send(200, {
          data: {
            estimate_id: `est-smoke-${requests.length}`,
            total_price_idr: 15000,
            distance_km: 1.2,
          },
        });
      }
      if (req.method === 'POST' && url.pathname === '/orders') {
        return send(201, {
          data: {
            order_id: `SMOKE-AWB-${Date.now()}`,
            status: 'created',
            total_price_idr: 15000,
          },
        });
      }
      if (req.method === 'GET' && /^\/orders\/[^/]+\/track$/.test(url.pathname)) {
        const now = new Date().toISOString();
        return send(200, {
          data: {
            status: 'in_transit',
            model: 'p2p',
            pickup_address: 'Jakarta',
            dropoff_address: 'Jakarta',
            history: [
              { status: 'picked_up', timestamp: now, location: 'Jakarta' },
              { status: 'in_transit', timestamp: now, location: 'Jakarta' },
            ],
          },
        });
      }
      if (req.method === 'GET' && url.pathname === '/api/v1/logistics/tariff') {
        const provider = url.searchParams.get('provider') ?? 'jne';
        return send(200, {
          success: true,
          data: {
            services: [
              {
                service_code: 'REG',
                service_name: `${provider.toUpperCase()} Regular`,
                customer_tariff_idr: 20000,
                etd: '2-3',
              },
            ],
          },
        });
      }
      return send(404, { error: { message: 'not found' } });
    });
  });

  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, '127.0.0.1', () =>
      resolve({
        requests,
        close: () => new Promise((done) => server.close(() => done())),
      })
    );
  });
}

function midtransSignature(orderNumber, statusCode, grossAmount, serverKey) {
  return crypto
    .createHash('sha512')
    .update(`${orderNumber}${statusCode}${grossAmount}${serverKey}`)
    .digest('hex');
}

export async function runExtendedSmoke(ctx) {
  const { call, check, adminToken, customerToken, productId, orderId, stamp } = ctx;

  // Cart persisten milik customer.
  const cartEmpty = await call('GET', '/api/v1/cart', undefined, customerToken);
  check(
    'customer can read an empty persistent cart',
    cartEmpty.status === 200 &&
      Array.isArray(cartEmpty.body?.data?.items) &&
      cartEmpty.body.data.itemCount === 0,
    cartEmpty.body
  );

  const cartAdd = await call(
    'POST',
    '/api/v1/cart/items',
    { productId, quantity: 2 },
    customerToken
  );
  const cartLine = cartAdd.body?.data?.items?.[0];
  check(
    'customer can add an item to the persistent cart',
    cartAdd.status === 201 && cartAdd.body?.data?.itemCount === 2 && !!cartLine?.id,
    cartAdd.body
  );

  if (cartLine?.id) {
    const cartUpdate = await call(
      'PATCH',
      `/api/v1/cart/items/${cartLine.id}`,
      { quantity: 3 },
      customerToken
    );
    check(
      'customer can update cart quantity',
      cartUpdate.status === 200 &&
        cartUpdate.body?.data?.itemCount === 3 &&
        cartUpdate.body.data.items[0].lineTotal === 450000,
      cartUpdate.body
    );

    const cartRemove = await call(
      'DELETE',
      `/api/v1/cart/items/${cartLine.id}`,
      undefined,
      customerToken
    );
    check(
      'customer can remove a cart line',
      cartRemove.status === 200 && cartRemove.body?.data?.itemCount === 0,
      cartRemove.body
    );
  } else {
    check('customer can update cart quantity', false, 'cart line missing');
    check('customer can remove a cart line', false, 'cart line missing');
  }

  const cartAdminDenied = await call(
    'GET',
    '/api/v1/admin/cart-recovery/summary',
    undefined,
    customerToken
  );
  check(
    'customer cannot read cart recovery summary (403)',
    cartAdminDenied.status === 403,
    cartAdminDenied.body
  );

  const cartAdmin = await call('GET', '/api/v1/admin/cart-recovery/summary', undefined, adminToken);
  check(
    'admin can read cart recovery summary',
    cartAdmin.status === 200 && !!cartAdmin.body?.data?.summary && !!cartAdmin.body?.data?.policy,
    cartAdmin.body
  );

  // Review terverifikasi dari order yang sudah delivered.
  const reviewCreate = await call(
    'POST',
    `/api/v1/products/${productId}/reviews`,
    { orderId, rating: 5, comment: 'Mantap, smoke test' },
    customerToken
  );
  const reviewId = reviewCreate.body?.data?.id;
  check(
    'customer can review a delivered order as verified purchase',
    reviewCreate.status === 201 &&
      !!reviewId &&
      reviewCreate.body?.data?.isVerifiedPurchase === true,
    reviewCreate.body
  );

  if (reviewId) {
    const publicReviews = await call('GET', `/api/v1/products/${productId}/reviews`);
    check(
      'public review list includes the new review',
      publicReviews.status === 200 &&
        publicReviews.body?.data?.reviews?.some((row) => row.id === reviewId) &&
        publicReviews.body?.data?.summary?.count >= 1,
      publicReviews.body
    );

    const helpful = await call('POST', `/api/v1/reviews/${reviewId}/helpful`, {}, customerToken);
    check(
      'customer can mark a review helpful',
      helpful.status === 200 && helpful.body?.data?.helpfulCount === 1,
      helpful.body
    );

    const report = await call(
      'POST',
      `/api/v1/reviews/${reviewId}/report`,
      { reason: 'spam', description: 'smoke report' },
      customerToken
    );
    const reportId = report.body?.data?.id;
    check(
      'customer can report a review',
      report.status === 201 && !!reportId && report.body?.data?.status === 'pending',
      report.body
    );

    const adminReports = await call(
      'GET',
      '/api/v1/admin/review-reports?status=pending',
      undefined,
      adminToken
    );
    check(
      'admin can see pending review reports',
      adminReports.status === 200 &&
        adminReports.body?.data?.reports?.some((row) => row.id === reportId),
      adminReports.body
    );

    const reply = await call(
      'POST',
      `/api/v1/admin/reviews/${reviewId}/reply`,
      { adminReply: 'Terima kasih sudah berbelanja!' },
      adminToken
    );
    check(
      'admin can reply to a review',
      reply.status === 200 && reply.body?.data?.adminReply === 'Terima kasih sudah berbelanja!',
      reply.body
    );

    const hide = await call(
      'PATCH',
      `/api/v1/admin/reviews/${reviewId}/visibility`,
      { isVisible: false, reason: 'smoke hide' },
      adminToken
    );
    const afterHide = await call('GET', `/api/v1/products/${productId}/reviews`);
    check(
      'hidden review disappears from the public list',
      hide.status === 200 &&
        hide.body?.data?.isVisible === false &&
        !afterHide.body?.data?.reviews?.some((row) => row.id === reviewId),
      { hide: hide.body, afterHide: afterHide.body }
    );

    const unhide = await call(
      'PATCH',
      `/api/v1/admin/reviews/${reviewId}/visibility`,
      { isVisible: true },
      adminToken
    );
    const afterUnhide = await call('GET', `/api/v1/products/${productId}/reviews`);
    check(
      'unhidden review returns to the public list',
      unhide.status === 200 &&
        unhide.body?.data?.isVisible === true &&
        afterUnhide.body?.data?.reviews?.some((row) => row.id === reviewId),
      { unhide: unhide.body, afterUnhide: afterUnhide.body }
    );

    if (reportId) {
      const resolve = await call(
        'POST',
        `/api/v1/admin/review-reports/${reportId}/resolve`,
        { status: 'dismissed' },
        adminToken
      );
      check(
        'admin can resolve a review report',
        resolve.status === 200 && resolve.body?.data?.status === 'dismissed',
        resolve.body
      );
    } else {
      check('admin can resolve a review report', false, 'report missing');
    }
  } else {
    for (const name of [
      'public review list includes the new review',
      'customer can mark a review helpful',
      'customer can report a review',
      'admin can see pending review reports',
      'admin can reply to a review',
      'hidden review disappears from the public list',
      'unhidden review returns to the public list',
      'admin can resolve a review report',
    ]) {
      check(name, false, 'review missing');
    }
  }

  if (process.env.SMOKE_EXTENDED !== '1') {
    console.log('SKIP alur checkout, webhook pembayaran, dan logistik (set SMOKE_EXTENDED=1)');
    return;
  }

  const stubPort = Number(process.env.SMOKE_STUB_PORT || 59100);
  let stub;
  try {
    stub = await startTembusStub(stubPort);
  } catch (err) {
    check('local Tembus stub starts', false, String(err?.message ?? err));
    return;
  }

  try {
    const demo = await call('GET', '/api/v1/products/kaos-tembus-demo');
    const demoProductId = demo.body?.data?.id;
    check(
      'seeded demo product is available for branch checkout',
      demo.status === 200 && !!demoProductId,
      demo.body
    );

    const branches = await call('GET', '/api/v1/admin/branches', undefined, adminToken);
    const pusat = branches.body?.data?.find?.(
      (row) => row.code === 'PUSAT' || row.isDefault === true
    );
    check(
      'admin can list branches and find PUSAT',
      branches.status === 200 && !!pusat?.id,
      branches.body
    );

    if (!demoProductId || !pusat?.id) {
      check('checkout creates an order with ondemand shipping', false, 'product or branch missing');
      return;
    }

    const checkout = await call(
      'POST',
      '/api/v1/checkout',
      {
        branchId: pusat.id,
        items: [{ productId: demoProductId, quantity: 1, branchId: pusat.id }],
        shippingAddress: {
          recipientName: 'Buyer Satu',
          phone: '0812',
          addressLine: 'Jl. Thamrin 10',
          city: 'Jakarta Pusat',
          province: 'DKI Jakarta',
          postalCode: '10210',
          latitude: -6.21,
          longitude: 106.85,
        },
        selectedMode: 'ondemand',
        selectedService: 'p2p',
      },
      customerToken
    );
    const checkoutOrderId = checkout.body?.data?.orderId;
    const checkoutOrderNumber = checkout.body?.data?.orderNumber;
    const checkoutTotal = checkout.body?.data?.totalAmount;
    check(
      'checkout creates an order with ondemand shipping',
      checkout.status === 201 &&
        !!checkoutOrderId &&
        checkout.body?.data?.status === 'pending' &&
        checkout.body?.data?.shipping?.mode === 'ondemand' &&
        checkout.body?.data?.shipping?.cost === 15000,
      checkout.body
    );

    if (!checkoutOrderId || !checkoutOrderNumber) {
      check('signed Midtrans webhook marks the order paid', false, 'checkout order missing');
      check('duplicate payment webhook is idempotent', false, 'checkout order missing');
      check('invalid payment webhook signature is rejected (401)', false, 'checkout order missing');
      check('customer cannot create a shipment (403)', false, 'checkout order missing');
      check('admin can create an AWB for the paid order', false, 'checkout order missing');
      check(
        'tracking returns in_transit and moves order to shipped',
        false,
        'checkout order missing'
      );
      check(
        'signed logistics webhook marks shipment and order delivered',
        false,
        'checkout order missing'
      );
      check('customer sees the delivered order in my-orders', false, 'checkout order missing');
      return;
    }

    const midtransKey = process.env.MIDTRANS_SERVER_KEY || 'smoke-midtrans-server-key';
    const statusCode = '200';
    const grossAmount = String(checkoutTotal);
    const paymentPayload = {
      order_id: checkoutOrderNumber,
      status_code: statusCode,
      gross_amount: grossAmount,
      transaction_status: 'settlement',
      transaction_id: `SMOKE-TRX-${stamp}`,
      signature_key: midtransSignature(checkoutOrderNumber, statusCode, grossAmount, midtransKey),
    };
    const paymentWebhook = await call(
      'POST',
      '/api/v1/payments/webhooks/midtrans',
      paymentPayload,
      undefined,
      undefined,
      {
        'x-callback-signature': paymentPayload.signature_key,
      }
    );
    check(
      'signed Midtrans webhook marks the order paid',
      paymentWebhook.status === 200 && paymentWebhook.body?.data?.status === 'paid',
      paymentWebhook.body
    );

    const duplicatePayment = await call(
      'POST',
      '/api/v1/payments/webhooks/midtrans',
      paymentPayload,
      undefined,
      undefined,
      { 'x-callback-signature': paymentPayload.signature_key }
    );
    check(
      'duplicate payment webhook is idempotent',
      duplicatePayment.status === 200 &&
        String(duplicatePayment.body?.message ?? '').includes('idempotent'),
      duplicatePayment.body
    );

    const badPayment = await call(
      'POST',
      '/api/v1/payments/webhooks/midtrans',
      { ...paymentPayload, signature_key: 'deadbeef' },
      undefined,
      undefined,
      { 'x-callback-signature': 'deadbeef' }
    );
    check(
      'invalid payment webhook signature is rejected (401)',
      badPayment.status === 401,
      badPayment.body
    );

    const shipmentDenied = await call(
      'POST',
      '/api/v1/logistics/admin/shipments',
      { orderId: checkoutOrderId, provider: 'tembus_ondemand', service: 'p2p' },
      customerToken
    );
    check(
      'customer cannot create a shipment (403)',
      shipmentDenied.status === 403,
      shipmentDenied.body
    );

    const shipment = await call(
      'POST',
      '/api/v1/logistics/admin/shipments',
      { orderId: checkoutOrderId, provider: 'tembus_ondemand', service: 'p2p' },
      adminToken
    );
    const awb = shipment.body?.data?.awb;
    check(
      'admin can create an AWB for the paid order',
      shipment.status === 200 &&
        !!awb &&
        String(awb).startsWith('SMOKE-AWB-') &&
        shipment.body?.data?.provider === 'tembus_ondemand',
      shipment.body
    );

    if (!awb) {
      check('tracking returns in_transit and moves order to shipped', false, 'awb missing');
      check('signed logistics webhook marks shipment and order delivered', false, 'awb missing');
      check('customer sees the delivered order in my-orders', false, 'awb missing');
      return;
    }

    const tracking = await call('GET', `/api/v1/logistics/track/${encodeURIComponent(awb)}`);
    check(
      'tracking returns in_transit and moves order to shipped',
      tracking.status === 200 &&
        tracking.body?.data?.status === 'in_transit' &&
        tracking.body?.data?.orderStatus === 'shipped',
      tracking.body
    );

    const tembusSecret = process.env.TEMBUS_WEBHOOK_SECRET || 'smoke-tembus-webhook-secret';
    const timestamp = String(Math.floor(Date.now() / 1000));
    const logisticsRawBody = JSON.stringify({
      order_id: awb,
      status: 'delivered',
      location: 'Jakarta',
    });
    const logisticsSignature =
      'sha256=' +
      crypto
        .createHmac('sha256', tembusSecret)
        .update(`${timestamp}.${logisticsRawBody}`)
        .digest('hex');
    const logisticsWebhook = await call(
      'POST',
      '/webhooks/logistics/tembus_ondemand',
      logisticsRawBody,
      undefined,
      undefined,
      {
        'x-lancar-signature': logisticsSignature,
        'x-lancar-timestamp': timestamp,
        'x-lancar-delivery-id': `smoke-delivery-${stamp}`,
      }
    );
    check(
      'signed logistics webhook marks shipment and order delivered',
      logisticsWebhook.status === 200 &&
        logisticsWebhook.body?.data?.shipmentStatus === 'delivered' &&
        logisticsWebhook.body?.data?.orderStatus === 'delivered',
      logisticsWebhook.body
    );

    const myOrders = await call('GET', '/api/v1/orders/my-orders', undefined, customerToken);
    const deliveredOrder = myOrders.body?.data?.find?.((row) => row.id === checkoutOrderId);
    check(
      'customer sees the delivered order in my-orders',
      myOrders.status === 200 && deliveredOrder?.status === 'delivered',
      { order: deliveredOrder, count: myOrders.body?.data?.length }
    );
  } finally {
    await stub.close();
  }
}
