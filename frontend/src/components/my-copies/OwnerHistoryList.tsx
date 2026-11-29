import { BookCover } from '../BookCover';
import { LoanStatusBadge } from '../LoanStatusBadge';
import { AppState, Loan } from '../../types/p2p';
import { getLoanBottomNote } from '../LoanTransactionsSection';

interface Props {
  state: AppState;
  loans: Loan[];
  searchQuery: string;
  onOpenLoanDetail: (loanId: string) => void;
}

export function OwnerHistoryList({ state, loans, searchQuery, onOpenLoanDetail }: Props) {
  if (loans.length === 0) return (
    <div className="rounded-lg border border-[#E6E4DD] bg-white py-12 px-6 text-center space-y-2">
      <p className="font-display text-sm font-bold text-zinc-900">{searchQuery ? 'Tidak ada riwayat yang cocok' : 'Belum ada riwayat peminjaman selesai'}</p>
      <p className="text-xs text-zinc-500">Transaksi buku yang sudah dikembalikan, ditolak, atau dibatalkan akan tersimpan di sini.</p>
    </div>
  );
  return <div className="space-y-3">{loans.map((loan) => {
    const copy = state.book_copies.find((item) => item.id === loan.copy_id);
    const book = copy ? state.books.find((item) => item.id === copy.book_id) : undefined;
    const borrower = state.users.find((user) => user.id === loan.borrower_id);
    return <article key={loan.id} onClick={() => onOpenLoanDetail(loan.id)} className="rounded-lg border border-[#E6E4DD] bg-white overflow-hidden hover:border-zinc-400 cursor-pointer">
      <div className="px-4 py-3.5 flex items-start gap-3.5 min-w-0">
        {book && <BookCover title={book.title} author={book.author} coverUrl={book.cover_url} accentHex={book.accent_hex} size="sm" />}
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2"><h3 className="font-display text-sm font-bold text-zinc-900 truncate">{book?.title ?? 'Buku'}</h3><LoanStatusBadge status={loan.status} /></div>
          <p className="mt-0.5 text-xs text-zinc-500 truncate">Peminjam: {borrower?.name ?? '—'}{borrower?.city ? ` · ${borrower.city}` : ''}</p>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2"><span className={`text-xs ${loan.status === 'rejected' ? 'text-rose-700' : 'text-zinc-500'}`}>{getLoanBottomNote(loan, 'owner', 0)}</span><span className="text-xs font-medium text-[#1D4ED8]">Lihat Detail →</span></div>
        </div>
      </div>
    </article>;
  })}</div>;
}
