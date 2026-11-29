import { BookPlus, Search, X } from 'lucide-react';
import { ShelfFilter } from './useMyCopiesData';

interface Props {
  totalCopies: number;
  counts: Record<ShelfFilter, number>;
  shelfFilter: ShelfFilter;
  setShelfFilter: (filter: ShelfFilter) => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  onNavigateAddCopy: () => void;
}

export function MyCopiesToolbar(props: Props) {
  const { totalCopies, counts, shelfFilter, setShelfFilter, searchQuery,
    setSearchQuery, onNavigateAddCopy } = props;
  const filterOptions: { id: ShelfFilter; label: string }[] = [
    { id: 'all', label: 'Semua Buku' }, { id: 'action', label: 'Butuh Tindakan' },
    { id: 'active_loan', label: 'Dipinjam' }, { id: 'available', label: 'Tersedia' },
    { id: 'history', label: 'Riwayat Selesai' },
  ];
  return (
    <div className="rounded-lg border border-[#E6E4DD] bg-white p-3.5 sm:px-4 sm:py-3">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="text-xs text-zinc-500 tabular-nums">Koleksi saya: <strong className="font-semibold text-zinc-900">{totalCopies} buku</strong></span>
          {counts.action > 0 && <button type="button" onClick={() => setShelfFilter(shelfFilter === 'action' ? 'all' : 'action')} className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold cursor-pointer ${shelfFilter === 'action' ? 'border-[#E85D2A] bg-[#E85D2A] text-white' : 'border-orange-200 bg-orange-50 text-[#E85D2A]'}`}>{counts.action} perlu tindakan</button>}
        </div>
        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
          <div className="relative flex-1 sm:w-52">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
            <input type="text" value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} placeholder="Cari buku atau peminjam..." className="w-full rounded-md border border-zinc-300 bg-white pl-8 pr-8 py-1.5 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-[#1D4ED8] focus:outline-none" />
            {searchQuery && <button type="button" onClick={() => setSearchQuery('')} aria-label="Hapus pencarian" className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-zinc-400 hover:text-zinc-700 cursor-pointer"><X className="h-3.5 w-3.5" /></button>}
          </div>
          <select value={shelfFilter} onChange={(event) => setShelfFilter(event.target.value as ShelfFilter)} aria-label="Saring koleksi dan peminjaman" className="rounded-md border border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium text-zinc-800 cursor-pointer">
            {filterOptions.map((option) => <option key={option.id} value={option.id}>{option.label} ({counts[option.id]})</option>)}
          </select>
          <button type="button" data-tour="my-copies-form" onClick={onNavigateAddCopy} className="inline-flex items-center justify-center gap-1.5 rounded-md bg-[#1D4ED8] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-800 cursor-pointer whitespace-nowrap shrink-0"><BookPlus className="h-3.5 w-3.5" /><span>Tambah Koleksi</span></button>
        </div>
      </div>
    </div>
  );
}
