import type { Book, Category, CopyCondition } from '../../types/p2p';
import { BookCover } from '../BookCover';

interface AddCopyPreviewProps {
  title: string;
  author: string;
  synopsis: string;
  coverUrl: string | null;
  condition: CopyCondition;
  isbn: string;
  category?: Category;
  matchedBook?: Book;
  ownedSameBookCount: number;
  city: string;
}

export function AddCopyPreview({
  title,
  author,
  synopsis,
  coverUrl,
  condition,
  isbn,
  category,
  matchedBook,
  ownedSameBookCount,
  city,
}: AddCopyPreviewProps) {
  return (
    <aside className="lg:col-span-5 rounded-lg border border-[#E6E4DD] bg-[#FAF9F5] p-5 space-y-4">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
        Pratinjau Buku di Rak & Katalog
      </p>
      <div className="flex items-start gap-4">
        <BookCover
          title={title}
          author={author}
          coverUrl={coverUrl}
          accentHex={matchedBook?.accent_hex ?? '#1D4ED8'}
          size="md"
        />
        <div className="min-w-0 space-y-1">
          {category && (
            <span className="inline-block rounded border border-[#E6E4DD] bg-white px-2 py-0.5 text-[11px] font-medium text-zinc-600">
              {category.name}
            </span>
          )}
          <h3 className="font-display text-base font-bold text-zinc-900 break-words">{title}</h3>
          <p className="text-xs text-zinc-600 break-words">{author}</p>
          <p className="text-[11px] text-zinc-400">
            Kondisi: {condition}
            {(isbn.trim() || matchedBook?.isbn) && ` · ISBN ${isbn.trim() || matchedBook?.isbn}`}
          </p>
        </div>
      </div>
      <p className="text-xs text-zinc-600 leading-relaxed border-t border-[#E6E4DD] pt-3 whitespace-pre-line">
        {synopsis}
      </p>
      <div className="rounded-md border border-[#E6E4DD] bg-white px-3.5 py-2.5 text-xs text-zinc-600">
        {matchedBook ? (
          ownedSameBookCount > 0 ? (
            <span>
              Judul ini sudah ada di katalog & kamu sudah memiliki{' '}
              <strong className="text-zinc-900 tabular-nums">{ownedSameBookCount} salinan</strong>{' '}
              di rakmu.
            </span>
          ) : (
            <span>
              Judul cocok dengan katalog komunitas. Salinanmu akan langsung terhubung ke judul ini.
            </span>
          )
        ) : (
          <span>
            Judul baru akan langsung masuk ke katalog dan rakmu agar pembaca di{' '}
            <strong className="text-zinc-900">{city}</strong> bisa meminjamnya.
          </span>
        )}
      </div>
    </aside>
  );
}
