import { useState } from 'react';
import type { ReactNode } from 'react';
import { useAlerts, useChartSeries, useDashboardSummary } from '../features/dashboard/api';
import { TrendChart } from '../features/dashboard/TrendChart';
import { RangeSwitch } from '../components/RangeSwitch';
import { PageHeader } from '../components/PageHeader';
import { Badge } from '../components/ui/Badge';
import { Card } from '../components/ui/Card';
import { ResponsiveTable, type Column } from '../components/ui/ResponsiveTable';
import { EmptyState, ErrorState, InlineNote, LoadingBlock, SkeletonRows } from '../components/ui/States';
import {
  formatCurrency,
  formatDateTime,
  formatInteger,
  truncateMiddle,
} from '../lib/format';
import { useDocumentTitle } from '../lib/useDocumentTitle';
import type { OrderRow } from '../types/api';

const ALERT_TONES = {
  critical: 'bad',
  warning: 'warn',
  info: 'neutral',
} as const;

const ALERT_LABELS = {
  new_order: 'Pesanan baru',
  payment_failed: 'Pembayaran gagal',
  low_stock: 'Stok menipis',
} as const;

function StatCard({
  label,
  value,
  hint,
}: {
  label: string;
  value: ReactNode;
  hint: string;
}) {
  return (
    <div className="rounded-card border border-line bg-surface p-5">
      <p className="text-xs font-semibold tracking-wide text-muted uppercase">{label}</p>
      <p className="mt-2 text-2xl font-semibold tracking-tight text-ink tabular">{value}</p>
      <p className="mt-1 text-xs text-muted">{hint}</p>
    </div>
  );
}

function StatPlaceholder() {
  return (
    <div className="rounded-card border border-line bg-surface p-5">
      <div className="h-3 w-24 animate-pulse rounded bg-sunken" />
      <div className="mt-3 h-7 w-32 animate-pulse rounded bg-sunken" />
      <div className="mt-2 h-3 w-36 animate-pulse rounded bg-sunken" />
    </div>
  );
}

function AlertsPanel() {
  const alerts = useAlerts();

  if (alerts.isLoading) return <LoadingBlock label="Memuat peringatan" />;
  if (alerts.error) {
    return <ErrorState error={alerts.error} title="Peringatan gagal dimuat" onRetry={() => void alerts.refetch()} />;
  }

  const rows = alerts.data?.alerts ?? [];
  if (rows.length === 0) {
    return (
      <EmptyState
        title="Tidak ada peringatan"
        description="Tidak ada pesanan baru, pembayaran gagal, atau stok menipis yang perlu ditindak sekarang."
      />
    );
  }

  return (
    <ul className="divide-y divide-line">
      {rows.map((alert) => (
        <li key={`${alert.type}-${alert.referenceId}-${alert.createdAt}`} className="flex flex-wrap items-start gap-3 py-3 first:pt-0 last:pb-0">
          <Badge tone={ALERT_TONES[alert.severity]}>{ALERT_LABELS[alert.type] ?? alert.type}</Badge>
          <div className="min-w-0 flex-1">
            <p className="text-sm text-ink">{alert.message}</p>
            <p className="mt-0.5 text-xs text-muted">
              {formatDateTime(alert.createdAt)} · {truncateMiddle(alert.referenceId, 6)}
            </p>
          </div>
        </li>
      ))}
    </ul>
  );
}

function orderColumns(): Column<OrderRow>[] {
  return [
    {
      key: 'orderNumber',
      header: 'Pesanan',
      render: (row) => <span className="font-medium text-ink">{row.orderNumber}</span>,
      mobileHidden: true,
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <Badge>{row.status}</Badge>,
    },
    {
      key: 'totalAmount',
      header: 'Total',
      align: 'right',
      render: (row) => <span className="text-ink">{formatCurrency(row.totalAmount)}</span>,
    },
    {
      key: 'createdAt',
      header: 'Waktu',
      render: (row) => <span className="text-ink-soft">{formatDateTime(row.createdAt)}</span>,
    },
  ];
}

function RecentOrders() {
  const summary = useDashboardSummary();

  if (summary.isLoading) return <SkeletonRows rows={4} label="Memuat pesanan terbaru" />;
  if (summary.error) {
    return (
      <ErrorState
        error={summary.error}
        title="Pesanan terbaru gagal dimuat"
        onRetry={() => void summary.refetch()}
      />
    );
  }

  const rows = summary.data?.recentOrders ?? [];
  if (rows.length === 0) {
    return (
      <EmptyState
        title="Belum ada pesanan"
        description="Begitu pesanan pertama masuk, lima pesanan terbaru muncul di sini."
      />
    );
  }

  return (
    <ResponsiveTable
      caption="Lima pesanan terbaru"
      columns={orderColumns()}
      rows={rows}
      rowKey={(row) => row.id}
      primary={(row) => row.orderNumber}
    />
  );
}

export function DashboardPage() {
  useDocumentTitle('Dashboard');
  const [days, setDays] = useState(7);
  const summary = useDashboardSummary();
  const chart = useChartSeries(days);
  const kpi = summary.data?.kpi;

  return (
    <>
      <PageHeader
        title="Dashboard"
        description="Angka penjualan seluruh toko, tren harian, dan hal yang perlu ditindak hari ini."
      />

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted">
          Grafik memakai rentang {days} hari terakhir. Angka KPI di bawah adalah total sepanjang
          waktu.
        </p>
        <RangeSwitch value={days} onChange={setDays} />
      </div>

      <section aria-labelledby="kpi-heading" className="mb-8">
        <h2 id="kpi-heading" className="sr-only">
          Ringkasan angka
        </h2>

        {summary.error ? (
          <ErrorState
            error={summary.error}
            title="Ringkasan penjualan gagal dimuat"
            onRetry={() => void summary.refetch()}
          />
        ) : summary.isLoading || !kpi ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <StatPlaceholder />
            <StatPlaceholder />
            <StatPlaceholder />
            <StatPlaceholder />
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Pendapatan"
              value={formatCurrency(kpi.totalRevenue)}
              hint="Jumlah total nilai pesanan yang tercatat."
            />
            <StatCard
              label="Pesanan"
              value={formatInteger(kpi.totalOrders)}
              hint="Semua pesanan, termasuk yang belum selesai."
            />
            <StatCard
              label="Produk"
              value={formatInteger(kpi.totalProducts)}
              hint="Katalog yang dikelola toko."
            />
            <StatCard
              label="Pelanggan"
              value={formatInteger(kpi.totalCustomers)}
              hint="Akun dengan role customer."
            />
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Card
          title="Tren pendapatan"
          description={`Pendapatan dan jumlah pesanan per hari, ${days} hari terakhir.`}
        >
          {chart.error ? (
            <ErrorState
              error={chart.error}
              title="Tren gagal dimuat"
              onRetry={() => void chart.refetch()}
            />
          ) : chart.isLoading || !chart.data ? (
            <div className="py-6">
              <LoadingBlock label="Memuat tren pendapatan" />
            </div>
          ) : (
            <>
              <div className="mb-4 grid grid-cols-3 gap-3 border-b border-line pb-4">
                <div>
                  <p className="text-xs text-muted">Pendapatan</p>
                  <p className="mt-0.5 text-sm font-semibold text-ink tabular">
                    {formatCurrency(chart.data.totals.revenue)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted">Pesanan</p>
                  <p className="mt-0.5 text-sm font-semibold text-ink tabular">
                    {formatInteger(chart.data.totals.orders)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted">Rata-rata / pesanan</p>
                  <p className="mt-0.5 text-sm font-semibold text-ink tabular">
                    {formatCurrency(chart.data.totals.averageOrderValue)}
                  </p>
                </div>
              </div>
              <TrendChart
                points={chart.data.revenue}
                label={`Pendapatan harian ${days} hari terakhir`}
              />
            </>
          )}
        </Card>

        <Card title="Perlu ditindak" description="Peringatan operasional terbaru dari server.">
          <AlertsPanel />
        </Card>
      </div>

      <div className="mt-6">
        <Card title="Pesanan terbaru" description="Lima pesanan yang paling baru masuk.">
          <RecentOrders />
        </Card>
      </div>

      <div className="mt-6">
        <InlineNote>
          Halaman ini khusus admin pusat. Admin cabang melihat angka cabangnya sendiri di halaman
          performa subsidi, bukan di sini.
        </InlineNote>
      </div>
    </>
  );
}
