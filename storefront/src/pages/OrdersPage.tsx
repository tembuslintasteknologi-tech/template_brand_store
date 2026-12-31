import { Link } from 'react-router-dom';
import { useInfiniteQuery } from '@tanstack/react-query';
import { Button, buttonClasses } from '../components/ui/Button';
import { EmptyState, ErrorState, LoadingBlock, StatusPill } from '../components/ui/States';
import { formatCurrency, formatDate } from '../lib/format';
import { orderStatusMeta } from '../lib/status';
import { api } from '../lib/session';
import { useDocumentTitle } from '../lib/useDocumentTitle';
import type { ApiResult, Order } from '../types/api';

function trackingNumber(order: Order): string | null {
  const details = order.shippingDetails;
  if (!details) return null;
  if (typeof details.awb === 'string' && details.awb.trim() !== '') return details.awb;
  if (typeof details.trackingNumber === 'string' && details.trackingNumber.trim() !== '') {
    return details.trackingNumber;
  }
  return null;
}

export function OrdersPage() {
  useDocumentTitle('Pesanan saya');

  const ordersQuery = useInfiniteQuery({
    queryKey: ['orders'],
    queryFn: async ({ pageParam }) => {
      const params = new URLSearchParams({ limit: '20' });
      if (pageParam) params.set('cursor', pageParam);
      return api.get<Order[]>(`/orders/my-orders?${params.toString()}`);
    },
    initialPageParam: null as string | null,
    getNextPageParam: (last: ApiResult<Order[]>) =>
      last.page?.hasMore && last.page.nextCursor ? last.page.nextCursor : undefined,
  });

  const orders = ordersQuery.data?.pages.flatMap((page) => page.data ?? []) ?? [];

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold text-ink md:text-3xl">Pesanan saya</h1>
        <p className="mt-1 text-sm text-muted">
          Lihat status pesanan, lanjutkan pembayaran, dan lacak pengiriman.
        </p>
      </header>

      {ordersQuery.isLoading && <LoadingBlock label="Memuat pesanan" />}

      {ordersQuery.isError && (
        <ErrorState
          title="Pesanan gagal dimuat"
          error={ordersQuery.error}
          onRetry={() => void ordersQuery.refetch()}
        />
      )}

      {!ordersQuery.isLoading && !ordersQuery.isError && orders.length === 0 && (
        <EmptyState
          title="Belum ada pesanan"
          description="Pesanan yang kamu buat setelah checkout akan tampil di halaman ini."
          action={
            <Link to="/produk" className={buttonClasses('primary')}>
              Mulai belanja
            </Link>
          }
        />
      )}

      {orders.length > 0 && (
        <>
          <ul className="space-y-3">
            {orders.map((order) => {
              const status = orderStatusMeta(order.status);
              const resi = trackingNumber(order);
              return (
                <li key={order.id} className="rounded-card border border-line bg-surface p-4 md:p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="font-mono text-sm font-semibold text-ink">{order.orderNumber}</p>
                      <p className="mt-1 text-xs text-muted">{formatDate(order.createdAt)}</p>
                    </div>
                    <StatusPill label={status.label} tone={status.tone} />
                  </div>

                  <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-3">
                    <div>
                      <dt className="text-xs text-muted">Total</dt>
                      <dd className="tabular font-bold text-ink">{formatCurrency(order.totalAmount)}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-muted">Pengiriman</dt>
                      <dd className="text-ink-soft">{order.shippingDetails?.name ?? 'Belum dipilih'}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-muted">Tujuan</dt>
                      <dd className="text-ink-soft">
                        {order.shippingAddress?.city ?? '-'}
                        {order.shippingAddress?.province
                          ? `, ${order.shippingAddress.province}`
                          : ''}
                      </dd>
                    </div>
                  </dl>

                  <div className="mt-4 flex flex-wrap gap-2">
                    <Link to={`/pesanan/${encodeURIComponent(order.id)}`} className={buttonClasses('secondary')}>
                      Lihat pesanan
                    </Link>
                    {resi && (
                      <Link
                        to={`/lacak?awb=${encodeURIComponent(resi)}`}
                        className={buttonClasses('ghost')}
                      >
                        Lacak paket
                      </Link>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>

          {ordersQuery.hasNextPage && (
            <div className="flex justify-center">
              <Button
                variant="secondary"
                loading={ordersQuery.isFetchingNextPage}
                onClick={() => void ordersQuery.fetchNextPage()}
              >
                Muat pesanan lainnya
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
