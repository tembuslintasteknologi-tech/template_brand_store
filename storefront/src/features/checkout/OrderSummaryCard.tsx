import { formatCurrency, formatInteger } from '../../lib/format';
import type { CartLine, ShippingOption } from '../../types/api';

interface OrderSummaryCardProps {
  lines: CartLine[];
  subtotal: number;
  option: ShippingOption | null;
}

export function OrderSummaryCard({ lines, subtotal, option }: OrderSummaryCardProps) {
  const total = subtotal + (option?.cost ?? 0);

  return (
    <aside className="h-fit rounded-card border border-line bg-surface p-5 lg:sticky lg:top-24">
      <h2 className="text-base font-bold text-ink">Ringkasan pesanan</h2>
      <ul className="mt-4 space-y-2 border-b border-line pb-4 text-sm">
        {lines.map((line) => (
          <li key={line.id} className="flex items-start justify-between gap-3">
            <span className="min-w-0 text-ink-soft">
              <span className="font-medium text-ink">{line.title ?? 'Produk'}</span>
              {line.variantName && <span className="block text-xs text-muted">{line.variantName}</span>}
              <span className="block text-xs text-muted">
                {formatInteger(line.quantity)} x {formatCurrency(line.unitPrice)}
              </span>
            </span>
            <span className="tabular shrink-0 font-semibold text-ink">
              {formatCurrency(line.lineTotal)}
            </span>
          </li>
        ))}
      </ul>
      <dl className="mt-4 space-y-2 text-sm">
        <div className="flex items-center justify-between">
          <dt className="text-ink-soft">Subtotal produk</dt>
          <dd className="tabular font-semibold text-ink">{formatCurrency(subtotal)}</dd>
        </div>
        <div className="flex items-center justify-between">
          <dt className="text-ink-soft">Ongkos kirim</dt>
          <dd className="tabular font-semibold text-ink">
            {option ? formatCurrency(option.cost) : 'Belum dipilih'}
          </dd>
        </div>
        <div className="flex items-center justify-between border-t border-line pt-2 text-base">
          <dt className="font-bold text-ink">Perkiraan total</dt>
          <dd className="tabular font-bold text-ink">{formatCurrency(total)}</dd>
        </div>
      </dl>
      <p className="mt-3 text-xs text-muted">
        Total akhir dikonfirmasi server saat pesanan dibuat. Pajak atau biaya lain mengikuti
        perhitungan resmi di halaman pembayaran.
      </p>
    </aside>
  );
}
