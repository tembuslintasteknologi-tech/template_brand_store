import { VerdictBadge } from './VerdictBadge';
import { formatCurrency, formatInteger, formatPercent, toNumber } from '../../lib/format';
import type { SubsidyPerformance } from '../../types/subsidy';

function MetricCard({
  label,
  value,
  hint,
  tone = 'neutral',
}: {
  label: string;
  value: string;
  hint: string;
  tone?: 'neutral' | 'good' | 'bad';
}) {
  const toneClass =
    tone === 'good' ? 'text-good' : tone === 'bad' ? 'text-bad' : 'text-ink';
  return (
    <div className="rounded-card border border-line bg-surface p-5">
      <p className="text-xs font-semibold tracking-wide text-muted uppercase">{label}</p>
      <p className={`mt-2 text-2xl font-semibold tracking-tight tabular ${toneClass}`}>{value}</p>
      <p className="mt-1 text-xs text-muted">{hint}</p>
    </div>
  );
}

export function SubsidyMetricsSkeleton() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {Array.from({ length: 4 }).map((_, index) => (
        <div key={index} className="rounded-card border border-line bg-surface p-5">
          <div className="h-3 w-24 animate-pulse rounded bg-sunken" />
          <div className="mt-3 h-7 w-32 animate-pulse rounded bg-sunken" />
          <div className="mt-2 h-3 w-36 animate-pulse rounded bg-sunken" />
        </div>
      ))}
    </div>
  );
}

/**
 * The same five numbers appear on the branch page and in the pusat report, so they live in one
 * component. The caller decides the heading and whether the numbers span one branch or all of them.
 */
export function SubsidyMetrics({
  metrics,
  footnote,
}: {
  metrics: SubsidyPerformance;
  footnote?: string;
}) {
  const net = toNumber(metrics.netAmount);
  const orders = toNumber(metrics.orderCount);

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-ink-soft">
          {orders === 0
            ? 'Belum ada pesanan memakai rencana ongkir pada rentang ini.'
            : `Dihitung dari ${formatInteger(orders)} pesanan pada rentang ini.`}
        </p>
        <VerdictBadge verdict={metrics.verdict} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          label="Ongkir diserap"
          value={formatCurrency(metrics.shippingAbsorbed)}
          hint="Uang ongkir yang benar-benar ditanggung penjual."
        />
        <MetricCard
          label="Markup kembali"
          value={formatCurrency(metrics.markupCollected)}
          hint="Tambahan harga yang benar-benar terbayar pembeli."
        />
        <MetricCard
          label="Selisih bersih"
          value={formatCurrency(net)}
          hint={net < 0 ? 'Masih rugi, subsidi belum tertutup penuh.' : 'Sisa setelah ongkir tertutup.'}
          tone={net < 0 ? 'bad' : 'good'}
        />
        <MetricCard
          label="Rasio pemulihan"
          value={formatPercent(metrics.recoveryPercent)}
          hint={`Rata-rata ${formatCurrency(metrics.netPerOrder)} per pesanan.`}
          tone={toNumber(metrics.recoveryPercent) >= 100 ? 'good' : 'bad'}
        />
      </div>

      {footnote && <p className="mt-3 text-xs text-muted">{footnote}</p>}
    </div>
  );
}
