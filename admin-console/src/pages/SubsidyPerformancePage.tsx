import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/useAuth';
import { PageHeader } from '../components/PageHeader';
import { RangeSwitch } from '../components/RangeSwitch';
import { LinkButton } from '../components/ui/LinkButton';
import { Card } from '../components/ui/Card';
import { ResponsiveTable, type Column } from '../components/ui/ResponsiveTable';
import { EmptyState, ErrorState, InlineNote } from '../components/ui/States';
import { useSubsidyPerformance } from '../features/subsidy/api';
import { SubsidyMetrics, SubsidyMetricsSkeleton } from '../features/subsidy/SubsidyMetrics';
import { ModeBadge, VerdictBadge } from '../features/subsidy/VerdictBadge';
import { formatCurrency, formatInteger, formatPercent, rangeForDays } from '../lib/format';
import { useDocumentTitle } from '../lib/useDocumentTitle';
import type { PlanPerformance } from '../types/subsidy';

function planColumns(): Column<PlanPerformance>[] {
  return [
    {
      key: 'planName',
      header: 'Rencana',
      mobileHidden: true,
      render: (plan) => (
        <div className="min-w-0">
          <p className="font-medium text-ink">{plan.planName ?? 'Rencana sudah dihapus'}</p>
          <p className="mt-0.5 text-xs text-muted">
            {plan.planName ? plan.mode : 'Nama rencana tidak ditemukan'}
          </p>
        </div>
      ),
    },
    {
      key: 'mode',
      header: 'Mode',
      render: (plan) => <ModeBadge mode={plan.mode} />,
    },
    {
      key: 'shippingAbsorbed',
      header: 'Ongkir diserap',
      align: 'right',
      render: (plan) => <span className="text-ink tabular">{formatCurrency(plan.shippingAbsorbed)}</span>,
    },
    {
      key: 'markupCollected',
      header: 'Markup kembali',
      align: 'right',
      render: (plan) => <span className="text-ink tabular">{formatCurrency(plan.markupCollected)}</span>,
    },
    {
      key: 'netAmount',
      header: 'Selisih',
      align: 'right',
      render: (plan) => (
        <span className={`tabular ${plan.netAmount < 0 ? 'text-bad' : 'text-good'}`}>
          {formatCurrency(plan.netAmount)}
        </span>
      ),
    },
    {
      key: 'orderCount',
      header: 'Pesanan',
      align: 'right',
      render: (plan) => <span className="text-ink tabular">{formatInteger(plan.orderCount)}</span>,
    },
    {
      key: 'verdict',
      header: 'Hasil',
      render: (plan) => (
        <div className="flex flex-col items-start gap-1">
          <VerdictBadge verdict={plan.verdict} />
          <span className="text-xs text-muted">{formatPercent(plan.recoveryPercent)} kembali</span>
        </div>
      ),
    },
  ];
}

export function SubsidyPerformancePage() {
  useDocumentTitle('Performa ongkir');
  const { session } = useAuth();
  const branchId = session?.user.branchId ?? null;
  const [days, setDays] = useState(30);
  const range = useMemo(() => rangeForDays(days), [days]);

  const performance = useSubsidyPerformance(range, Boolean(branchId));
  const branch = performance.data?.branch ?? null;
  const totals = performance.data?.totals ?? null;

  return (
    <>
      <PageHeader
        title="Performa ongkir"
        description="Angka di bawah berasal dari pesanan yang sudah terjadi, bukan perkiraan. Setiap pesanan mencatat ongkir yang diserap dan markup yang benar-benar terbayar."
        actions={
          <>
            <RangeSwitch value={days} onChange={setDays} label="Rentang performa" />
            <LinkButton to="/subsidy" variant="secondary">
              Kembali ke rencana
            </LinkButton>
          </>
        }
      />

      {!branchId ? (
        <Card title="Cabang belum terpasang">
          <div className="mb-4">
            <InlineNote tone="warn">
              Akun ini tercatat sebagai admin cabang tetapi belum terhubung ke cabang mana pun.
              Performa hanya bisa dihitung per cabang.
            </InlineNote>
          </div>
          <EmptyState
            title="Tidak ada cabang untuk diukur"
            description="Minta admin pusat menautkan akun ini ke cabang penjualan, lalu muat ulang halaman."
          />
        </Card>
      ) : performance.isLoading ? (
        <SubsidyMetricsSkeleton />
      ) : performance.error ? (
        <ErrorState
          error={performance.error}
          title="Performa ongkir gagal dimuat"
          onRetry={() => void performance.refetch()}
        />
      ) : !branch || !totals ? (
        <Card title="Belum ada data pada rentang ini">
          <EmptyState
            title="Belum ada pesanan memakai rencana ongkir"
            description="Performa muncul setelah ada pesanan yang memakai rencana aktif. Coba pilih rentang yang lebih panjang, atau pastikan rencana Anda aktif."
            action={<LinkButton to="/subsidy">Buka rencana ongkir</LinkButton>}
          />
        </Card>
      ) : (
        <div className="space-y-6">
          <Card
            title={branch.branchName ?? 'Cabang Anda'}
            description={`Periode ${days} hari terakhir. Angka mengikuti pesanan yang sudah tercatat.`}
          >
            <SubsidyMetrics metrics={totals} />
          </Card>

          <Card
            title="Per rencana"
            description="Rencana diurutkan dari selisih terbesar. Rencana yang sudah dihapus tetap muncul bila pesanannya masih ada di periode ini."
          >
            {branch.plans.length === 0 ? (
              <EmptyState
                title="Belum ada rencana yang terpakai"
                description="Tidak ada pesanan yang memakai rencana ongkir pada rentang ini."
              />
            ) : (
              <ResponsiveTable
                caption="Performa setiap rencana ongkir"
                columns={planColumns()}
                rows={branch.plans}
                rowKey={(plan) => plan.planId ?? `${plan.mode}-tanpa-rencana`}
                primary={(plan) => (
                  <span className="flex flex-wrap items-center gap-2">
                    <span>{plan.planName ?? 'Rencana sudah dihapus'}</span>
                    <VerdictBadge verdict={plan.verdict} />
                  </span>
                )}
              />
            )}
          </Card>

          <InlineNote>
            Ongkir diserap adalah uang yang keluar. Markup kembali adalah uang yang masuk dari
            kenaikan harga. Selisih bersih dihitung dari keduanya, dan rasio pemulihan membandingkan
            markup kembali dengan ongkir yang diserap.
          </InlineNote>

          <p className="text-xs text-muted">
            Ingin mengubah angkanya? Buka <Link to="/subsidy" className="font-semibold text-accent underline underline-offset-2">Rencana ongkir</Link>.
          </p>
        </div>
      )}
    </>
  );
}
