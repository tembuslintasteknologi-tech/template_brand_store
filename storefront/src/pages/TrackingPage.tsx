import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Button } from '../components/ui/Button';
import { ErrorState, InlineNote, LoadingBlock, StatusPill } from '../components/ui/States';
import { api } from '../lib/session';
import { formatDate } from '../lib/format';
import { trackingStatusLabel } from '../lib/status';
import { useDocumentTitle } from '../lib/useDocumentTitle';
import type { TrackingPayload } from '../types/api';

function eventText(event: Record<string, unknown>, keys: string[]): string {
  for (const key of keys) {
    const value = event[key];
    if (typeof value === 'string' && value.trim() !== '') return value;
  }
  return '';
}

function eventTimestamp(event: Record<string, unknown>): string | null {
  const raw = event.timestamp ?? event.date ?? event.time ?? event.createdAt;
  if (typeof raw === 'string' && raw.trim() !== '') {
    const date = new Date(raw);
    return Number.isNaN(date.getTime()) ? raw : formatDate(date);
  }
  return null;
}

export function TrackingPage() {
  useDocumentTitle('Lacak paket');
  const [searchParams, setSearchParams] = useSearchParams();
  const awb = (searchParams.get('awb') ?? '').trim();
  const [term, setTerm] = useState(awb);

  useEffect(() => {
    setTerm(awb);
  }, [awb]);

  const trackingQuery = useQuery({
    queryKey: ['tracking', awb],
    queryFn: async () => {
      const { data } = await api.get<TrackingPayload>(
        `/logistics/track/${encodeURIComponent(awb)}`
      );
      return data;
    },
    enabled: Boolean(awb),
    refetchInterval: false,
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = term.trim();
    setSearchParams(trimmed ? { awb: trimmed } : {});
  }

  const data = trackingQuery.data;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header>
        <h1 className="text-2xl font-bold text-ink md:text-3xl">Lacak paket</h1>
        <p className="mt-1 text-sm text-muted">
          Masukkan nomor resi (AWB) untuk melihat status dan riwayat perjalanan paket.
        </p>
      </header>

      <form onSubmit={submit} className="flex flex-col gap-2 sm:flex-row sm:items-end">
        <div className="flex-1">
          <label htmlFor="awb" className="mb-1.5 block text-sm font-medium text-ink">
            Nomor resi (AWB)
          </label>
          <input
            id="awb"
            type="text"
            value={term}
            onChange={(event) => setTerm(event.target.value)}
            placeholder="Contoh: AWB123456"
            className="min-h-11 w-full rounded-control border border-line-strong bg-surface px-3 py-2 text-sm text-ink placeholder:text-muted/80 focus-visible:outline-3 focus-visible:outline-accent"
          />
        </div>
        <Button type="submit">Lacak paket</Button>
      </form>

      {!awb && (
        <InlineNote>
          Nomor resi biasanya dikirim setelah pesanan diserahkan ke kurir. Kamu juga bisa membuka
          tautan lacak dari halaman pesanan bila nomor resi sudah tersedia.
        </InlineNote>
      )}

      {awb && trackingQuery.isLoading && <LoadingBlock label="Melacak paket" />}

      {awb && trackingQuery.isError && (
        <ErrorState
          title="Data resi gagal dimuat"
          error={trackingQuery.error}
          onRetry={() => void trackingQuery.refetch()}
        />
      )}

      {awb && data && (
        <section className="space-y-4 rounded-card border border-line bg-surface p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs text-muted">Nomor resi</p>
              <p className="font-mono text-base font-bold text-ink">{data.awb}</p>
              <p className="mt-1 text-sm text-ink-soft">
                {data.provider}
                {data.service ? ` - ${data.service}` : ''}
              </p>
            </div>
            <StatusPill label={trackingStatusLabel(data.status)} tone="good" />
          </div>

          <dl className="grid gap-3 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs text-muted">Asal</dt>
              <dd className="text-ink-soft">{data.origin || 'Belum tersedia'}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Tujuan</dt>
              <dd className="text-ink-soft">{data.destination || 'Belum tersedia'}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Perkiraan tiba</dt>
              <dd className="text-ink-soft">
                {data.estimatedDelivery ? formatDate(data.estimatedDelivery) : 'Belum tersedia'}
              </dd>
            </div>
          </dl>

          <div className="border-t border-line pt-4">
            <h2 className="text-base font-bold text-ink">Riwayat perjalanan</h2>
            {!data.history || data.history.length === 0 ? (
              <p className="mt-2 text-sm text-muted">Belum ada riwayat perjalanan untuk resi ini.</p>
            ) : (
              <ol className="mt-3 space-y-3">
                {data.history.map((event, index) => {
                  const title =
                    eventText(event, ['status', 'description', 'note', 'message']) ||
                    'Pembaruan pengiriman';
                  const location = eventText(event, ['location', 'city', 'branch']);
                  const timestamp = eventTimestamp(event);
                  return (
                    <li key={index} className="border-l-2 border-accent-soft pl-3">
                      <p className="text-sm font-semibold text-ink">{trackingStatusLabel(title)}</p>
                      {location && <p className="text-xs text-ink-soft">{location}</p>}
                      {timestamp && <p className="text-xs text-muted">{timestamp}</p>}
                    </li>
                  );
                })}
              </ol>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
