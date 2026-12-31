import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useInfiniteQuery } from '@tanstack/react-query';
import { ProductGrid } from '../components/ProductCard';
import { Button, buttonClasses } from '../components/ui/Button';
import { EmptyState, ErrorState, ProductGridSkeleton } from '../components/ui/States';
import { api } from '../lib/session';
import { useDocumentTitle } from '../lib/useDocumentTitle';
import type { ApiResult, Product } from '../types/api';

export function CatalogPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const q = (searchParams.get('q') ?? '').trim();
  const [term, setTerm] = useState(q);
  useDocumentTitle(q ? `Cari ${q}` : 'Katalog');

  useEffect(() => {
    setTerm(q);
  }, [q]);

  const productsQuery = useInfiniteQuery({
    queryKey: ['products', 'catalog', q],
    queryFn: async ({ pageParam }) => {
      const params = new URLSearchParams({ limit: '12' });
      if (q) params.set('search', q);
      if (pageParam) params.set('cursor', pageParam);
      return api.get<Product[]>(`/products?${params.toString()}`);
    },
    initialPageParam: null as string | null,
    getNextPageParam: (last: ApiResult<Product[]>) =>
      last.page?.hasMore && last.page.nextCursor ? last.page.nextCursor : undefined,
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = term.trim();
    setSearchParams(trimmed ? { q: trimmed } : {});
  }

  const products = productsQuery.data?.pages.flatMap((page) => page.data ?? []) ?? [];
  const showEmpty = !productsQuery.isLoading && !productsQuery.isError && products.length === 0;

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold text-ink md:text-3xl">Katalog produk</h1>
        <p className="mt-1 text-sm text-muted">
          Cari produk berdasarkan nama, lalu buka detail untuk melihat harga dan ketersediaan cabang.
        </p>
      </header>

      <form role="search" onSubmit={submit} className="flex flex-col gap-2 sm:flex-row sm:items-end">
        <div className="flex-1">
          <label htmlFor="catalog-search" className="mb-1.5 block text-sm font-medium text-ink">
            Cari produk
          </label>
          <input
            id="catalog-search"
            type="search"
            value={term}
            onChange={(event) => setTerm(event.target.value)}
            placeholder="Contoh: kaos, kopi, lampu"
            className="min-h-11 w-full rounded-control border border-line-strong bg-surface px-3 py-2 text-sm text-ink placeholder:text-muted/80 focus-visible:outline-3 focus-visible:outline-accent"
          />
        </div>
        <div className="flex gap-2">
          <Button type="submit">Cari</Button>
          {q && (
            <Button variant="secondary" onClick={() => setSearchParams({})}>
              Hapus pencarian
            </Button>
          )}
        </div>
      </form>

      {q && (
        <p className="text-sm text-ink-soft" role="status">
          Hasil pencarian untuk <span className="font-semibold text-ink">{q}</span>
        </p>
      )}

      {productsQuery.isLoading && <ProductGridSkeleton count={8} />}

      {productsQuery.isError && (
        <ErrorState
          title="Katalog gagal dimuat"
          error={productsQuery.error}
          onRetry={() => void productsQuery.refetch()}
        />
      )}

      {showEmpty && (
        <EmptyState
          title={q ? 'Produk tidak ditemukan' : 'Belum ada produk yang terbit'}
          description={
            q
              ? 'Coba kata kunci lain atau hapus pencarian untuk melihat semua produk.'
              : 'Katalog akan tampil di sini setelah admin menerbitkan produk.'
          }
          action={
            q ? (
              <Button variant="secondary" onClick={() => setSearchParams({})}>
                Lihat semua produk
              </Button>
            ) : (
              <Link to="/" className={buttonClasses('secondary')}>
                Kembali ke beranda
              </Link>
            )
          }
        />
      )}

      {products.length > 0 && (
        <>
          <ProductGrid products={products} />
          <div className="flex flex-col items-center gap-2 pt-2">
            {productsQuery.hasNextPage && (
              <Button
                variant="secondary"
                loading={productsQuery.isFetchingNextPage}
                onClick={() => void productsQuery.fetchNextPage()}
              >
                Muat produk lainnya
              </Button>
            )}
            {!productsQuery.hasNextPage && (
              <p className="text-xs text-muted">Semua produk untuk pencarian ini sudah ditampilkan.</p>
            )}
          </div>
        </>
      )}
    </div>
  );
}
