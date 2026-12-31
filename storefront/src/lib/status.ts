const ORDER_STATUS: Record<string, { label: string; tone: 'neutral' | 'good' | 'warn' | 'bad' }> = {
  pending: { label: 'Menunggu pembayaran', tone: 'warn' },
  paid: { label: 'Sudah dibayar', tone: 'good' },
  processing: { label: 'Sedang diproses', tone: 'good' },
  shipped: { label: 'Dalam pengiriman', tone: 'good' },
  delivered: { label: 'Sudah diterima', tone: 'good' },
  cancelled: { label: 'Dibatalkan', tone: 'bad' },
};

const PAYMENT_STATUS: Record<string, { label: string; tone: 'neutral' | 'good' | 'warn' | 'bad' }> = {
  pending: { label: 'Menunggu pembayaran', tone: 'warn' },
  success: { label: 'Pembayaran berhasil', tone: 'good' },
  paid: { label: 'Pembayaran berhasil', tone: 'good' },
  failed: { label: 'Pembayaran gagal', tone: 'bad' },
  expired: { label: 'Pembayaran kedaluwarsa', tone: 'bad' },
};

const TRACKING_STATUS: Record<string, string> = {
  created: 'Resi dibuat, menunggu penjemputan',
  pending: 'Menunggu penjemputan',
  picked_up: 'Paket sudah dijemput kurir',
  in_transit: 'Paket dalam perjalanan',
  out_for_delivery: 'Paket menuju alamat tujuan',
  delivered: 'Paket sudah diterima',
  failed: 'Pengiriman gagal',
  returned: 'Paket dikembalikan ke pengirim',
  cancelled: 'Pengiriman dibatalkan',
};

export type StatusTone = 'neutral' | 'good' | 'warn' | 'bad';

export function orderStatusMeta(status: string | null | undefined): { label: string; tone: StatusTone } {
  const key = String(status ?? '').toLowerCase();
  return ORDER_STATUS[key] ?? { label: status ? String(status) : 'Status belum tersedia', tone: 'neutral' };
}

export function paymentStatusMeta(status: string | null | undefined): { label: string; tone: StatusTone } {
  const key = String(status ?? '').toLowerCase();
  return PAYMENT_STATUS[key] ?? { label: status ? String(status) : 'Menunggu pembayaran', tone: 'neutral' };
}

export function trackingStatusLabel(status: string | null | undefined): string {
  const key = String(status ?? '').toLowerCase();
  return TRACKING_STATUS[key] ?? (status ? String(status) : 'Status belum tersedia');
}

export const STATUS_TONE_CLASS: Record<StatusTone, string> = {
  neutral: 'border-line-strong/40 bg-sunken text-ink-soft',
  good: 'border-good/30 bg-good-soft text-good',
  warn: 'border-warn/30 bg-warn-soft text-warn',
  bad: 'border-bad/30 bg-bad-soft text-bad',
};
