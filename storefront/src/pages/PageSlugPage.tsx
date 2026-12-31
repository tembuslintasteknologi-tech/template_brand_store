import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { buttonClasses } from '../components/ui/Button';
import { EmptyState, ErrorState, LoadingBlock } from '../components/ui/States';
import { api } from '../lib/session';
import { formatDate } from '../lib/format';
import { useDocumentTitle } from '../lib/useDocumentTitle';

interface PublicPage {
  slug: string;
  title: string;
  content: string | null;
  updatedAt?: string | null;
  publishedAt?: string | null;
}

export function PageSlugPage() {
  const { slug = '' } = useParams();

  const pageQuery = useQuery({
    queryKey: ['page', slug],
    queryFn: async () => {
      const { data } = await api.get<PublicPage>(`/pages/${encodeURIComponent(slug)}`);
      return data;
    },
    enabled: Boolean(slug),
  });

  useDocumentTitle(pageQuery.data?.title ?? 'Halaman');

  if (pageQuery.isLoading) {
    return (
      <div className="mx-auto max-w-3xl">
        <LoadingBlock label="Memuat halaman" />
      </div>
    );
  }
  if (pageQuery.isError || !pageQuery.data) {
    return (
      <div className="mx-auto max-w-xl space-y-4">
        {pageQuery.isError ? (
          <ErrorState
            title="Halaman gagal dimuat"
            error={pageQuery.error}
            onRetry={() => void pageQuery.refetch()}
          />
        ) : (
          <EmptyState
            title="Halaman tidak ditemukan"
            description="Halaman ini belum diterbitkan atau tautannya sudah tidak tersedia."
            action={
              <Link to="/" className={buttonClasses('primary')}>
                Kembali ke beranda
              </Link>
            }
          />
        )}
      </div>
    );
  }

  const page = pageQuery.data;
  const date = page.updatedAt ?? page.publishedAt ?? null;

  return (
    <article className="mx-auto max-w-3xl space-y-4">
      <header>
        <h1 className="text-2xl font-bold text-ink md:text-3xl">{page.title}</h1>
        {date && <p className="mt-1 text-xs text-muted">Diperbarui {formatDate(date)}</p>}
      </header>
      <div className="rounded-card border border-line bg-surface p-5 text-sm leading-relaxed whitespace-pre-line text-ink-soft">
        {page.content ?? 'Halaman ini belum memiliki isi.'}
      </div>
      <Link to="/" className={buttonClasses('secondary')}>
        Kembali ke beranda
      </Link>
    </article>
  );
}
