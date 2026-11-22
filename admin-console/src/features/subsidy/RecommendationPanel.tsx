import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { ResponsiveTable, type Column } from '../../components/ui/ResponsiveTable';
import { InlineNote } from '../../components/ui/States';
import { formatCurrency, formatPercent } from '../../lib/format';
import { MODE_HINTS, isSubsidyMode, recoveryHeadline } from '../../lib/subsidy';
import type { DonorAllocation, SubsidyRecommendation } from '../../types/subsidy';
import { ModeBadge, VerdictBadge } from './VerdictBadge';

interface RecommendationPanelProps {
  recommendation: SubsidyRecommendation;
  /** Only a manual plan can carry donor markups, so only a manual plan gets this action. */
  onUseMarkups?: () => void;
  onRefresh?: () => void;
  refreshing?: boolean;
}

function donorColumns(): Column<DonorAllocation>[] {
  return [
    {
      key: 'title',
      header: 'Produk donor',
      mobileHidden: true,
      render: (donor) => <span className="font-medium text-ink">{donor.title}</span>,
    },
    {
      key: 'markupPercent',
      header: 'Markup',
      align: 'right',
      render: (donor) => (
        <span className="text-ink tabular">
          {formatPercent(donor.markupPercent)}
          {donor.clipped && <span className="ml-1 text-xs text-warn">(dibatasi)</span>}
        </span>
      ),
    },
    {
      key: 'price',
      header: 'Harga jadi',
      align: 'right',
      render: (donor) => (
        <span className="text-ink tabular">
          {formatCurrency(donor.currentPrice)} → {formatCurrency(donor.newPrice)}
        </span>
      ),
    },
    {
      key: 'expectedRecoveryPerOrder',
      header: 'Kembali / pesanan',
      align: 'right',
      render: (donor) => (
        <span className="text-ink tabular">{formatCurrency(donor.expectedRecoveryPerOrder)}</span>
      ),
    },
  ];
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs text-muted">{label}</p>
      <p className="mt-0.5 text-sm font-semibold text-ink tabular">{value}</p>
    </div>
  );
}

export function RecommendationPanel({
  recommendation,
  onUseMarkups,
  onRefresh,
  refreshing = false,
}: RecommendationPanelProps) {
  const basis = recommendation.basis;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <VerdictBadge verdict={recommendation.verdict} />
        <ModeBadge mode={recommendation.mode} />
        <Badge>{recommendation.donors.length} produk donor</Badge>
      </div>

      <p className="text-sm text-ink">{recoveryHeadline(recommendation)}</p>

      <div className="grid grid-cols-2 gap-3 rounded-control border border-line bg-canvas p-3 sm:grid-cols-4">
        <Metric label="Ongkir" value={formatCurrency(recommendation.shippingCost)} />
        <Metric label="Perkiraan kembali" value={formatCurrency(recommendation.expectedRecovery)} />
        <Metric label="Selisih" value={formatCurrency(recommendation.netAmount)} />
        <Metric label="Belum tertutup" value={formatCurrency(recommendation.unallocatedAmount)} />
      </div>

      {recommendation.unallocatedAmount > 0 && (
        <InlineNote tone="warn">
          {formatCurrency(recommendation.unallocatedAmount)} dari ongkir belum bisa ditutup karena
          plafon markup atau batas harga coret produk donor. Sisa ini tetap menjadi biaya cabang.
        </InlineNote>
      )}

      {recommendation.donors.length > 0 ? (
        <ResponsiveTable
          caption="Produk donor dan perkiraan pengembaliannya"
          columns={donorColumns()}
          rows={recommendation.donors}
          rowKey={(donor) => donor.productId}
          primary={(donor) => (
            <span className="flex flex-wrap items-baseline gap-2">
              <span className="font-medium">{donor.title}</span>
              <span className="text-xs text-muted">{formatPercent(donor.markupPercent)}</span>
            </span>
          )}
        />
      ) : (
        <p className="text-sm text-muted">
          Belum ada produk donor yang diusulkan pada rentang ini. Turunkan ongkir atau longgarkan
          plafon markup, lalu hitung ulang.
        </p>
      )}

      <p className="text-xs text-muted">
        {basis.usedHistory
          ? `Dihitung dari ${basis.orderCount} pesanan pada rentang ${recommendation.windowDays ?? 30} hari terakhir.`
          : 'Riwayat transaksi belum cukup, jadi rekomendasi memakai asumsi umum dan bukan data cabang ini.'}
      </p>

      <p className="text-sm text-ink-soft">{recommendation.reason}</p>

      {isSubsidyMode(recommendation.mode) && (
        <p className="text-xs text-muted">{MODE_HINTS[recommendation.mode]}</p>
      )}

      {(onUseMarkups || onRefresh) && (
        <div className="flex flex-wrap gap-2">
          {onUseMarkups && (
            <Button variant="secondary" onClick={onUseMarkups}>
              Pakai markup ini
            </Button>
          )}
          {onRefresh && (
            <Button variant="ghost" loading={refreshing} onClick={onRefresh}>
              Hitung ulang
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
