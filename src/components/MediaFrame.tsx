import { useState } from 'react';
import { Monitor, Server } from 'lucide-react';

interface MediaFrameProps {
  src: string;
  alt: string;
  fallbackTitle: string;
  variant: 'light' | 'dark';
  aspectClass?: string;
  className?: string;
}

export function MediaFrame({
  src,
  alt,
  fallbackTitle,
  variant,
  aspectClass = 'aspect-video',
  className = '',
}: MediaFrameProps) {
  const [hasError, setHasError] = useState(false);

  if (hasError) {
    return (
      <div
        className={`${aspectClass} ${className} flex flex-col items-center justify-center rounded-xl border p-6 text-center ${
          variant === 'dark'
            ? 'border-slate-800 bg-slate-900 text-slate-300'
            : 'border-slate-200 bg-slate-100 text-slate-600'
        }`}
      >
        {variant === 'dark' ? (
          <Server className="mb-3 h-8 w-8 text-sky-400" aria-hidden="true" />
        ) : (
          <Monitor className="mb-3 h-8 w-8 text-blue-700" aria-hidden="true" />
        )}
        <p className="text-sm font-medium">{fallbackTitle}</p>
      </div>
    );
  }

  return (
    <div
      className={`${aspectClass} ${className} overflow-hidden rounded-xl border ${
        variant === 'dark' ? 'border-slate-800 bg-slate-900' : 'border-slate-200 bg-slate-100'
      }`}
    >
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setHasError(true)}
        className="h-full w-full object-cover"
      />
    </div>
  );
}
