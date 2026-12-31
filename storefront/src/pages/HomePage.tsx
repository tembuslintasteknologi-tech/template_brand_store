import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ProductGrid } from '../components/ProductCard';
import { ProductImage } from '../components/ProductImage';
import { buttonClasses } from '../components/ui/Button';
import { EmptyState, ErrorState, ProductGridSkeleton } from '../components/ui/States';
import { FALLBACK_BRAND_NAME, useSiteConfig } from '../features/config/useSiteConfig';
import { api } from '../lib/session';
import { useDocumentTitle } from '../lib/useDocumentTitle';
import type { Banner, Product } from '../types/api';

function HeroSearch() {
  const [term, setTerm] = useState('');
  const navigate = useNavigate();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = term.trim();
    navigate(trimmed ? `/produk?q=${encodeURIComponent(trimmed)}` : '/produk');
  }

  return (
    <form role="search" onSubmit={submit} className="mt-6 flex w-full max-w-xl flex-col gap-2 sm:flex-row">
      <label htmlFor="hero-search" className="sr-only">
        Cari produk di katalog
      </label>
      <input
        id="hero-search"
        type="search"
        value={term}
        onChange={(event) => setTerm(event.target.value)}
        placeholder="Cari produk yang kamu butuhkan"
        className="min-h-12 w-full min-w-0 rounded-control border border-line-strong bg-surface px-4 text-base text-ink placeholder:text-muted/80 focus-visible:outline-3 focus-visible:outline-accent"
      />
      <button
        type="submit"
        className="min-h-12 shrink-0 rounded-control border border-accent bg-accent px-5 text-base font-semibold text-accent-ink transition-colors hover:bg-accent-hover"
      >
        Cari produk
      </button>
    </form>
  );
}

function BannerStrip({ banners }: { banners: Banner[] }) {
  if (banners.length === 0) return null;
  return (
    <section aria-labelledby="promo-heading" className="mt-8">
      <h2 id="promo-heading" className="text-lg font-bold text-ink">
        Promo pilihan
      </h2>
      <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
        {banners.map((banner) => {
          const content = (
            <>
              <ProductImage
                src={banner.imageUrl}
                alt={banner.title}
                className="aspect-[2/1] w-full"
                imageClassName="transition-transform duration-300 group-hover:scale-[1.03]"
              />
              <p className="p-3 text-sm font-semibold text-ink">{banner.title}</p>
            </>
          );
          const shell =
            'group block overflow-hidden rounded-card border border-line bg-surface no-underline transition-colors hover:border-accent';
          if (banner.linkUrl && /^https?:\/\//i.test(banner.linkUrl)) {
            return (
              <a
                key={banner.id}
                href={banner.linkUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={shell}
              >
                {content}
              </a>
            );
          }
          if (banner.linkUrl && banner.linkUrl.startsWith('/')) {
            return (
              <Link key={banner.id} to={banner.linkUrl} className={shell}>
                {content}
              </Link>
            );
          }
          return (
            <div key={banner.id} className={shell}>
              {content}
            </div>
          );
        })}
      </div>
    </section>
  );
}

export function HomePage() {
  useDocumentTitle();
  const { data: config } = useSiteConfig();
  const brandName = config?.brand.name || FALLBACK_BRAND_NAME;

  const bannersQuery = useQuery({
    queryKey: ['banners'],
    queryFn: async () => {
      const { data } = await api.get<{ banners: Banner[]; count: number }>('/banners');
      return data.banners ?? [];
    },
    staleTime: 60_000,
  });

  const productsQuery = useQuery({
    queryKey: ['products', 'home'],
    queryFn: async () => {
      const { data } = await api.get<Product[]>('/products?limit=8');
      return data ?? [];
    },
  });

  const products = productsQuery.data ?? [];

  return (
    <div className="space-y-10">
      <section className="rounded-card border border-line bg-surface p-6 md:p-10">
        <p className="text-sm font-semibold uppercase tracking-wide text-accent">{brandName}</p>
        <h1 className="mt-2 max-w-2xl text-3xl font-bold leading-tight text-ink md:text-4xl">
          Belanja kebutuhanmu, dikirim dari cabang terdekat.
        </h1>
        <p className="mt-3 max-w-2xl text-base text-ink-soft">
          Pilih produk dari katalog, cek ongkos kirim sesuai alamat, bayar sesuai metode yang
          tersedia, lalu pantau pesanan sampai diterima.
        </p>
        <HeroSearch />
        <div className="mt-6 flex flex-wrap gap-3">
          <Link to="/produk" className={buttonClasses('primary')}>
            Lihat semua produk
          </Link>
          <Link to="/lacak" className={buttonClasses('secondary')}>
            Lacak paket
          </Link>
        </div>
        <ul className="mt-8 grid gap-3 border-t border-line pt-6 text-sm text-ink-soft sm:grid-cols-3">
          <li>
            <span className="block font-semibold text-ink">Ongkir transparan</span>
            Tarif dari cabang pengirim dihitung sebelum pesanan dibuat.
          </li>
          <li>
            <span className="block font-semibold text-ink">Status pembayaran</span>
            Pantau status pembayaran dan pesanan di halaman pesanan.
          </li>
          <li>
            <span className="block font-semibold text-ink">Lacak pengiriman</span>
            Masukkan nomor resi untuk melihat riwayat perjalanan paket.
          </li>
        </ul>
      </section>

      {bannersQuery.data && bannersQuery.data.length > 0 && <BannerStrip banners={bannersQuery.data} />}

      <section aria-labelledby="latest-products-heading">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="latest-products-heading" className="text-xl font-bold text-ink md:text-2xl">
              Produk terbaru
            </h2>
            <p className="mt-1 text-sm text-muted">Produk yang baru diterbitkan di katalog.</p>
          </div>
          <Link to="/produk" className="inline-flex min-h-11 items-center text-sm font-semibold text-accent hover:underline">
            Lihat semua produk
          </Link>
        </div>

        <div className="mt-4">
          {productsQuery.isLoading && <ProductGridSkeleton count={8} />}
          {productsQuery.isError && (
            <ErrorState
              title="Produk gagal dimuat"
              error={productsQuery.error}
              onRetry={() => void productsQuery.refetch()}
            />
          )}
          {!productsQuery.isLoading && !productsQuery.isError && products.length === 0 && (
            <EmptyState
              title="Belum ada produk yang terbit"
              description="Katalog akan tampil di sini setelah admin menerbitkan produk."
              action={
                <Link to="/produk" className={buttonClasses('secondary')}>
                  Buka katalog
                </Link>
              }
            />
          )}
          {!productsQuery.isLoading && !productsQuery.isError && products.length > 0 && (
            <ProductGrid products={products} />
          )}
        </div>
      </section>
    </div>
  );
}
