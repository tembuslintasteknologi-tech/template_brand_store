import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { ReactElement } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderToString } from 'react-dom/server';
import { Root } from '../src/app/Root';
import { BranchAccountsPage } from '../src/pages/BranchAccountsPage';
import { BranchAnalyticsPage } from '../src/pages/BranchAnalyticsPage';
import { NotFoundPage } from '../src/pages/NotFoundPage';
import { PaymentGatewayPage } from '../src/pages/PaymentGatewayPage';
import { SubsidyMetrics } from '../src/features/subsidy/SubsidyMetrics';

function renderWithProviders(element: ReactElement, path = '/') {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return renderToString(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[path]}>{element}</MemoryRouter>
    </QueryClientProvider>
  );
}

test('the login route renders without a browser session', () => {
  const html = renderWithProviders(<Root />, '/login');

  assert.match(html, /Masuk/);
  assert.match(html, /Email/);
  assert.match(html, /Password/);
  // The console is staff-only, so the page must not offer a sign-up link.
  assert.doesNotMatch(html, /Daftar akun/i);
});

test('an unknown address renders the not-found page, not a blank screen', () => {
  const html = renderWithProviders(<NotFoundPage />, '/tidak-ada');

  assert.match(html, /Halaman ini tidak ada/);
  assert.match(html, /Kembali ke halaman awal/);
});

test('center admin pages render their headers and states', () => {
  const analytics = renderWithProviders(<BranchAnalyticsPage />, '/branch-analytics');
  assert.match(analytics, /Analitik cabang/);

  const accounts = renderWithProviders(<BranchAccountsPage />, '/branch-accounts');
  assert.match(accounts, /Akun admin cabang/);
  assert.match(accounts, /Tambah akun/);

  const gateway = renderWithProviders(<PaymentGatewayPage />, '/payment-gateway');
  assert.match(gateway, /Payment gateway/);
  assert.match(gateway, /Super admin/);
});

test('subsidy metrics render currency, ratio, and verdict in one block', () => {
  const html = renderToString(
    <SubsidyMetrics
      metrics={{
        shippingAbsorbed: 18000,
        markupCollected: 21000,
        netAmount: 3000,
        netPerOrder: 1500,
        recoveryPercent: 116.7,
        orderCount: 2,
        verdict: 'profitable',
      }}
      footnote="2 pesanan pada rentang ini."
    />
  );

  assert.match(html, /Ongkir diserap/);
  assert.match(html, /18\.000/);
  assert.match(html, /21\.000/);
  assert.match(html, /116,7%/);
  assert.match(html, /Profit/);
  assert.match(html, /2 pesanan pada rentang ini/);
});

test('a losing plan is labelled as a loss, not quietly rounded to break even', () => {
  const html = renderToString(
    <SubsidyMetrics
      metrics={{
        shippingAbsorbed: 20000,
        markupCollected: 5000,
        netAmount: -15000,
        netPerOrder: -1500,
        recoveryPercent: 25,
        orderCount: 10,
        verdict: 'loss',
      }}
    />
  );

  assert.match(html, /Rugi/);
  assert.match(html, /15\.000/);
  assert.match(html, /Masih rugi/);
});
