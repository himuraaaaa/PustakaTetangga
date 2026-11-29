import { RotateCcw } from 'lucide-react';
import type { AppState, Book } from '../../types/p2p';
import type { CatalogModel } from './catalogTypes';
import { CatalogBookCard } from './CatalogBookCard';

export function CatalogBookGrid({ state, model, onOpenBook }: {
  state: AppState; model: CatalogModel; onOpenBook: (book: Book) => void;
}) {
  return <div data-tour="catalog-shelf">
    {model.paginatedBooks.length === 0 ? <div className="py-14 text-center space-y-3 border-b border-[#E6E4DD]">
      <p className="font-display text-base font-bold text-zinc-900">Belum ketemu buku yang pas</p>
      <p className="text-sm text-zinc-500">Coba ganti kata kunci atau longgarkan pilihan kota dan kondisinya ya.</p>
      {model.hasAnyFilterOrSearch && <button type="button" onClick={model.resetAllFilters}
        className="inline-flex items-center gap-1.5 rounded-md border border-zinc-300 bg-white px-4 py-2 text-xs font-semibold text-zinc-800 hover:bg-zinc-50 cursor-pointer">
        <RotateCcw className="h-3.5 w-3.5" /><span>Tampilkan Semua Buku</span>
      </button>}
    </div> : <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {model.paginatedBooks.map((book) => {
        const copies = state.book_copies.filter((copy) => copy.book_id === book.id);
        const availableCount = copies.filter((copy) => copy.status === 'available').length;
        const cities = Array.from(new Set(copies.map((copy) => model.userById.get(copy.owner_id)?.city)
          .filter((city): city is string => Boolean(city))));
        return <CatalogBookCard key={book.id} book={book} availableCount={availableCount}
          copyCount={copies.length} cities={cities} onOpen={() => onOpenBook(book)} />;
      })}
    </div>}
  </div>;
}
