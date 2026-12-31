import type { ReactNode } from 'react';
import { ApiError } from '../../lib/http';
import { Button } from './Button';

export function LoadingBlock({ label = 'Memuat data' }: { label?: string }) {
  return (
    <div role="status" aria-live="polite" className="space-y-3">
      <span className="sr-only">{label}</span>
      <div className="h-4 w-2/5 animate-pulse rounded bg-sunken" />
      <div className="h-4 w-3/5 animate-pulse rounded bg-sunken" />
      <div className="h-4 w-1/2 animate-pulse rounded bg-sunken" />
    </div>
  );
}

export function ProductGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
    >
      <span className="sr-only">Memuat produk</span>
      {Array.from({ length: count }).map((_, index) => (
        <div key={index} className="overflow-hidden rounded-card border border-line bg-surface">
          <div className="aspect-square w-full animate-pulse bg-sunken" />
          <div className="space-y-2 p-4">
            <div className="h-4 w-4/5 animate-pulse rounded bg-sunken" />
            <div className="h-4 w-2/5 animate-pulse rounded bg-sunken" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 401) return 'Sesi sudah tidak berlaku. Silakan masuk lagi.';
    if (error.status === 403) return error.message || 'Akun ini tidak boleh membuka data tersebut.';
    if (error.status === 0) return error.message;
    return error.message;
  }
  if (error instanceof Error && error.message) return error.message;
  return 'Terjadi kesalahan yang tidak dikenal.';
}

interface ErrorStateProps {
  error: unknown;
  title?: string;
  onRetry?: () => void;
}

export function ErrorState({ error, title = 'Data gagal dimuat', onRetry }: ErrorStateProps) {
  return (
    <div role="alert" className="rounded-control border border-bad/30 bg-bad-soft px-4 py-4">
      <p className="text-sm font-semibold text-bad">{title}</p>
      <p className="mt-1 text-sm text-ink-soft">{errorMessage(error)}</p>
      {onRetry && (
        <div className="mt-3">
          <Button variant="secondary" onClick={onRetry}>
            Coba lagi
          </Button>
        </div>
      )}
    </div>
  );
}

interface EmptyStateProps {
  title: string;
  description: string;
  action?: ReactNode;
}

export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <div className="rounded-control border border-dashed border-line-strong/50 bg-surface px-5 py-10 text-center">
      <p className="text-base font-semibold text-ink">{title}</p>
      <p className="mx-auto mt-1 max-w-prose text-sm text-muted">{description}</p>
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </div>
  );
}

export function InlineNote({
  tone = 'neutral',
  children,
}: {
  tone?: 'neutral' | 'warn' | 'good' | 'bad';
  children: ReactNode;
}) {
  const tones = {
    neutral: 'border-line bg-canvas text-ink-soft',
    warn: 'border-warn/30 bg-warn-soft text-warn',
    good: 'border-good/30 bg-good-soft text-good',
    bad: 'border-bad/30 bg-bad-soft text-bad',
  } as const;
  return (
    <div className={`rounded-control border px-3 py-2 text-sm ${tones[tone]}`} role="note">
      {children}
    </div>
  );
}

export function StatusPill({
  label,
  tone = 'neutral',
}: {
  label: string;
  tone?: 'neutral' | 'good' | 'warn' | 'bad';
}) {
  const tones = {
    neutral: 'border-line-strong/40 bg-sunken text-ink-soft',
    good: 'border-good/30 bg-good-soft text-good',
    warn: 'border-warn/30 bg-warn-soft text-warn',
    bad: 'border-bad/30 bg-bad-soft text-bad',
  } as const;
  return (
    <span
      className={`inline-flex min-h-7 items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${tones[tone]}`}
    >
      {label}
    </span>
  );
}
