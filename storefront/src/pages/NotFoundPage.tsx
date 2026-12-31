import { Link } from 'react-router-dom';
import { buttonClasses } from '../components/ui/Button';
import { useDocumentTitle } from '../lib/useDocumentTitle';

export function NotFoundPage() {
  useDocumentTitle('Halaman tidak ditemukan');
  return (
    <div className="mx-auto max-w-xl space-y-4 py-8 text-center">
      <p className="text-sm font-semibold uppercase tracking-wide text-accent">404</p>
      <h1 className="text-2xl font-bold text-ink md:text-3xl">Halaman tidak ditemukan</h1>
      <p className="text-sm text-muted">
        Alamat yang kamu buka tidak tersedia. Mulai lagi dari katalog atau beranda.
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        <Link to="/produk" className={buttonClasses('primary')}>
          Buka katalog
        </Link>
        <Link to="/" className={buttonClasses('secondary')}>
          Kembali ke beranda
        </Link>
      </div>
    </div>
  );
}
