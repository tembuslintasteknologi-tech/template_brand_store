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

export function SkeletonRows({ rows = 4, label = 'Memuat daftar' }: { rows?: number; label?: string }) {
  return (
    <div role="status" aria-live="polite" className="divide-y divide-line">
      <span className="sr-only">{label}</span>
      {Array.from({ length: rows }).map((_, index) => (
        <div key={index} className="flex items-center gap-4 py-3">
          <div className="h-4 w-1/3 animate-pulse rounded bg-sunken" />
          <div className="h-4 w-1/4 animate-pulse rounded bg-sunken" />
          <div className="ml-auto h-4 w-16 animate-pulse rounded bg-sunken" />
        </div>
      ))}
    </div>
  );
}

export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 403) {
      return 'Akun ini tidak memegang scope yang dibutuhkan untuk data tersebut.';
    }
    if (error.status === 401) {
      return 'Sesi sudah tidak berlaku. Silakan masuk lagi.';
    }
    if (error.status === 503) {
      return 'Pemeriksaan izin sedang tidak tersedia di server. Coba lagi beberapa saat.';
    }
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
    <div className="rounded-control border border-dashed border-line-strong/50 bg-canvas px-5 py-8 text-center">
      <p className="text-sm font-semibold text-ink">{title}</p>
      <p className="mx-auto mt-1 max-w-prose text-sm text-muted">{description}</p>
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </div>
  );
}

export function InlineNote({ tone = 'neutral', children }: { tone?: 'neutral' | 'warn' | 'good'; children: ReactNode }) {
  const tones = {
    neutral: 'border-line bg-canvas text-ink-soft',
    warn: 'border-warn/30 bg-warn-soft text-warn',
    good: 'border-good/30 bg-good-soft text-good',
  } as const;
  return (
    <div className={`rounded-control border px-3 py-2 text-sm ${tones[tone]}`} role="note">
      {children}
    </div>
  );
}
