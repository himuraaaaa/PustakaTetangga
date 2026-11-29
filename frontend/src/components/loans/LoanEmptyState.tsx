import { BookOpenCheck } from 'lucide-react';
import { LoanPerspective, StatusFilter } from './loanTypes';

interface LoanEmptyStateProps {
  perspective: LoanPerspective;
  searchQuery: string;
  statusFilter: StatusFilter;
  onClearFilters: () => void;
  onNavigateCatalog?: () => void;
}

export function LoanEmptyState({
  perspective,
  searchQuery,
  statusFilter,
  onClearFilters,
  onNavigateCatalog,
}: LoanEmptyStateProps) {
  const isOwnerView = perspective === 'owner';
  const hasActiveFilters = !!searchQuery || statusFilter !== 'all';
  return (
    <div className="rounded-lg border border-[#E6E4DD] bg-white py-12 px-6 text-center space-y-2.5">
      <BookOpenCheck className="mx-auto h-8 w-8 text-zinc-300" />
      <p className="font-display text-sm font-bold text-zinc-900">
        {hasActiveFilters
          ? 'Tidak ada transaksi yang cocok'
          : isOwnerView
            ? 'Belum ada buku yang sedang dipinjamkan'
            : 'Belum ada buku yang kamu pinjam'}
      </p>
      <p className="text-xs text-zinc-500 max-w-md mx-auto">
        {hasActiveFilters
          ? 'Coba ubah kata kunci pencarian atau pilih status lain.'
          : isOwnerView
            ? 'Saat pembaca lain mengajukan pinjam buku dari rakmu, permintaannya akan muncul di sini.'
            : 'Temukan buku menarik di katalog dan ajukan pinjaman langsung ke pemiliknya.'}
      </p>
      {hasActiveFilters && (
        <button type="button" onClick={onClearFilters} className="inline-flex items-center gap-1.5 rounded-md bg-zinc-900 px-4 py-2 text-xs font-semibold text-white hover:bg-zinc-800 transition-colors cursor-pointer">
          Tampilkan Semua
        </button>
      )}
      {!hasActiveFilters && !isOwnerView && onNavigateCatalog && (
        <button type="button" onClick={onNavigateCatalog} className="inline-flex items-center gap-1.5 rounded-md bg-zinc-900 px-4 py-2 text-xs font-semibold text-white hover:bg-zinc-800 transition-colors cursor-pointer">
          Jelajahi Katalog
        </button>
      )}
    </div>
  );
}
