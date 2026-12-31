import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, buttonClasses } from '../components/ui/Button';
import { ErrorState, InlineNote, LoadingBlock, StatusPill } from '../components/ui/States';
import { formatCurrency, formatDateTime, formatInteger } from '../lib/format';
import { orderStatusMeta, paymentStatusMeta } from '../lib/status';
import { api } from '../lib/session';
import { useDocumentTitle } from '../lib/useDocumentTitle';
import type {
  Order,
  PaymentCreated,
  PaymentMethodsPayload,
  PaymentStatusPayload,
} from '../types/api';

interface LocationState {
  orderNumber?: string;
  totalAmount?: number;
}

function paymentInstruction(result: PaymentCreated): string | null {
  const raw = result.rawResponse;
  if (!raw) return null;
  const instruction = raw.instruction;
  return typeof instruction === 'string' && instruction.trim() !== '' ? instruction : null;
}

function bankDetail(result: PaymentCreated): { bank: string; accountNumber: string; accountName: string } | null {
  const raw = result.rawResponse;
  if (!raw) return null;
  const bank = typeof raw.bank === 'string' ? raw.bank : '';
  const accountNumber = typeof raw.accountNumber === 'string' ? raw.accountNumber : '';
  const accountName = typeof raw.accountName === 'string' ? raw.accountName : '';
  if (!bank && !accountNumber && !accountName) return null;
  return { bank, accountNumber, accountName };
}

export function OrderPaymentPage() {
  useDocumentTitle('Detail pesanan');
  const { orderId = '' } = useParams();
  const location = useLocation();
  const state = (location.state ?? {}) as LocationState;
  const queryClient = useQueryClient();
  const [selectedCode, setSelectedCode] = useState('');
  const [created, setCreated] = useState<PaymentCreated | null>(null);

  const orderQuery = useQuery({
    queryKey: ['order-lookup', orderId],
    queryFn: async () => {
      const { data } = await api.get<Order[]>('/orders/my-orders?limit=100');
      return (data ?? []).find((order) => order.id === orderId) ?? null;
    },
    enabled: Boolean(orderId),
    staleTime: 0,
  });

  const methodsQuery = useQuery({
    queryKey: ['payment-methods'],
    queryFn: async () => {
      const { data } = await api.get<PaymentMethodsPayload>('/payments/methods');
      return data;
    },
    staleTime: 5 * 60_000,
  });

  const statusQuery = useQuery({
    queryKey: ['payment-status', orderId],
    queryFn: async () => {
      const { data } = await api.get<PaymentStatusPayload>(
        `/payments/${encodeURIComponent(orderId)}/status`
      );
      return data;
    },
    enabled: Boolean(orderId),
    refetchInterval: (query) => {
      const data = query.state.data;
      if (data && ['paid', 'delivered', 'cancelled'].includes(data.status)) return false;
      return 5000;
    },
  });

  const createPayment = useMutation({
    mutationFn: async (input: { paymentMethod: string; gateway: string }) => {
      const { data } = await api.post<PaymentCreated>('/payments/create', {
        orderId,
        paymentMethod: input.paymentMethod,
        gateway: input.gateway,
      });
      return data;
    },
    onSuccess: (result) => {
      setCreated(result);
      void queryClient.invalidateQueries({ queryKey: ['payment-status', orderId] });
      void queryClient.invalidateQueries({ queryKey: ['order-lookup', orderId] });
      void queryClient.invalidateQueries({ queryKey: ['orders'] });
    },
  });

  if (orderQuery.isLoading) {
    return (
      <div className="max-w-2xl">
        <LoadingBlock label="Memuat pesanan" />
      </div>
    );
  }
  if (orderQuery.isError) {
    return (
      <ErrorState
        title="Pesanan gagal dimuat"
        error={orderQuery.error}
        onRetry={() => void orderQuery.refetch()}
      />
    );
  }

  const order = orderQuery.data ?? null;
  if (!order) {
    return (
      <div className="max-w-xl space-y-4">
        <ErrorState
          title="Pesanan tidak ditemukan"
          error="Pesanan ini tidak ada di daftar pesanan akun kamu."
        />
        <Link to="/pesanan" className={buttonClasses('secondary')}>
          Kembali ke daftar pesanan
        </Link>
      </div>
    );
  }

  const orderStatus = orderStatusMeta(statusQuery.data?.status ?? order.status);
  const paymentStatus = paymentStatusMeta(statusQuery.data?.paymentStatus ?? 'pending');
  const methods = methodsQuery.data?.methods ?? [];
  const selectedMethod = methods.find((method) => method.code === selectedCode) ?? methods[0] ?? null;
  const canPay = order.status === 'pending';

  function submitPayment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedMethod) return;
    createPayment.mutate({ paymentMethod: selectedMethod.code, gateway: selectedMethod.gateway });
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
      <div className="space-y-6">
        <header className="space-y-2">
          <Link to="/pesanan" className="text-sm font-semibold text-accent hover:underline">
            Kembali ke daftar pesanan
          </Link>
          <h1 className="text-2xl font-bold text-ink md:text-3xl">
            Pesanan {order.orderNumber || state.orderNumber}
          </h1>
          <div className="flex flex-wrap items-center gap-2">
            <StatusPill label={orderStatus.label} tone={orderStatus.tone} />
            <StatusPill label={paymentStatus.label} tone={paymentStatus.tone} />
          </div>
        </header>

        {order.status === 'paid' && (
          <InlineNote tone="good">Pembayaran pesanan ini sudah diterima.</InlineNote>
        )}
        {order.status === 'cancelled' && (
          <InlineNote tone="bad">Pesanan ini sudah dibatalkan.</InlineNote>
        )}

        <section className="rounded-card border border-line bg-surface p-5">
          <h2 className="text-lg font-bold text-ink">Ringkasan pesanan</h2>
          <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs text-muted">Tanggal pesanan</dt>
              <dd className="text-ink">{formatDateTime(order.createdAt)}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Total tagihan</dt>
              <dd className="tabular font-bold text-ink">{formatCurrency(order.totalAmount)}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Ongkos kirim</dt>
              <dd className="tabular text-ink-soft">{formatCurrency(order.shippingAmount)}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Layanan pengiriman</dt>
              <dd className="text-ink-soft">{order.shippingDetails?.name ?? 'Belum dipilih'}</dd>
            </div>
            {order.expiresAt && (
              <div>
                <dt className="text-xs text-muted">Batas pembayaran</dt>
                <dd className="text-ink-soft">{formatDateTime(order.expiresAt)}</dd>
              </div>
            )}
          </dl>
        </section>

        <section className="rounded-card border border-line bg-surface p-5">
          <h2 className="text-lg font-bold text-ink">Alamat pengiriman</h2>
          <address className="mt-3 text-sm not-italic leading-relaxed text-ink-soft">
            <p className="font-semibold text-ink">{order.shippingAddress?.recipientName}</p>
            <p>{order.shippingAddress?.phone}</p>
            <p>{order.shippingAddress?.addressLine}</p>
            <p>
              {order.shippingAddress?.city}, {order.shippingAddress?.province}{' '}
              {order.shippingAddress?.postalCode}
            </p>
          </address>
        </section>

        {canPay && (
          <section className="rounded-card border border-line bg-surface p-5">
            <h2 className="text-lg font-bold text-ink">Pilih metode pembayaran</h2>
            {methodsQuery.isLoading && (
              <div className="mt-4">
                <LoadingBlock label="Memuat metode pembayaran" />
              </div>
            )}
            {methodsQuery.isError && (
              <div className="mt-4">
                <ErrorState
                  title="Metode pembayaran gagal dimuat"
                  error={methodsQuery.error}
                  onRetry={() => void methodsQuery.refetch()}
                />
              </div>
            )}
            {methods.length > 0 && (
              <form onSubmit={submitPayment} className="mt-4 space-y-4">
                <fieldset className="space-y-2">
                  <legend className="sr-only">Metode pembayaran</legend>
                  {methods.map((method) => {
                    const checked = selectedMethod?.code === method.code;
                    return (
                      <label
                        key={method.code}
                        className={`flex min-h-11 cursor-pointer items-center gap-3 rounded-control border px-3 py-2 text-sm ${
                          checked ? 'border-accent bg-accent-soft' : 'border-line bg-surface'
                        }`}
                      >
                        <input
                          type="radio"
                          name="paymentMethod"
                          value={method.code}
                          checked={checked}
                          onChange={() => setSelectedCode(method.code)}
                          className="size-5 accent-accent"
                        />
                        <span>
                          <span className="block font-semibold text-ink">{method.name}</span>
                          <span className="block text-xs text-muted">Gateway {method.gateway}</span>
                        </span>
                      </label>
                    );
                  })}
                </fieldset>
                {createPayment.isError && (
                  <ErrorState title="Pembayaran gagal dibuat" error={createPayment.error} />
                )}
                <Button type="submit" loading={createPayment.isPending} disabled={!selectedMethod}>
                  Buat pembayaran
                </Button>
              </form>
            )}
            {!methodsQuery.isLoading && !methodsQuery.isError && methods.length === 0 && (
              <InlineNote tone="warn">Belum ada metode pembayaran yang aktif.</InlineNote>
            )}
          </section>
        )}

        {created && (
          <section className="rounded-card border border-accent/40 bg-accent-soft p-5" aria-live="polite">
            <h2 className="text-lg font-bold text-ink">Instruksi pembayaran</h2>
            <p className="mt-1 text-sm text-ink-soft">
              Status saat ini: {created.status}. Selesaikan pembayaran sebelum batas waktu.
            </p>
            {created.virtualAccountNumber && (
              <div className="mt-4 rounded-control border border-line bg-surface px-3 py-3">
                <p className="text-xs text-muted">Nomor pembayaran</p>
                <p className="tabular font-mono text-base font-bold text-ink">
                  {created.virtualAccountNumber}
                </p>
              </div>
            )}
            {bankDetail(created) && (
              <dl className="mt-4 grid gap-1 text-sm text-ink-soft">
                {bankDetail(created)?.bank && (
                  <div className="flex gap-2">
                    <dt className="font-semibold text-ink">Bank:</dt>
                    <dd>{bankDetail(created)?.bank}</dd>
                  </div>
                )}
                {bankDetail(created)?.accountNumber && (
                  <div className="flex gap-2">
                    <dt className="font-semibold text-ink">Nomor rekening:</dt>
                    <dd className="font-mono">{bankDetail(created)?.accountNumber}</dd>
                  </div>
                )}
                {bankDetail(created)?.accountName && (
                  <div className="flex gap-2">
                    <dt className="font-semibold text-ink">Atas nama:</dt>
                    <dd>{bankDetail(created)?.accountName}</dd>
                  </div>
                )}
              </dl>
            )}
            {paymentInstruction(created) && (
              <p className="mt-3 text-sm text-ink-soft">{paymentInstruction(created)}</p>
            )}
            <div className="mt-3 space-y-1 text-sm">
              {created.paymentUrl && (
                <p>
                  <a
                    href={created.paymentUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-accent underline"
                  >
                    Buka halaman pembayaran
                  </a>
                </p>
              )}
              {created.qrCodeUrl && (
                <p>
                  <a
                    href={created.qrCodeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-accent underline"
                  >
                    Buka kode QR pembayaran
                  </a>
                </p>
              )}
            </div>
            <p className="mt-3 text-xs text-muted">
              Batas pembayaran {formatDateTime(created.expiresAt)} ({formatInteger(created.expiryMinutes)}{' '}
              menit). Status pembayaran diperbarui otomatis di halaman ini.
            </p>
          </section>
        )}
      </div>

      <aside className="h-fit space-y-3 rounded-card border border-line bg-surface p-5 lg:sticky lg:top-24">
        <h2 className="text-base font-bold text-ink">Status pembayaran</h2>
        {statusQuery.isError && (
          <ErrorState
            title="Status pembayaran gagal dimuat"
            error={statusQuery.error}
            onRetry={() => void statusQuery.refetch()}
          />
        )}
        <dl className="space-y-2 text-sm">
          <div className="flex items-center justify-between gap-3">
            <dt className="text-ink-soft">Status pesanan</dt>
            <dd className="font-semibold text-ink">{orderStatus.label}</dd>
          </div>
          <div className="flex items-center justify-between gap-3">
            <dt className="text-ink-soft">Status pembayaran</dt>
            <dd className="font-semibold text-ink">{paymentStatus.label}</dd>
          </div>
          {statusQuery.data?.paymentMethod && (
            <div className="flex items-center justify-between gap-3">
              <dt className="text-ink-soft">Metode</dt>
              <dd className="text-ink">{statusQuery.data.paymentMethod}</dd>
            </div>
          )}
          {statusQuery.data?.gateway && (
            <div className="flex items-center justify-between gap-3">
              <dt className="text-ink-soft">Gateway</dt>
              <dd className="text-ink">{statusQuery.data.gateway}</dd>
            </div>
          )}
        </dl>
        <Link to="/lacak" className={buttonClasses('secondary', 'w-full')}>
          Lacak paket
        </Link>
        <Link to="/pesanan" className={buttonClasses('ghost', 'w-full')}>
          Semua pesanan
        </Link>
      </aside>
    </div>
  );
}
