import { BookOpen } from 'lucide-react';
import { useEffect, useState } from 'react';
import { coverImageSource } from '../../features/api/coverImage';

interface BookCoverProps {
  title: string;
  author: string;
  coverUrl: string | null;
  accentHex?: string;
  size?: 'sm' | 'md' | 'lg';
}

export function BookCover({
  title,
  author,
  coverUrl,
  accentHex = '#1D4ED8',
  size = 'md',
}: BookCoverProps) {
  const [imageLoadFailed, setImageLoadFailed] = useState(false);
  const imageSource = coverImageSource(coverUrl);

  useEffect(() => {
    setImageLoadFailed(false);
  }, [coverUrl]);

  const sizeClasses = {
    sm: 'w-12 h-16 rounded-[2px]',
    md: 'w-20 h-[108px] rounded-[3px]',
    lg: 'w-28 h-[152px] rounded-[3px]',
  }[size];

  if (imageSource && !imageLoadFailed) {
    return (
      <div
        className={`${sizeClasses} relative shrink-0 overflow-hidden border border-zinc-900/10 bg-[#F5F4EF] shadow-[0_6px_16px_-6px_rgba(24,24,27,0.24)]`}
      >
        <img
          src={imageSource}
          alt={`Sampul buku ${title}`}
          referrerPolicy="no-referrer"
          onError={() => setImageLoadFailed(true)}
          className="h-full w-full object-cover"
        />
        {/* Subtle physical book spine highlight */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 w-[3px] bg-gradient-to-r from-black/15 to-transparent"
        />
      </div>
    );
  }

  return (
    <div
      className={`${sizeClasses} relative shrink-0 overflow-hidden border border-zinc-300/80 bg-[#FAF9F5] flex flex-col justify-between p-2.5 select-none shadow-[0_6px_16px_-6px_rgba(24,24,27,0.18)]`}
      style={{
        backgroundImage: `linear-gradient(150deg, ${accentHex}12 0%, #FAF9F5 70%)`,
      }}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 w-[3px]"
        style={{ backgroundColor: accentHex }}
      />
      <div className="flex items-center justify-between pl-1">
        <span
          className="inline-block h-1 w-5"
          style={{ backgroundColor: accentHex }}
        />
        <BookOpen className="h-3 w-3 text-zinc-400" />
      </div>
      {size !== 'sm' ? (
        <div className="space-y-1 pl-1">
          <p className="font-display text-[11px] font-bold leading-tight text-zinc-900 line-clamp-3">
            {title}
          </p>
          <p className="text-[10px] text-zinc-500 truncate">{author}</p>
        </div>
      ) : (
        <div className="h-2" />
      )}
    </div>
  );
}
