import { useState } from 'react';
import { useProductSearch } from './api';
import { formatCurrency, truncateMiddle } from '../../lib/format';
import { Button } from '../../components/ui/Button';
import { TextInput } from '../../components/ui/Field';
import { InlineNote, LoadingBlock, errorMessage } from '../../components/ui/States';
import type { ProductSummary } from '../../types/api';

interface ProductPickerProps {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  selectedId: string;
  selectedLabel: string;
  onSelect: (product: ProductSummary) => void;
  onClear: () => void;
}

/**
 * The product catalog endpoint pages by cursor and only exposes published products, so the picker
 * searches instead of pretending to hold the whole catalog. Two characters is the server's own
 * minimum for a useful match, not an arbitrary UI rule.
 */
export function ProductPicker({
  id,
  label,
  hint,
  error,
  selectedId,
  selectedLabel,
  onSelect,
  onClear,
}: ProductPickerProps) {
  const [term, setTerm] = useState('');
  const search = useProductSearch(term);
  const trimmed = term.trim();

  if (selectedId !== '') {
    return (
      <div>
        <p className="mb-1.5 block text-sm font-medium text-ink">{label}</p>
        <div className="flex flex-wrap items-center gap-3 rounded-control border border-line-strong bg-surface px-3 py-2.5">
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-ink">{selectedLabel}</p>
            <p className="text-xs text-muted">{truncateMiddle(selectedId, 6)}</p>
          </div>
          <Button variant="secondary" onClick={onClear}>
            Ganti produk
          </Button>
        </div>
        {hint && <p className="mt-1.5 text-xs text-muted">{hint}</p>}
        {error && <p className="mt-1.5 text-xs font-medium text-bad">{error}</p>}
      </div>
    );
  }

  return (
    <div>
      <TextInput
        id={id}
        label={label}
        hint={hint}
        error={error}
        type="search"
        autoComplete="off"
        placeholder="Ketik minimal 2 huruf dari nama produk"
        value={term}
        onChange={(event) => setTerm(event.target.value)}
      />

      {trimmed.length < 2 ? (
        <p className="mt-2 text-xs text-muted">
          Ketik minimal 2 huruf. Daftar produk dimuat dari katalog yang sudah tayang.
        </p>
      ) : search.isLoading ? (
        <div className="mt-3 rounded-control border border-line bg-canvas p-3">
          <LoadingBlock label="Mencari produk" />
        </div>
      ) : search.error ? (
        <div className="mt-3">
          <InlineNote tone="warn">{errorMessage(search.error)}</InlineNote>
        </div>
      ) : (search.data ?? []).length === 0 ? (
        <p className="mt-2 text-xs text-muted">
          Tidak ada produk tayang yang cocok dengan &quot;{trimmed}&quot;.
        </p>
      ) : (
        <ul className="mt-2 max-h-64 divide-y divide-line overflow-y-auto rounded-control border border-line bg-surface">
          {(search.data ?? []).map((product) => (
            <li key={product.id}>
              <button
                type="button"
                onClick={() => {
                  onSelect(product);
                  setTerm('');
                }}
                className="flex min-h-11 w-full flex-col items-start gap-0.5 px-3 py-2 text-left hover:bg-sunken focus-visible:outline-2 focus-visible:outline-accent"
              >
                <span className="w-full truncate text-sm font-medium text-ink">
                  {product.title}
                </span>
                <span className="text-xs text-muted">
                  {formatCurrency(product.basePrice)}
                  {product.compareAtPrice
                    ? ` · harga coret ${formatCurrency(product.compareAtPrice)}`
                    : ''}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
