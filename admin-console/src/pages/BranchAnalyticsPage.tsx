import { useMemo, useState } from 'react';
import { PageHeader } from '../components/PageHeader';
import { RangeSwitch } from '../components/RangeSwitch';
import { Badge } from '../components/ui/Badge';
import { Card } from '../components/ui/Card';
import { SelectInput } from '../components/ui/Field';
import { ResponsiveTable, type Column } from '../components/ui/ResponsiveTable';
import { EmptyState, ErrorState, InlineNote, SkeletonRows } from '../components/ui/States';
import {
  useBranchAnalytics,
  type BranchAnalyticsEntry,
  type BranchLowStockItem,
} from '../features/branchAnalytics/api';
import { formatCurrency, formatDateTime, formatInteger, rangeForDays } from '../lib/format';
import { useDocumentTitle } from '../lib/useDocumentTitle';

function Metric({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-card border border-line bg-surface p-4">
      <p className="text-xs font-semibold tracking-wide text-muted uppercase">{label}</p>
      <p className="mt-1.5 text-xl font-semibold tracking-tight text-ink tabular">{value}</p>
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </div>
  );
}

function branchColumns(): Column<BranchAnalyticsEntry>[] {
  return [
    {
      key: 'name',
      header: 'Cabang',
      render: (branch) => (
        <div className="min-w-0">
          <p className="font-medium text-ink">{branch.name}</p>
          <p className="mt-0.5 text-xs text-muted">
            {[branch.code, branch.city].filter(Boolean).join(' · ') || branch.type}
          </p>
        </div>
      ),
    },
    {
      key: 'orderCount',
      header: 'Pesanan',
      align: 'right',
      render: (branch) => <span className="tabular">{formatInteger(branch.orderCount)}</span>,
    },
    {
      key: 'grossSales',
      header: 'Penjualan kotor',
      align: 'right',
      render: (branch) => <span className="tabular">{formatCurrency(branch.grossSales)}</span>,
    },
    {
      key: 'refundedTotal',
      header: 'Refund',
      align: 'right',
      render: (branch) => <span className="tabular">{formatCurrency(branch.refundedTotal)}</span>,
    },
    {
      key: 'netSales',
      header: 'Penjualan bersih',
      align: 'right',
      render: (branch) => (
        <span className="font-medium text-ink tabular">{formatCurrency(branch.netSales)}</span>
      ),
    },
    {
      key: 'lowStockCount',
      header: 'Stok menipis',
      align: 'right',
      render: (branch) => (
        <Badge tone={branch.lowStockCount > 0 ? 'warn' : 'neutral'}>
          {formatInteger(branch.lowStockCount)}
        </Badge>
      ),
    },
  ];
}

function lowStockColumns(): Column<BranchLowStockItem>[] {
  return [
    {
      key: 'name',
      header: 'Produk',
      render: (item) => (
        <div className="min-w-0">
          <p className="font-medium text-ink">{item.name}</p>
          {item.sku && <p className="mt-0.5 text-xs text-muted">{item.sku}</p>}
        </div>
      ),
    },
    {
      key: 'available',
      header: 'Tersedia',
      align: 'right',
      render: (item) => (
        <span className={`tabular ${item.status === 'out_of_stock' ? 'text-bad' : 'text-warn'}`}>
          {formatInteger(item.available)}
        </span>
      ),
    },
    {
      key: 'threshold',
      header: 'Ambang',
      align: 'right',
      render: (item) => <span className="tabular">{formatInteger(item.threshold)}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (item) =>
        item.status === 'out_of_stock' ? (
          <Badge tone="bad">Habis</Badge>
        ) : (
          <Badge tone="warn">Menipis</Badge>
        ),
    },
  ];
}

export function BranchAnalyticsPage() {
  useDocumentTitle('Analitik cabang');
  const [days, setDays] = useState(30);
  const [selectedBranchId, setSelectedBranchId] = useState('');
  const range = useMemo(() => rangeForDays(days), [days]);
  const report = useBranchAnalytics(range);

  const data = report.data;
  const branches = data?.branches ?? [];
  const selected = branches.find((branch) => branch.branchId === selectedBranchId) ?? null;

  return (
    <>
      <PageHeader
        title="Analitik cabang"
        description="Penjualan, refund, dan stok menipis per cabang. Angka dihitung dari pesanan dan refund yang sudah tercatat."
        actions={<RangeSwitch value={days} onChange={setDays} label="Rentang analitik" />}
      />

      {report.isLoading ? (
        <Card title="Memuat analitik">
          <SkeletonRows rows={5} label="Memuat analitik cabang" />
        </Card>
      ) : report.error ? (
        <ErrorState
          error={report.error}
          title="Analitik cabang gagal dimuat"
          onRetry={() => void report.refetch()}
        />
      ) : !data ? (
        <Card title="Belum ada data">
          <EmptyState
            title="Laporan belum tersedia"
            description="Coba muat ulang atau pilih rentang tanggal lain."
          />
        </Card>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <Metric
              label="Penjualan bersih"
              value={formatCurrency(data.rollup.netSales)}
              hint={`${formatInteger(data.rollup.orderCount)} pesanan dari ${formatInteger(data.rollup.branchCount)} cabang`}
            />
            <Metric label="Penjualan kotor" value={formatCurrency(data.rollup.grossSales)} />
            <Metric label="Refund" value={formatCurrency(data.rollup.refundedTotal)} />
            <Metric label="Stok menipis" value={formatInteger(data.rollup.lowStockCount)} />
          </div>

          {(data.rollup.unallocatedRefundTotal > 0 || data.rollup.unassignedSales > 0) && (
            <InlineNote tone="warn">
              Ada {formatCurrency(data.rollup.unallocatedRefundTotal)} refund pesanan lintas cabang dan{' '}
              {formatCurrency(data.rollup.unassignedSales)} penjualan tanpa cabang. Keduanya masuk
              angka total, tetapi tidak dibebankan ke cabang mana pun.
            </InlineNote>
          )}

          <Card
            title="Pilih cabang"
            description="Tampilkan angka satu cabang beserta daftar stok yang perlu ditindak."
          >
            <SelectInput
              id="branch-analytics-filter"
              label="Cabang"
              value={selectedBranchId}
              onChange={(event) => setSelectedBranchId(event.target.value)}
            >
              <option value="">Semua cabang</option>
              {branches.map((branch) => (
                <option key={branch.branchId} value={branch.branchId}>
                  {branch.name}
                </option>
              ))}
            </SelectInput>

            {selected && (
              <div className="mt-5 space-y-5">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                  <Metric label="Penjualan kotor" value={formatCurrency(selected.grossSales)} />
                  <Metric label="Refund" value={formatCurrency(selected.refundedTotal)} />
                  <Metric label="Penjualan bersih" value={formatCurrency(selected.netSales)} />
                  <Metric
                    label="Rata-rata / pesanan"
                    value={formatCurrency(selected.averageOrderValue)}
                    hint={`${formatInteger(selected.orderCount)} pesanan, ${formatInteger(selected.itemCount)} item`}
                  />
                </div>

                <div>
                  <h3 className="mb-2 text-sm font-semibold text-ink">Stok menipis</h3>
                  {selected.lowStockItems.length === 0 ? (
                    <EmptyState
                      title="Stok aman"
                      description="Tidak ada varian yang mendekati ambang stok menipis di cabang ini."
                    />
                  ) : (
                    <ResponsiveTable
                      caption={`Stok menipis di ${selected.name}`}
                      columns={lowStockColumns()}
                      rows={selected.lowStockItems}
                      rowKey={(item) => item.variantId}
                      primary={(item) => item.name}
                    />
                  )}
                </div>
              </div>
            )}
          </Card>

          <Card
            title="Semua cabang"
            description="Periode mengikuti rentang di atas. Cabang pusat ditampilkan lebih dulu."
          >
            {branches.length === 0 ? (
              <EmptyState
                title="Belum ada cabang aktif"
                description="Tambahkan cabang lebih dulu sebelum membaca analitik per cabang."
              />
            ) : (
              <ResponsiveTable
                caption="Analitik penjualan dan refund per cabang"
                columns={branchColumns()}
                rows={branches}
                rowKey={(branch) => branch.branchId}
                primary={(branch) => branch.name}
              />
            )}
          </Card>

          <p className="text-xs text-muted">
            Periode {formatDateTime(data.from)} sampai {formatDateTime(data.to)}.
          </p>
        </div>
      )}
    </>
  );
}
