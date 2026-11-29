import { MapPin } from 'lucide-react';
import type { Book } from '../../types/p2p';
import { BookCover } from '../BookCover';

export function CatalogBookCard({ book, availableCount, copyCount, cities, onOpen }: {
  book: Book; availableCount: number; copyCount: number; cities: string[]; onOpen: () => void;
}) {
  return <article onClick={onOpen} className="group flex flex-col justify-between rounded-lg border border-[#E6E4DD] bg-white p-4 transition-colors hover:border-zinc-400 cursor-pointer">
    <div className="flex items-start gap-4">
      <BookCover title={book.title} author={book.author} coverUrl={book.cover_url} accentHex={book.accent_hex} size="md" />
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-display text-[15px] font-bold text-zinc-900 leading-snug line-clamp-2 min-h-[2.6rem] group-hover:text-[#1D4ED8] transition-colors">{book.title}</h3>
          <span className={`shrink-0 rounded-md border px-2 py-0.5 text-[11px] font-semibold tabular-nums whitespace-nowrap ${availableCount > 0 ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : copyCount > 0 ? 'border-amber-200 bg-amber-50 text-amber-800' : 'border-zinc-200 bg-zinc-100 text-zinc-500'}`}>
            {availableCount > 0 ? `Tersedia (${availableCount})` : copyCount > 0 ? 'Dipinjam' : 'Kosong'}
          </span>
        </div>
        <p className="mt-1 text-xs font-medium text-zinc-600 truncate">{book.author}</p>
      </div>
    </div>
    <div className="mt-3.5 pt-2.5 border-t border-[#F0EFE9] flex items-center justify-between gap-3">
      <p className="text-xs text-zinc-500 flex items-center gap-1.5 min-w-0 truncate">
        <MapPin className="h-3.5 w-3.5 text-zinc-400 shrink-0" />
        <span className="truncate">{cities.length ? cities.join(', ') : 'Belum ada pemilik'}</span>
      </p>
      <button type="button" onClick={(event) => { event.stopPropagation(); onOpen(); }}
        className="rounded-md bg-zinc-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer">Detail</button>
    </div>
  </article>;
}
