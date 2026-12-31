import { useEffect, useState } from 'react';

interface ProductImageProps {
  src?: string | null;
  alt: string;
  className?: string;
  imageClassName?: string;
}

export function ProductImage({ src, alt, className = '', imageClassName = '' }: ProductImageProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return (
      <div
        role="img"
        aria-label={`${alt}. Foto produk belum tersedia.`}
        className={`flex items-center justify-center bg-sunken text-center text-xs font-medium text-muted ${className}`}
      >
        Foto belum tersedia
      </div>
    );
  }

  return (
    <div className={`overflow-hidden bg-sunken ${className}`}>
      <img
        src={src}
        alt={alt}
        loading="lazy"
        onError={() => setFailed(true)}
        className={`h-full w-full object-cover ${imageClassName}`}
      />
    </div>
  );
}
