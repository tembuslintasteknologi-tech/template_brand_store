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

const decimal = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 });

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

export function formatNumber(value: unknown): string {
  return decimal.format(toNumber(value));
}

export function formatPercent(value: unknown, digits = 1): string {
  const amount = toNumber(value);
  return `${amount.toLocaleString('id-ID', {
    minimumFractionDigits: 0,
    maximumFractionDigits: digits,
  })}%`;
}

function parseDate(value: string | Date | null | undefined): Date | null {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function formatDate(value: string | Date | null | undefined): string {
  const date = parseDate(value);
  if (!date) return 'Tidak ada tanggal';
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function formatDateTime(value: string | Date | null | undefined): string {
  const date = parseDate(value);
  if (!date) return 'Tidak ada tanggal';
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function formatDayShort(value: string | Date | null | undefined): string {
  const date = parseDate(value);
  if (!date) return '';
  return new Intl.DateTimeFormat('id-ID', { day: '2-digit', month: '2-digit' }).format(date);
}

export function formatDayLong(value: string | Date | null | undefined): string {
  const date = parseDate(value);
  if (!date) return '';
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

/**
 * Inclusive window ending today. The backend accepts `from` and `to` as ISO strings and falls back
 * to the last 30 days when either is missing, so the console always sends both.
 */
export function rangeForDays(days: number, now: Date = new Date()): { from: string; to: string } {
  const end = new Date(now.getTime());
  const start = new Date(now.getTime());
  start.setDate(start.getDate() - Math.max(1, days) + 1);
  start.setHours(0, 0, 0, 0);
  return { from: start.toISOString(), to: end.toISOString() };
}

export function truncateMiddle(value: string, keep = 8): string {
  if (value.length <= keep * 2 + 1) return value;
  return `${value.slice(0, keep)}…${value.slice(-keep)}`;
}
