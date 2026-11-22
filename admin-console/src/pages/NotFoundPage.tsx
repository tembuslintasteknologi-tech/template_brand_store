import { Link } from 'react-router-dom';
import { useDocumentTitle } from '../lib/useDocumentTitle';

export function NotFoundPage() {
  useDocumentTitle('Halaman tidak ditemukan');

  return (
    <div className="mx-auto max-w-xl rounded-card border border-line bg-surface p-6">
      <p className="text-xs font-semibold tracking-wide text-muted uppercase">404</p>
      <h1 className="mt-2 text-xl font-semibold text-ink">Halaman ini tidak ada</h1>
      <p className="mt-2 text-sm text-ink-soft">
        Alamat yang Anda buka tidak cocok dengan halaman mana pun di console. Mungkin tautannya
        salah ketik, atau halaman sudah dipindahkan.
      </p>
      <div className="mt-5 flex flex-wrap gap-2">
        <Link
          to="/"
          className="inline-flex min-h-11 items-center rounded-control bg-accent px-4 text-sm font-semibold text-accent-ink hover:bg-accent-hover"
        >
          Kembali ke halaman awal
        </Link>
        <Link
          to="/dashboard"
          className="inline-flex min-h-11 items-center rounded-control border border-line-strong bg-surface px-4 text-sm font-semibold text-ink hover:bg-sunken"
        >
          Buka dashboard
        </Link>
      </div>
    </div>
  );
}
