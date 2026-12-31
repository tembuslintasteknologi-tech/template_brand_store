import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { ReactElement } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderToString } from 'react-dom/server';
import { AuthProvider } from '../src/auth/AuthProvider';
import { AppRoutes } from '../src/App';
import { NotFoundPage } from '../src/pages/NotFoundPage';

function renderWithProviders(element: ReactElement, path = '/') {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return renderToString(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[path]}>
        <AuthProvider>{element}</AuthProvider>
      </MemoryRouter>
    </QueryClientProvider>
  );
}

test('login page renders customer form with a sign-up link', () => {
  const html = renderWithProviders(<AppRoutes />, '/masuk');
  assert.match(html, /Masuk ke akun/);
  assert.match(html, /Email/);
  assert.match(html, /Password/);
  assert.match(html, /Daftar sebagai pelanggan/);
  assert.match(html, /TEMBUS Console/);
});

test('register page renders fields for a new customer', () => {
  const html = renderWithProviders(<AppRoutes />, '/daftar');
  assert.match(html, /Daftar akun pelanggan/);
  assert.match(html, /Nama lengkap/);
  assert.match(html, /Password/);
});

test('unknown address renders the not-found page, not a blank screen', () => {
  const html = renderWithProviders(<NotFoundPage />, '/tidak-ada');
  assert.match(html, /Halaman tidak ditemukan/);
  assert.match(html, /Buka katalog/);
});

test('protected routes render the page for a signed-in customer', () => {
  const store = new Map<string, string>();
  const previousWindow = (globalThis as { window?: unknown }).window;
  (globalThis as { window?: unknown }).window = {
    localStorage: {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => void store.set(key, value),
      removeItem: (key: string) => void store.delete(key),
    },
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => true,
  };
  store.set(
    'tembus.store.session',
    JSON.stringify({
      token: 'tok',
      user: { id: 'u1', email: 'siti@example.test', fullName: 'Siti', role: 'customer', branchId: null },
    })
  );
  try {
    const html = renderWithProviders(<AppRoutes />, '/keranjang');
    assert.match(html, /Memuat keranjang/);
  } finally {
    (globalThis as { window?: unknown }).window = previousWindow;
  }
});

test('catalog page renders heading and search form', () => {
  const html = renderWithProviders(<AppRoutes />, '/produk');
  assert.match(html, /Katalog produk/);
  assert.match(html, /Cari produk/);
});

test('tracking page explains how to look up a shipment', () => {
  const html = renderWithProviders(<AppRoutes />, '/lacak');
  assert.match(html, /Lacak paket/);
  assert.match(html, /Nomor resi/);
});
