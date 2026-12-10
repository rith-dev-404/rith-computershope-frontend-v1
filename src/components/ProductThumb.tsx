import { useEffect, useState } from 'react';
import { ImageIcon } from '@/components/Icons';
import { assetUrl } from '@/lib/asset';
import { cn } from '@/lib/cn';

interface ProductThumbProps {
  src?: string | null;
  alt: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

/** Product image with a graceful branded placeholder when the path is empty or broken. */
export function ProductThumb({ src, alt, size = 'md', className }: ProductThumbProps) {
  const url = assetUrl(src);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [url]);

  return (
    <span className={cn('thumb', `thumb--${size}`, className)} aria-hidden="true">
      {url && !failed ? (
        <img src={url} alt={alt} loading="lazy" onError={() => setFailed(true)} />
      ) : (
        <ImageIcon size={size === 'lg' ? 26 : 18} />
      )}
    </span>
  );
}
