import { Link } from 'react-router-dom';
import { useAuth } from '../auth/useAuth';
import { roleLabel } from '../lib/permissions';

export function AccessDeniedPanel({ what }: { what: string }) {
  return (
    <div className="mx-auto max-w-xl rounded-card border border-line bg-surface p-6 text-center">
      <p className="text-xs font-semibold tracking-wide text-muted uppercase">Akses ditolak</p>
      <h2 className="mt-2 text-xl font-semibold text-ink">Akun ini tidak memegang scope tersebut</h2>
      <p className="mt-2 text-sm text-ink-soft">
        Halaman {what} hanya terbuka untuk akun yang memegang scope terkait. Minta admin pusat
        menambahkannya lewat pengaturan izin, lalu masuk kembali.
      </p>
      <div className="mt-5">
        <Link
          to="/"
          className="inline-flex min-h-11 items-center rounded-control border border-line-strong bg-surface px-4 text-sm font-semibold text-ink hover:bg-sunken"
        >
          Kembali ke halaman awal
        </Link>
      </div>
    </div>
  );
}

export function NoAccessPage() {
  const { session } = useAuth();

  return (
    <div className="mx-auto max-w-xl rounded-card border border-line bg-surface p-6">
      <p className="text-xs font-semibold tracking-wide text-muted uppercase">Tanpa akses</p>
      <h1 className="mt-2 text-xl font-semibold text-ink">Belum ada modul yang bisa dibuka</h1>
      <p className="mt-2 text-sm text-ink-soft">
        Akun {session?.user.email ?? 'ini'} tercatat sebagai {roleLabel(session?.user.role ?? '')},
        tetapi belum memegang satu pun scope console. Admin pusat bisa menambahkan scope lewat
        halaman izin, atau akun ini memang tidak ditujukan untuk console.
      </p>
      <p className="mt-3 text-sm text-muted">
        Hubungi admin pusat dan sebutkan scope yang dibutuhkan. Tidak ada data yang bisa dibuka
        tanpa scope.
      </p>
    </div>
  );
}
