import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, buttonClasses } from '../components/ui/Button';
import { EmptyState, ErrorState, LoadingBlock } from '../components/ui/States';
import { ProductImage } from '../components/ProductImage';
import { useAuth } from '../auth/useAuth';
import { formatCurrency, formatDate } from '../lib/format';
import { api } from '../lib/session';
import { useDocumentTitle } from '../lib/useDocumentTitle';
import type { WishlistItem } from '../types/api';

interface WishlistPayload {
  items: WishlistItem[];
  count: number;
}

export function AccountPage() {
  useDocumentTitle('Akun saya');
  const { session } = useAuth();
  const queryClient = useQueryClient();

  const wishlistQuery = useQuery({
    queryKey: ['wishlist'],
    queryFn: async () => {
      const { data } = await api.get<WishlistPayload>('/wishlist');
      return data;
    },
  });

  const removeItem = useMutation({
    mutationFn: async (productId: string) => {
      await api.delete(`/wishlist/${encodeURIComponent(productId)}`);
    },
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['wishlist'] }),
  });

  const items = wishlistQuery.data?.items ?? [];
  const user = session?.user;

  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-2xl font-bold text-ink md:text-3xl">Akun saya</h1>
        <p className="mt-1 text-sm text-muted">Informasi akun dan produk yang kamu simpan.</p>
      </header>

      <section className="rounded-card border border-line bg-surface p-5">
        <h2 className="text-lg font-bold text-ink">Data akun</h2>
        <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs text-muted">Nama</dt>
            <dd className="font-semibold text-ink">{user?.fullName || '-'}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted">Email</dt>
            <dd className="font-semibold text-ink">{user?.email || '-'}</dd>
          </div>
        </dl>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link to="/pesanan" className={buttonClasses('secondary')}>
            Pesanan saya
          </Link>
          <Link to="/lacak" className={buttonClasses('ghost')}>
            Lacak paket
          </Link>
        </div>
      </section>

      <section aria-labelledby="wishlist-heading" className="space-y-4">
        <div>
          <h2 id="wishlist-heading" className="text-xl font-bold text-ink">
            Wishlist
          </h2>
          <p className="mt-1 text-sm text-muted">Produk yang kamu simpan dari halaman produk.</p>
        </div>

        {wishlistQuery.isLoading && <LoadingBlock label="Memuat wishlist" />}
        {wishlistQuery.isError && (
          <ErrorState
            title="Wishlist gagal dimuat"
            error={wishlistQuery.error}
            onRetry={() => void wishlistQuery.refetch()}
          />
        )}
        {removeItem.isError && <ErrorState title="Gagal menghapus dari wishlist" error={removeItem.error} />}
        {!wishlistQuery.isLoading && !wishlistQuery.isError && items.length === 0 && (
          <EmptyState
            title="Wishlist masih kosong"
            description="Buka halaman produk lalu simpan ke wishlist untuk melihatnya lagi di sini."
            action={
              <Link to="/produk" className={buttonClasses('primary')}>
                Buka katalog
              </Link>
            }
          />
        )}

        {items.length > 0 && (
          <ul className="space-y-3">
            {items.map((item) => (
              <li
                key={item.id}
                className="flex flex-wrap items-center gap-4 rounded-card border border-line bg-surface p-4"
              >
                <ProductImage
                  src={item.images?.[0] ?? null}
                  alt={item.title}
                  className="size-20 shrink-0 rounded-control"
                />
                <div className="min-w-0 flex-1">
                  <Link
                    to={`/produk/${encodeURIComponent(item.slug)}`}
                    className="font-semibold text-ink hover:text-accent"
                  >
                    {item.title}
                  </Link>
                  <p className="tabular mt-1 text-sm font-bold text-ink">
                    {formatCurrency(item.basePrice)}
                  </p>
                  <p className="mt-1 text-xs text-muted">
                    Disimpan {formatDate(item.createdAt)}
                    {item.stock <= 0 ? ' - stok sedang habis' : ''}
                  </p>
                </div>
                <Button
                  variant="secondary"
                  loading={removeItem.isPending && removeItem.variables === item.productId}
                  onClick={() => removeItem.mutate(item.productId)}
                >
                  Hapus
                </Button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
