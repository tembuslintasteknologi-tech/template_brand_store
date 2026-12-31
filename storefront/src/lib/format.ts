const currency = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
});

const currencyPrecise = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

const integer = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 });

export function toNumber(value: unknown, fallback = 0): number {
  if (value === null || value === undefined || value === '') return fallback;
  const parsed = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export function formatCurrency(value: unknown): string {
  const amount = toNumber(value);
  return Math.abs(amount % 1) > 0 ? currencyPrecise.format(amount) : currency.format(amount);
}

export function formatInteger(value: unknown): string {
  return integer.format(toNumber(value));
}

function parseDate(value: string | Date | null | undefined): Date | null {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function formatDate(value: string | Date | null | undefined): string {
  const date = parseDate(value);
  if (!date) return 'Tanggal belum tersedia';
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function formatDateTime(value: string | Date | null | undefined): string {
  const date = parseDate(value);
  if (!date) return 'Tanggal belum tersedia';
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

/** Diskon hanya dihitung bila harga coret memang lebih tinggi dari harga jual. */
export function discountPercent(price: unknown, compareAt: unknown): number | null {
  const sale = toNumber(price);
  const normal = toNumber(compareAt);
  if (sale <= 0 || normal <= sale) return null;
  return Math.round(((normal - sale) / normal) * 100);
}
