import { useMemo, useState } from 'react';
import { PageHeader } from '../components/PageHeader';
import { RangeSwitch } from '../components/RangeSwitch';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { ResponsiveTable, type Column } from '../components/ui/ResponsiveTable';
import { EmptyState, ErrorState, InlineNote } from '../components/ui/States';
import { useSubsidyMonitoring } from '../features/subsidy/api';
import { SubsidyMetrics, SubsidyMetricsSkeleton } from '../features/subsidy/SubsidyMetrics';
import { ModeBadge, VerdictBadge } from '../features/subsidy/VerdictBadge';
import {
  formatCurrency,
  formatInteger,
  formatPercent,
  rangeForDays,
  truncateMiddle,
} from '../lib/format';
import { useDocumentTitle } from '../lib/useDocumentTitle';
import type { BranchPerformance, PlanPerformance } from '../types/subsidy';

interface PlanRow {
  branch: BranchPerformance;
  plan: PlanPerformance;
}

function branchColumns(): Column<BranchPerformance>[] {
  return [
    {
      key: 'branchName',
      header: 'Cabang',
      mobileHidden: true,
      render: (branch) => (
        <div className="min-w-0">
          <p className="font-medium text-ink">{branch.branchName ?? 'Cabang tidak dikenal'}</p>
          <p className="mt-0.5 font-mono text-xs text-muted">
            {branch.branchId ? truncateMiddle(branch.branchId, 6) : 'tanpa id'}
          </p>
        </div>
      ),
    },
    {
      key: 'orderCount',
      header: 'Pesanan',
      align: 'right',
      render: (branch) => <span className="tabular text-ink">{formatInteger(branch.orderCount)}</span>,
    },
    {
      key: 'shippingAbsorbed',
      header: 'Ongkir diserap',
      align: 'right',
      render: (branch) => <span className="tabular text-ink">{formatCurrency(branch.shippingAbsorbed)}</span>,
    },
    {
      key: 'markupCollected',
      header: 'Markup kembali',
      align: 'right',
      render: (branch) => <span className="tabular text-ink">{formatCurrency(branch.markupCollected)}</span>,
    },
    {
      key: 'netAmount',
      header: 'Selisih',
      align: 'right',
      render: (branch) => (
        <span className={`tabular ${branch.netAmount < 0 ? 'text-bad' : 'text-good'}`}>
          {formatCurrency(branch.netAmount)}
        </span>
      ),
    },
    {
      key: 'recoveryPercent',
      header: 'Pemulihan',
      align: 'right',
      render: (branch) => <span className="tabular text-ink-soft">{formatPercent(branch.recoveryPercent)}</span>,
    },
    {
      key: 'verdict',
      header: 'Hasil',
      render: (branch) => <VerdictBadge verdict={branch.verdict} />,
    },
  ];
}

function planColumns(): Column<PlanRow>[] {
  return [
    {
      key: 'branch',
      header: 'Cabang',
      render: (row) => (
        <span className="text-ink-soft">{row.branch.branchName ?? 'Cabang tidak dikenal'}</span>
      ),
    },
    {
      key: 'planName',
      header: 'Rencana',
      mobileHidden: true,
      render: (row) => (
        <span className={row.plan.planName ? 'font-medium text-ink' : 'text-muted italic'}>
          {row.plan.planName ?? 'Rencana sudah dihapus'}
        </span>
      ),
    },
    {
      key: 'mode',
      header: 'Mode',
      render: (row) => <ModeBadge mode={row.plan.mode} />,
    },
    {
      key: 'orderCount',
      header: 'Pesanan',
      align: 'right',
      render: (row) => <span className="tabular text-ink">{formatInteger(row.plan.orderCount)}</span>,
    },
    {
      key: 'netAmount',
      header: 'Selisih',
      align: 'right',
      render: (row) => (
        <span className={`tabular ${row.plan.netAmount < 0 ? 'text-bad' : 'text-good'}`}>
          {formatCurrency(row.plan.netAmount)}
        </span>
      ),
    },
    {
      key: 'verdict',
      header: 'Hasil',
      render: (row) => <VerdictBadge verdict={row.plan.verdict} />,
    },
  ];
}

export function SubsidyMonitoringPage() {
  useDocumentTitle('Monitoring pusat');
  const [days, setDays] = useState(30);
  const range = useMemo(() => rangeForDays(days), [days]);
  const report = useSubsidyMonitoring(range);

  const branches = report.data?.branches ?? [];
  const planRows = useMemo<PlanRow[]>(() => {
    const source = report.data?.branches ?? [];
    return source
      .flatMap((branch) => branch.plans.map((plan) => ({ branch, plan })))
      .sort((a, b) => a.plan.netAmount - b.plan.netAmount);
  }, [report.data]);

  const hasRows = branches.length > 0;

  return (
    <>
      <PageHeader
        title="Monitoring pusat"
        description="Admin pusat hanya memantau laba atau rugi. Angka diambil dari pesanan yang sudah terjadi, dan keputusan harga tetap milik admin cabang."
        actions={<RangeSwitch value={days} onChange={setDays} label="Rentang monitoring" />}
      />

      {report.isLoading ? (
        <SubsidyMetricsSkeleton />
      ) : report.error ? (
        <ErrorState
          error={report.error}
          title="Monitoring gagal dimuat"
          onRetry={() => void report.refetch()}
        />
      ) : !report.data || !hasRows ? (
        <Card title="Belum ada aktivitas">
          <EmptyState
            title="Tidak ada pesanan memakai rencana ongkir"
            description="Monitoring terisi setelah cabang punya rencana aktif dan ada pesanan yang memakainya. Coba rentang yang lebih panjang."
          />
        </Card>
      ) : (
        <div className="space-y-6">
          <Card
            title="Total semua cabang"
            description={`Periode ${days} hari terakhir. Angka mengikuti pesanan yang sudah tercatat.`}
          >
            <div className="mb-4 flex flex-wrap items-center gap-2">
              <Badge tone="accent">{formatInteger(report.data.activePlanCount)} rencana aktif</Badge>
              <span className="text-xs text-muted">
                Hitungan rencana aktif berlaku saat ini, bukan per rentang.
              </span>
            </div>
            <SubsidyMetrics
              metrics={report.data.totals}
              footnote={`${formatInteger(branches.length)} cabang punya aktivitas pada rentang ini.`}
            />
          </Card>

          <Card
            title="Per cabang"
            description="Diurutkan dari selisih terbesar. Cabang yang rugi muncul paling bawah."
          >
            <ResponsiveTable
              caption="Laba atau rugi ongkir per cabang"
              columns={branchColumns()}
              rows={branches}
              rowKey={(branch) => branch.branchId ?? 'tanpa-cabang'}
              primary={(branch) => (
                <span className="flex flex-wrap items-center gap-2">
                  <span>{branch.branchName ?? 'Cabang tidak dikenal'}</span>
                  <VerdictBadge verdict={branch.verdict} />
                </span>
              )}
            />
          </Card>

          <Card
            title="Per rencana"
            description="Rencana yang sudah dihapus tetap muncul selama pesanannya masuk ke periode ini."
          >
            <ResponsiveTable
              caption="Laba atau rugi setiap rencana ongkir"
              columns={planColumns()}
              rows={planRows}
              rowKey={(row) => `${row.branch.branchId ?? 'tanpa-cabang'}-${row.plan.planId ?? row.plan.mode}`}
              primary={(row) => (
                <span className="flex flex-wrap items-center gap-2">
                  <span>{row.plan.planName ?? 'Rencana sudah dihapus'}</span>
                  <span className="text-xs text-muted">
                    {row.branch.branchName ?? 'Cabang tidak dikenal'}
                  </span>
                </span>
              )}
            />
          </Card>

          <InlineNote>
            Admin pusat tidak menyetujui atau menolak rencana cabang. Yang bisa dilakukan di sini
            hanya membaca hasilnya. Bila satu cabang terus rugi, tindak lanjutnya adalah percakapan
            dengan admin cabang, bukan perubahan angka dari pusat.
          </InlineNote>
        </div>
      )}
    </>
  );
}
