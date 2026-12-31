import { Link } from 'react-router-dom';
import type { Product } from '../types/api';
import { discountPercent, formatCurrency } from '../lib/format';
import { ProductImage } from './ProductImage';

export function productImageList(product: Pick<Product, 'images'>): string[] {
  if (!Array.isArray(product.images)) return [];
  return product.images.filter((item): item is string => typeof item === 'string' && item.trim() !== '');
}

export function stockLabel(stock: number): { text: string; tone: 'good' | 'warn' | 'bad' } {
  if (stock <= 0) return { text: 'Stok habis', tone: 'bad' };
  if (stock <= 5) return { text: `Sisa ${stock}`, tone: 'warn' };
  return { text: 'Tersedia', tone: 'good' };
}

const STOCK_CLASS = {
  good: 'text-good',
  warn: 'text-warn',
  bad: 'text-bad',
} as const;

export function ProductCard({ product }: { product: Product }) {
  const images = productImageList(product);
  const discount = discountPercent(product.basePrice, product.compareAtPrice);
  const stock = stockLabel(Number(product.stock ?? 0));

  return (
    <Link
      to={`/produk/${encodeURIComponent(product.slug)}`}
      className="group flex h-full flex-col overflow-hidden rounded-card border border-line bg-surface no-underline transition-colors hover:border-accent"
    >
      <div className="relative">
        <ProductImage
          src={images[0] ?? null}
          alt={product.title}
          className="aspect-square w-full"
          imageClassName="transition-transform duration-300 group-hover:scale-[1.03]"
        />
        {discount !== null && (
          <span className="absolute left-3 top-3 rounded-full bg-sale px-2.5 py-1 text-xs font-bold text-white">
            Hemat {discount}%
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <h3 className="line-clamp-2 text-sm font-semibold text-ink group-hover:text-accent">
          {product.title}
        </h3>
        <div className="mt-auto flex flex-wrap items-baseline gap-2">
          <span className="tabular text-base font-bold text-ink">
            {formatCurrency(product.basePrice)}
          </span>
          {discount !== null && (
            <span className="tabular text-xs text-muted line-through">
              {formatCurrency(product.compareAtPrice)}
            </span>
          )}
        </div>
        <span className={`text-xs font-medium ${STOCK_CLASS[stock.tone]}`}>{stock.text}</span>
      </div>
    </Link>
  );
}

export function ProductGrid({ products }: { products: Product[] }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {products.map((product) => (
        <ProductCard key={product.id} product={product} />
      ))}
    </div>
  );
}
