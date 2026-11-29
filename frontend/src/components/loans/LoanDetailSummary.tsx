import { Book, BookCopy, Loan, User } from '../../types/p2p';
import { formatDateId } from '../../utils/format';
import { BookCover } from '../BookCover';
import { LoanStateProgress, LoanStatusBadge } from '../LoanStatusBadge';

interface LoanDetailSummaryProps {
  loan: Loan;
  copy?: BookCopy;
  book?: Book;
  owner?: User;
  borrower?: User;
}

export function LoanDetailSummary({
  loan,
  copy,
  book,
  owner,
  borrower,
}: LoanDetailSummaryProps) {
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#F0EFE9]">
        <span className="text-xs text-zinc-500 tabular-nums">
          Diajukan {formatDateId(loan.requested_at)}
        </span>
        <LoanStatusBadge status={loan.status} />
      </div>
      <div className="flex items-start gap-4">
        {book && (
          <BookCover title={book.title} author={book.author} coverUrl={book.cover_url} accentHex={book.accent_hex} size="md" />
        )}
        <div className="min-w-0 flex-1 space-y-2">
          <div>
            <h2 className="font-display text-lg font-bold text-zinc-900">{book?.title ?? 'Buku'}</h2>
            <p className="text-xs text-zinc-500">
              {book?.author} · Kondisi {copy?.condition ?? 'Baik'}
            </p>
          </div>
          <LoanStateProgress loan={loan} />
        </div>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-3 border-t border-[#F0EFE9] text-xs">
        <div>
          <p className="text-zinc-500">Pemilik</p>
          <p className="font-semibold text-zinc-900 mt-0.5">{owner?.name ?? '—'}</p>
          <p className="text-zinc-400">{owner?.city}</p>
        </div>
        <div>
          <p className="text-zinc-500">Peminjam</p>
          <p className="font-semibold text-zinc-900 mt-0.5">{borrower?.name ?? '—'}</p>
          <p className="text-zinc-400 tabular-nums">Skor {borrower?.reputation_score ?? 100}</p>
        </div>
        <div>
          <p className="text-zinc-500">Lama Pinjam</p>
          <p className="font-semibold text-zinc-900 mt-0.5 tabular-nums">{loan.duration_days} hari</p>
          <p className="text-zinc-400 tabular-nums">Perpanjangan {loan.extended_count}/1</p>
        </div>
        <div>
          <p className="text-zinc-500">Batas Kembali</p>
          <p className={`font-semibold mt-0.5 tabular-nums ${loan.status === 'overdue' ? 'text-red-700' : 'text-zinc-900'}`}>
            {formatDateId(loan.due_date)}
          </p>
        </div>
      </div>
      {copy?.notes && (
        <div className="rounded-md bg-[#FAF9F5] border border-[#E6E4DD] px-3.5 py-2.5 text-xs text-zinc-600">
          <span className="font-semibold text-zinc-800">Catatan pemilik:</span>{' '}
          {copy.notes}
        </div>
      )}
    </>
  );
}
