import { useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/useAuth';
import { useCart } from '../features/cart/useCart';
import { FALLBACK_BRAND_NAME, useSiteConfig } from '../features/config/useSiteConfig';
import { formatInteger } from '../lib/format';

function navClass({ isActive }: { isActive: boolean }): string {
  return `inline-flex min-h-11 items-center rounded-control px-3 text-sm font-medium no-underline transition-colors ${
    isActive ? 'bg-accent-soft text-accent' : 'text-ink-soft hover:bg-sunken hover:text-ink'
  }`;
}

function HeaderSearch({ initial = '' }: { initial?: string }) {
  const [term, setTerm] = useState(initial);
  const navigate = useNavigate();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = term.trim();
    navigate(trimmed ? `/produk?q=${encodeURIComponent(trimmed)}` : '/produk');
  }

  return (
    <form role="search" onSubmit={submit} className="flex w-full items-stretch gap-2 md:w-72">
      <label htmlFor="header-search" className="sr-only">
        Cari produk
      </label>
      <input
        id="header-search"
        type="search"
        value={term}
        onChange={(event) => setTerm(event.target.value)}
        placeholder="Cari produk"
        className="min-h-11 w-full min-w-0 rounded-control border border-line-strong bg-surface px-3 py-2 text-sm text-ink placeholder:text-muted/80 focus-visible:outline-3 focus-visible:outline-accent"
      />
      <button
        type="submit"
        className="min-h-11 shrink-0 rounded-control border border-accent bg-accent px-3 text-sm font-semibold text-accent-ink transition-colors hover:bg-accent-hover"
      >
        Cari
      </button>
    </form>
  );
}

function Header() {
  const { session, logout } = useAuth();
  const { data: config } = useSiteConfig();
  const { data: cart } = useCart();
  const brandName = config?.brand.name || FALLBACK_BRAND_NAME;
  const cartCount = cart?.itemCount ?? 0;

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-surface/95 backdrop-blur">
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3">
        <Link
          to="/"
          className="inline-flex min-h-11 items-center gap-2 rounded-control text-lg font-bold tracking-tight text-ink no-underline"
        >
          <span
            aria-hidden="true"
            className="flex size-9 items-center justify-center rounded-control bg-accent text-sm font-bold text-accent-ink"
          >
            {brandName.slice(0, 1).toUpperCase()}
          </span>
          <span>{brandName}</span>
        </Link>

        <nav aria-label="Navigasi utama" className="flex flex-wrap items-center gap-1">
          <NavLink to="/produk" className={navClass}>
            Katalog
          </NavLink>
          <NavLink to="/pesanan" className={navClass}>
            Pesanan
          </NavLink>
          <NavLink to="/lacak" className={navClass}>
            Lacak paket
          </NavLink>
        </nav>

        <div className="ml-auto hidden md:block">
          <HeaderSearch />
        </div>

        <div className="flex items-center gap-2">
          <Link
            to="/keranjang"
            className="inline-flex min-h-11 items-center gap-2 rounded-control border border-line-strong px-3 text-sm font-semibold text-ink no-underline transition-colors hover:bg-sunken"
          >
            Keranjang
            {session && cartCount > 0 && (
              <span
                className="tabular inline-flex min-w-6 items-center justify-center rounded-full bg-accent px-1.5 text-xs font-bold text-accent-ink"
                aria-label={`${formatInteger(cartCount)} barang di keranjang`}
              >
                {formatInteger(cartCount)}
              </span>
            )}
          </Link>
          {session ? (
            <div className="flex items-center gap-1">
              <Link
                to="/akun"
                className="hidden min-h-11 max-w-32 items-center truncate rounded-control px-2 text-sm font-medium text-accent no-underline hover:bg-accent-soft lg:inline-flex"
              >
                {session.user.fullName || session.user.email}
              </Link>
              <button
                type="button"
                onClick={logout}
                className="min-h-11 rounded-control border border-line-strong bg-surface px-3 text-sm font-semibold text-ink transition-colors hover:bg-sunken"
              >
                Keluar
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-1">
              <Link
                to="/masuk"
                className="inline-flex min-h-11 items-center rounded-control px-3 text-sm font-semibold text-accent no-underline hover:bg-accent-soft"
              >
                Masuk
              </Link>
              <Link
                to="/daftar"
                className="inline-flex min-h-11 items-center rounded-control border border-accent bg-accent px-3 text-sm font-semibold text-accent-ink no-underline hover:bg-accent-hover"
              >
                Daftar
              </Link>
            </div>
          )}
        </div>

        <div className="w-full md:hidden">
          <HeaderSearch />
        </div>
      </div>
    </header>
  );
}

function Footer() {
  const { data: config } = useSiteConfig();
  const brandName = config?.brand.name || FALLBACK_BRAND_NAME;
  const contact = config?.brand.contact;
  const hasContact = Boolean(contact?.email || contact?.phone || contact?.whatsapp);

  return (
    <footer className="mt-12 border-t border-line bg-surface">
      <div className="mx-auto grid w-full max-w-6xl gap-6 px-4 py-8 sm:grid-cols-2">
        <div>
          <p className="text-base font-bold text-ink">{brandName}</p>
          <p className="mt-1 max-w-prose text-sm text-muted">
            Belanja dari katalog resmi, cek ongkos kirim dari cabang terdekat, lalu lacak paket
            sampai diterima.
          </p>
        </div>
        <div className="flex flex-col gap-2 text-sm">
          <p className="font-semibold text-ink">Tautan</p>
          <Link to="/produk" className="inline-flex min-h-9 items-center text-ink-soft hover:text-accent">
            Katalog produk
          </Link>
          <Link to="/pesanan" className="inline-flex min-h-9 items-center text-ink-soft hover:text-accent">
            Pesanan saya
          </Link>
          <Link to="/lacak" className="inline-flex min-h-9 items-center text-ink-soft hover:text-accent">
            Lacak paket
          </Link>
          {hasContact && (
            <p className="mt-2 text-muted">
              Bantuan:{' '}
              {contact?.email && (
                <a href={`mailto:${contact.email}`} className="text-accent underline">
                  {contact.email}
                </a>
              )}
              {contact?.phone && !contact.email && <span>{contact.phone}</span>}
              {contact?.whatsapp && !contact.email && !contact.phone && <span>{contact.whatsapp}</span>}
            </p>
          )}
        </div>
      </div>
    </footer>
  );
}

export function AppShell({ children }: { children?: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <a href="#konten" className="skip-link">
        Lewati ke konten utama
      </a>
      <Header />
      <main id="konten" className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 md:py-8">
        {children ?? <Outlet />}
      </main>
      <Footer />
    </div>
  );
}
