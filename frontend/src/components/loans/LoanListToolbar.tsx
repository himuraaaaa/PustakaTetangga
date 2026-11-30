import { ArrowUpRight, Search, X } from 'lucide-react';
import { LoanPerspective, StatusFilter } from './loanTypes';
import { STATUS_TABS } from './loanUtils';

interface LoanListToolbarProps {
  perspective: LoanPerspective;
  activeUserLoanCount: number;
  activeUserLoanLimit: number;
  activeUserTier: string;
  pendingActionCount: number;
  totalLoanCount: number;
  searchQuery: string;
  statusFilter: StatusFilter;
  statusCounts: Record<StatusFilter, number>;
  onSearchChange: (value: string) => void;
  onStatusChange: (value: StatusFilter) => void;
  onNavigateCatalog?: () => void;
}

export function LoanListToolbar({
  perspective,
  activeUserLoanCount,
  activeUserLoanLimit,
  activeUserTier,
  pendingActionCount,
  totalLoanCount,
  searchQuery,
  statusFilter,
  statusCounts,
  onSearchChange,
  onStatusChange,
  onNavigateCatalog,
}: LoanListToolbarProps) {
  const isOwnerView = perspective === 'owner';
  return (
    <div className="rounded-lg border border-[#E6E4DD] bg-white p-3.5 sm:px-4 sm:py-3">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          {isOwnerView ? (
            <>
              <h2 className="font-display text-sm sm:text-base font-bold text-zinc-900">Transaksi Dipinjamkan</h2>
              {pendingActionCount > 0 ? (
                <span className="inline-flex items-center rounded-md border border-orange-200 bg-orange-50 px-2 py-0.5 text-[11px] font-semibold text-[#E85D2A] tabular-nums">
                  {pendingActionCount} perlu tindakan
                </span>
              ) : (
                <span className="text-xs text-zinc-500 tabular-nums">{totalLoanCount} transaksi</span>
              )}
            </>
          ) : (
            <>
              <span className="text-xs text-zinc-500 tabular-nums">
                Kuota pinjam aktif:{' '}
                <strong className="font-semibold text-zinc-900">
                  {activeUserLoanCount}/{activeUserLoanLimit}
                </strong>
              </span>
              <span className="text-[11px] text-zinc-400">Tier {activeUserTier}</span>
              {pendingActionCount > 0 && (
                <span className="inline-flex items-center rounded-md border border-blue-200 bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-[#1D4ED8] tabular-nums">
                  {pendingActionCount} siap konfirmasi terima
                </span>
              )}
            </>
          )}
        </div>
        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
          <div className="relative flex-1 sm:w-56">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(event) => onSearchChange(event.target.value)}
              placeholder={isOwnerView ? 'Cari buku atau peminjam...' : 'Cari buku atau pemilik...'}
              className="w-full rounded-md border border-zinc-300 bg-white pl-8 pr-8 py-1.5 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-[#1D4ED8] focus:outline-none"
            />
            {searchQuery && (
              <button type="button" onClick={() => onSearchChange('')} aria-label="Hapus pencarian" className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-zinc-400 hover:text-zinc-700 cursor-pointer">
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
          <select
            value={statusFilter}
            onChange={(event) => onStatusChange(event.target.value as StatusFilter)}
            aria-label={isOwnerView ? 'Saring status buku dipinjamkan' : 'Saring status peminjaman'}
            className="rounded-md border border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium text-zinc-800 focus:border-[#1D4ED8] focus:outline-none cursor-pointer tabular-nums"
          >
            {STATUS_TABS.map((tab) => (
              <option key={tab.id} value={tab.id}>
                {tab.id === 'all' ? 'Semua Status' : tab.label} ({statusCounts[tab.id]})
              </option>
            ))}
          </select>
          {perspective === 'borrower' && onNavigateCatalog && (
            <button type="button" onClick={onNavigateCatalog} className="inline-flex items-center justify-center gap-1.5 rounded-md bg-[#1D4ED8] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer">
              <span>Cari Buku</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
