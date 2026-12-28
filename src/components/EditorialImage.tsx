import { useState } from 'react';
import { BookOpen } from 'lucide-react';

interface EditorialImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackTitle: string;
}

export function EditorialImage({ src, alt, className = '', fallbackTitle }: EditorialImageProps) {
  const [failed, setFailed] = useState(false);

  return (
    <div className={`relative overflow-hidden bg-[#E7ECE9] ${className}`}>
      {!failed ? (
        <img
          src={src}
          alt={alt}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setFailed(true)}
          className="editorial-photo h-full w-full object-cover"
        />
      ) : null}
      <div
        className={`editorial-photo-fallback absolute inset-0 items-center justify-center bg-gradient-to-br from-[#ECFDF5] via-[#EEF2F0] to-[#E2E8F0] p-6 text-center ${
          failed ? 'flex' : 'hidden'
        }`}
      >
        <div className="max-w-xs space-y-2">
          <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-lg border border-[#CBD5E1] bg-white text-[#047857]">
            <BookOpen className="h-5 w-5" />
          </div>
          <p className="font-display text-sm font-semibold text-[#0F172A]">{fallbackTitle}</p>
          <p className="text-xs text-[#64748B]">Low-data mode active</p>
        </div>
      </div>
    </div>
  );
}
