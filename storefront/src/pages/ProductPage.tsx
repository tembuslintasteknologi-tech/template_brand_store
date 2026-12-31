import { useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ProductImage } from '../components/ProductImage';
import { productImageList } from '../components/ProductCard';
import { Button, buttonClasses } from '../components/ui/Button';
import { EmptyState, ErrorState, InlineNote, LoadingBlock, StatusPill } from '../components/ui/States';
import { useAuth } from '../auth/useAuth';
import { api } from '../lib/session';
import { discountPercent, formatCurrency, formatDate, formatInteger } from '../lib/format';
import { useDocumentTitle } from '../lib/useDocumentTitle';
import type { BranchAvailabilityResult, Product, ReviewsPayload } from '../types/api';

function BranchList({ slug }: { slug: string }) {
  const branchesQuery = useQuery({
    queryKey: ['product-branches', slug],
    queryFn: async () => {
      const { data } = await api.get<BranchAvailabilityResult>(
        `/products/${encodeURIComponent(slug)}/branches`
      );
      return data;
    },
  });

  if (branchesQuery.isLoading) return <LoadingBlock label="Memuat ketersediaan cabang" />;
  if (branchesQuery.isError) {
    return (
      <ErrorState
        title="Ketersediaan cabang gagal dimuat"
        error={branchesQuery.error}
        onRetry={() => void branchesQuery.refetch()}
      />
    );
  }
  const branches = branchesQuery.data?.branches ?? [];
  if (branches.length === 0) {
    return (
      <InlineNote tone="warn">
        Belum ada cabang yang bisa mengirim produk ini saat ini. Coba periksa lagi nanti.
      </InlineNote>
    );
  }

  return (
    <ul className="space-y-2">
      {branches.map((branch) => (
        <li
          key={branch.branchId}
          className="flex flex-wrap items-center justify-between gap-2 rounded-control border border-line px-3 py-2 text-sm"
        >
          <div>
            <p className="font-semibold text-ink">{branch.name}</p>
            <p className="text-xs text-muted">{branch.city}</p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-ink-soft tabular">{formatInteger(branch.available)} tersedia</span>
            <StatusPill
              label={branch.stockStatus === 'low_stock' ? 'Stok terbatas' : 'Tersedia'}
              tone={branch.stockStatus === 'low_stock' ? 'warn' : 'good'}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

function ReviewsSection({ productId }: { productId: string }) {
  const reviewsQuery = useQuery({
    queryKey: ['product-reviews', productId],
    queryFn: async () => {
      const { data } = await api.get<ReviewsPayload>(
        `/products/${encodeURIComponent(productId)}/reviews?limit=20`
      );
      return data;
    },
  });

  if (reviewsQuery.isLoading) return <LoadingBlock label="Memuat ulasan" />;
  if (reviewsQuery.isError) {
    return (
      <ErrorState
        title="Ulasan gagal dimuat"
        error={reviewsQuery.error}
        onRetry={() => void reviewsQuery.refetch()}
      />
    );
  }

  const summary = reviewsQuery.data?.summary;
  const reviews = reviewsQuery.data?.reviews ?? [];
  if (!summary || summary.count === 0) {
    return (
      <EmptyState
        title="Belum ada ulasan"
        description="Ulasan dari pembeli yang sudah menerima produk akan tampil di sini."
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-4 rounded-control border border-line bg-surface px-4 py-3">
        <div>
          <p className="text-3xl font-bold text-ink tabular">{summary.average.toFixed(1)}</p>
          <p className="text-xs text-muted">dari 5</p>
        </div>
        <div className="text-sm text-ink-soft">
          <p className="font-semibold text-ink">{formatInteger(summary.count)} ulasan</p>
          <p>Ulasan yang ditampilkan sudah lolos moderasi.</p>
        </div>
      </div>

      <ul className="space-y-3">
        {reviews.map((review) => (
          <li key={review.id} className="rounded-control border border-line bg-surface p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-semibold text-ink">{review.authorName}</p>
              <p className="text-xs text-muted">{formatDate(review.createdAt)}</p>
            </div>
            <p className="mt-1 text-sm font-medium text-warn">Rating {review.rating} dari 5</p>
            {review.isVerifiedPurchase && (
              <p className="mt-1 text-xs font-medium text-good">Pembelian terverifikasi</p>
            )}
            {review.comment && (
              <p className="mt-2 whitespace-pre-line text-sm text-ink-soft">{review.comment}</p>
            )}
            {review.adminReply && (
              <div className="mt-3 rounded-control border border-line bg-canvas px-3 py-2 text-sm text-ink-soft">
                <p className="text-xs font-semibold text-ink">Tanggapan penjual</p>
                <p className="mt-1 whitespace-pre-line">{review.adminReply}</p>
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function ProductPage() {
  const { slug = '' } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { session } = useAuth();
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const [activeImage, setActiveImage] = useState(0);

  const productQuery = useQuery({
    queryKey: ['product', slug],
    queryFn: async () => {
      const { data } = await api.get<Product>(`/products/${encodeURIComponent(slug)}`);
      return data;
    },
    enabled: Boolean(slug),
  });
  const product = productQuery.data;
  useDocumentTitle(product?.title);

  const branchesQuery = useQuery({
    queryKey: ['product-branches', slug],
    queryFn: async () => {
      const { data } = await api.get<BranchAvailabilityResult>(
        `/products/${encodeURIComponent(slug)}/branches`
      );
      return data;
    },
    enabled: Boolean(slug) && Boolean(product),
  });

  const addToCart = useMutation({
    mutationFn: async (input: { productId: string; quantity: number }) => {
      const { data } = await api.post('/cart/items', input);
      return data;
    },
    onSuccess: () => {
      setAdded(true);
      void queryClient.invalidateQueries({ queryKey: ['cart'] });
    },
  });

  const wishlistQuery = useQuery({
    queryKey: ['wishlist'],
    queryFn: async () => {
      const { data } = await api.get<{ items: Array<{ productId: string }> }>('/wishlist');
      return data.items ?? [];
    },
    enabled: Boolean(session),
    staleTime: 10_000,
  });

  const toggleWishlist = useMutation({
    mutationFn: async (input: { productId: string; saved: boolean }) => {
      if (input.saved) {
        await api.delete(`/wishlist/${encodeURIComponent(input.productId)}`);
      } else {
        await api.post('/wishlist', { productId: input.productId });
      }
    },
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['wishlist'] }),
  });

  const isSaved = Boolean(
    product && wishlistQuery.data?.some((item) => item.productId === product.id)
  );

  if (productQuery.isLoading) {
    return (
      <div className="max-w-3xl">
        <LoadingBlock label="Memuat detail produk" />
      </div>
    );
  }

  if (productQuery.isError || !product) {
    return (
      <EmptyState
        title="Produk tidak ditemukan"
        description="Produk mungkin sudah tidak dijual atau tautannya tidak lagi tersedia."
        action={
          <Link to="/produk" className={buttonClasses('primary')}>
            Kembali ke katalog
          </Link>
        }
      />
    );
  }

  const images = productImageList(product);
  const currentImage = images[activeImage] ?? images[0] ?? null;
  const discount = discountPercent(product.basePrice, product.compareAtPrice);
  const stock = Number(product.stock ?? 0);
  const branchStock = branchesQuery.data?.branches.reduce((sum, branch) => sum + branch.available, 0) ?? 0;
  const canBuy = stock > 0 || branchStock > 0;

  function handleAdd() {
    if (!session) {
      navigate(`/masuk?next=${encodeURIComponent(location.pathname)}`);
      return;
    }
    if (!product) return;
    setAdded(false);
    addToCart.mutate({ productId: product.id, quantity });
  }

  return (
    <div className="space-y-8">
      <nav aria-label="Breadcrumb" className="text-sm text-muted">
        <Link to="/" className="text-accent hover:underline">
          Beranda
        </Link>
        <span aria-hidden="true"> / </span>
        <Link to="/produk" className="text-accent hover:underline">
          Katalog
        </Link>
        <span aria-hidden="true"> / </span>
        <span className="text-ink-soft">{product.title}</span>
      </nav>

      <div className="grid gap-8 lg:grid-cols-2">
        <div>
          <ProductImage
            src={currentImage}
            alt={product.title}
            className="aspect-square w-full rounded-card border border-line"
          />
          {images.length > 1 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {images.map((image, index) => (
                <button
                  key={`${image}-${index}`}
                  type="button"
                  onClick={() => setActiveImage(index)}
                  aria-label={`Tampilkan foto ${index + 1} dari ${product.title}`}
                  aria-pressed={index === activeImage}
                  className={`size-16 overflow-hidden rounded-control border-2 ${
                    index === activeImage ? 'border-accent' : 'border-line'
                  }`}
                >
                  <ProductImage src={image} alt="" className="size-full" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-4">
          <div>
            <h1 className="text-2xl font-bold text-ink md:text-3xl">{product.title}</h1>
            {product.sku && <p className="mt-1 text-xs text-muted">SKU {product.sku}</p>}
          </div>

          <div className="flex flex-wrap items-baseline gap-3">
            <span className="tabular text-3xl font-bold text-ink">
              {formatCurrency(product.basePrice)}
            </span>
            {discount !== null && (
              <>
                <span className="tabular text-base text-muted line-through">
                  {formatCurrency(product.compareAtPrice)}
                </span>
                <span className="rounded-full bg-sale-soft px-2.5 py-0.5 text-xs font-bold text-sale">
                  Hemat {discount}%
                </span>
              </>
            )}
          </div>

          {canBuy ? (
            <div className="flex flex-wrap items-end gap-3">
              <div>
                <label htmlFor="quantity" className="mb-1.5 block text-sm font-medium text-ink">
                  Jumlah
                </label>
                <input
                  id="quantity"
                  type="number"
                  min={1}
                  max={Math.max(1, Math.min(stock, 99))}
                  value={quantity}
                  onChange={(event) => {
                    const next = Math.floor(Number(event.target.value) || 1);
                    setQuantity(Math.max(1, Math.min(next, 99)));
                    setAdded(false);
                  }}
                  className="min-h-11 w-24 rounded-control border border-line-strong bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-3 focus-visible:outline-accent"
                />
              </div>
              <Button loading={addToCart.isPending} onClick={handleAdd}>
                {session ? 'Tambah ke keranjang' : 'Masuk untuk membeli'}
              </Button>
              {session && (
                <>
                  <Link to="/keranjang" className={buttonClasses('secondary')}>
                    Lihat keranjang
                  </Link>
                  <Button
                    variant="secondary"
                    loading={toggleWishlist.isPending}
                    onClick={() => toggleWishlist.mutate({ productId: product.id, saved: isSaved })}
                  >
                    {isSaved ? 'Hapus dari wishlist' : 'Simpan ke wishlist'}
                  </Button>
                </>
              )}
            </div>
          ) : (
            <InlineNote tone="bad">Stok produk ini sedang habis di semua cabang.</InlineNote>
          )}
          {toggleWishlist.isError && (
            <ErrorState title="Wishlist gagal diperbarui" error={toggleWishlist.error} />
          )}

          {added && (
            <InlineNote tone="good">
              Produk sudah ditambahkan ke keranjang.{' '}
              <Link to="/keranjang" className="font-semibold underline">
                Buka keranjang
              </Link>
            </InlineNote>
          )}
          {addToCart.isError && (
            <ErrorState title="Gagal menambah ke keranjang" error={addToCart.error} />
          )}

          {product.description && (
            <div className="border-t border-line pt-4">
              <h2 className="text-base font-bold text-ink">Deskripsi produk</h2>
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-ink-soft">
                {product.description}
              </p>
            </div>
          )}

          <div className="border-t border-line pt-4">
            <h2 className="mb-2 text-base font-bold text-ink">Ketersediaan cabang</h2>
            <BranchList slug={slug} />
          </div>
        </div>
      </div>

      <section aria-labelledby="reviews-heading" className="border-t border-line pt-8">
        <h2 id="reviews-heading" className="mb-4 text-xl font-bold text-ink">
          Ulasan pembeli
        </h2>
        <ReviewsSection productId={product.id} />
      </section>
    </div>
  );
}
