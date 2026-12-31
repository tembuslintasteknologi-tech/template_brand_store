import { Link } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Button, buttonClasses } from '../components/ui/Button';
import { EmptyState, ErrorState, InlineNote, LoadingBlock } from '../components/ui/States';
import { useCart } from '../features/cart/useCart';
import { formatCurrency, formatInteger } from '../lib/format';
import { api } from '../lib/session';
import { useDocumentTitle } from '../lib/useDocumentTitle';
import type { CartView } from '../types/api';

export function CartPage() {
  useDocumentTitle('Keranjang');
  const queryClient = useQueryClient();
  const cartQuery = useCart();

  const updateQuantity = useMutation({
    mutationFn: async (input: { lineId: string; quantity: number }) => {
      const { data } = await api.patch<CartView>(
        `/cart/items/${encodeURIComponent(input.lineId)}`,
        { quantity: input.quantity }
      );
      return data;
    },
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['cart'] }),
  });

  const removeLine = useMutation({
    mutationFn: async (lineId: string) => {
      const { data } = await api.delete<CartView>(`/cart/items/${encodeURIComponent(lineId)}`);
      return data;
    },
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['cart'] }),
  });

  const clearCart = useMutation({
    mutationFn: async () => {
      const { data } = await api.delete<CartView>('/cart');
      return data;
    },
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['cart'] }),
  });

  if (cartQuery.isLoading) {
    return (
      <div className="max-w-2xl">
        <LoadingBlock label="Memuat keranjang" />
      </div>
    );
  }

  if (cartQuery.isError) {
    return (
      <ErrorState
        title="Keranjang gagal dimuat"
        error={cartQuery.error}
        onRetry={() => void cartQuery.refetch()}
      />
    );
  }

  const cart = cartQuery.data;
  const items = cart?.items ?? [];

  if (!cart || items.length === 0) {
    return (
      <div className="mx-auto max-w-xl space-y-4">
        <h1 className="text-2xl font-bold text-ink md:text-3xl">Keranjang belanja</h1>
        <EmptyState
          title="Keranjang masih kosong"
          description="Pilih produk dari katalog, lalu tambahkan ke keranjang untuk mulai checkout."
          action={
            <Link to="/produk" className={buttonClasses('primary')}>
              Buka katalog
            </Link>
          }
        />
        {clearCart.isError && <ErrorState title="Gagal mengosongkan keranjang" error={clearCart.error} />}
      </div>
    );
  }

  const busy = updateQuantity.isPending || removeLine.isPending || clearCart.isPending;
  const actionError = updateQuantity.error ?? removeLine.error ?? clearCart.error;

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
      <div className="space-y-4">
        <header className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-ink md:text-3xl">Keranjang belanja</h1>
            <p className="mt-1 text-sm text-muted">{formatInteger(cart.itemCount)} barang di keranjang</p>
          </div>
          <Button
            variant="secondary"
            loading={clearCart.isPending}
            disabled={busy}
            onClick={() => {
              if (window.confirm('Kosongkan seluruh keranjang?')) clearCart.mutate();
            }}
          >
            Kosongkan
          </Button>
        </header>

        {actionError && <ErrorState title="Keranjang gagal diperbarui" error={actionError} />}

        <ul className="space-y-3">
          {items.map((line) => {
            const title = line.title ?? 'Produk';
            return (
              <li
                key={line.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-card border border-line bg-surface p-4"
              >
                <div className="min-w-0 flex-1">
                  {line.slug ? (
                    <Link
                      to={`/produk/${encodeURIComponent(line.slug)}`}
                      className="font-semibold text-ink hover:text-accent"
                    >
                      {title}
                    </Link>
                  ) : (
                    <p className="font-semibold text-ink">{title}</p>
                  )}
                  {line.variantName && <p className="mt-0.5 text-xs text-muted">{line.variantName}</p>}
                  <p className="tabular mt-1 text-sm text-ink-soft">
                    {formatCurrency(line.unitPrice)} per item
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      aria-label={`Kurangi jumlah ${title}`}
                      disabled={busy || line.quantity <= 1}
                      onClick={() =>
                        updateQuantity.mutate({ lineId: line.id, quantity: line.quantity - 1 })
                      }
                      className="size-11 rounded-control border border-line-strong bg-surface text-lg font-semibold text-ink transition-colors hover:bg-sunken disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      -
                    </button>
                    <span className="tabular w-10 text-center text-sm font-semibold text-ink" aria-label={`Jumlah ${title}`}>
                      {formatInteger(line.quantity)}
                    </span>
                    <button
                      type="button"
                      aria-label={`Tambah jumlah ${title}`}
                      disabled={busy || line.quantity >= 999}
                      onClick={() =>
                        updateQuantity.mutate({ lineId: line.id, quantity: line.quantity + 1 })
                      }
                      className="size-11 rounded-control border border-line-strong bg-surface text-lg font-semibold text-ink transition-colors hover:bg-sunken disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      +
                    </button>
                  </div>
                  <p className="tabular w-28 text-right text-sm font-bold text-ink">
                    {formatCurrency(line.lineTotal)}
                  </p>
                  <Button
                    variant="ghost"
                    disabled={busy}
                    onClick={() => removeLine.mutate(line.id)}
                    aria-label={`Hapus ${title} dari keranjang`}
                  >
                    Hapus
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      </div>

      <aside className="h-fit rounded-card border border-line bg-surface p-5">
        <h2 className="text-base font-bold text-ink">Ringkasan keranjang</h2>
        <dl className="mt-4 space-y-2 text-sm">
          <div className="flex items-center justify-between">
            <dt className="text-ink-soft">Subtotal</dt>
            <dd className="tabular font-semibold text-ink">{formatCurrency(cart.total)}</dd>
          </div>
          <div className="flex items-center justify-between">
            <dt className="text-ink-soft">Ongkos kirim</dt>
            <dd className="text-ink-soft">Dihitung di checkout</dd>
          </div>
        </dl>
        <InlineNote>
          Ongkos kirim dihitung dari cabang pengirim dan alamat tujuan sebelum pesanan dibuat.
        </InlineNote>
        <Link to="/checkout" className={buttonClasses('primary', 'mt-4 w-full')}>
          Lanjut ke checkout
        </Link>
        <Link to="/produk" className={buttonClasses('secondary', 'mt-2 w-full')}>
          Lanjut belanja
        </Link>
      </aside>
    </div>
  );
}
