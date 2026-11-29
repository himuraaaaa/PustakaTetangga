import { X } from 'lucide-react';
import { LENDING_CONFIG, getDaysDiff } from '../../engine/lendingEngine';
import { AppState, Loan } from '../../types/p2p';
import { formatDateId } from '../../utils/format';
import { LoanActivityTimeline } from '../../components/loan-detail/LoanActivityTimeline';
import { LoanDetailActions } from '../../components/loan-detail/LoanDetailActions';
import { LoanStatusPanels } from '../../components/loan-detail/LoanStatusPanels';
import { BookCover } from '../../components/BookCover';
import { LoanStateProgress, LoanStatusBadge } from '../../components/LoanStatusBadge';

interface LoanDetailDrawerProps {
  loan: Loan | null;
  state: AppState;
  onClose: () => void;
  onApprove: (loanId: string) => void;
  onOpenReject: (loanId: string) => void;
  onCancel: (loanId: string) => void;
  onConfirmHandover: (loanId: string) => void;
  onRequestExtension: (loanId: string) => void;
  onResolveExtension: (loanId: string, approve: boolean) => void;
  onReturn: (loanId: string) => void;
}

export function LoanDetailDrawer({
  loan,
  state,
  onClose,
  onApprove,
  onOpenReject,
  onCancel,
  onConfirmHandover,
  onRequestExtension,
  onResolveExtension,
  onReturn,
}: LoanDetailDrawerProps) {
  if (!loan) return null;

  const copy = state.book_copies.find((item) => item.id === loan.copy_id);
  const book = copy ? state.books.find((item) => item.id === copy.book_id) : undefined;
  const owner = copy ? state.users.find((item) => item.id === copy.owner_id) : undefined;
  const borrower = state.users.find((item) => item.id === loan.borrower_id);
  const isOwner = owner?.id === state.active_user_id;
  const isBorrower = borrower?.id === state.active_user_id;
  const events = state.loan_events
    .filter((event) => event.loan_id === loan.id)
    .sort((a, b) => a.created_at.localeCompare(b.created_at));
  const daysLate =
    loan.status === 'overdue' && loan.due_date
      ? Math.max(1, getDaysDiff(state.simulated_now, loan.due_date))
      : 0;
  const suggestedCompensation =
    daysLate * LENDING_CONFIG.SUGGESTED_COMPENSATION_PER_DAY_IDR;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-zinc-950/35">
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />
      <aside className="relative z-10 flex h-full w-full max-w-xl flex-col bg-white border-l border-[#E6E4DD] shadow-2xl">
        <div className="flex items-center justify-between gap-4 border-b border-[#E6E4DD] px-6 py-4">
          <div className="min-w-0">
            <h2 className="font-display text-lg font-bold text-zinc-900 truncate">
              Detail & Riwayat Peminjaman
            </h2>
            <p className="text-xs text-zinc-500 truncate">
              Pantau langkah selanjutnya dan catatan pertemuan
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-zinc-200 p-2 text-zinc-500 hover:bg-zinc-50 hover:text-zinc-900 transition-colors cursor-pointer"
            aria-label="Tutup detail peminjaman"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          <div className="flex items-start gap-4">
            {book && (
              <BookCover
                title={book.title}
                author={book.author}
                coverUrl={book.cover_url}
                accentHex={book.accent_hex}
                size="md"
              />
            )}
            <div className="min-w-0 flex-1 space-y-2">
              <LoanStatusBadge status={loan.status} />
              <div>
                <h3 className="font-display text-base font-bold text-zinc-900">
                  {book?.title ?? 'Judul Buku'}
                </h3>
                <p className="text-xs text-zinc-500">
                  {book?.author} · Kondisi {copy?.condition}
                </p>
              </div>
              <LoanStateProgress loan={loan} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4 border-y border-[#E6E4DD] py-4 text-sm">
            <div>
              <p className="text-xs text-zinc-500">Pemilik Buku</p>
              <p className="font-semibold text-zinc-900">{owner?.name ?? '—'}</p>
              <p className="text-xs text-zinc-500 tabular-nums">
                {owner?.city} · Skor {owner?.reputation_score}
              </p>
            </div>
            <div>
              <p className="text-xs text-zinc-500">Peminjam</p>
              <p className="font-semibold text-zinc-900">{borrower?.name ?? '—'}</p>
              <p className="text-xs text-zinc-500 tabular-nums">
                {borrower?.city} · Skor {borrower?.reputation_score}
              </p>
            </div>
            <div>
              <p className="text-xs text-zinc-500">Lama Pinjam</p>
              <p className="font-mono text-xs font-medium text-zinc-900 tabular-nums">
                {loan.duration_days} hari · Perpanjangan {loan.extended_count}/1 kali
              </p>
            </div>
            <div>
              <p className="text-xs text-zinc-500">Batas Pengembalian</p>
              <p
                className={`font-mono text-xs font-semibold tabular-nums ${
                  loan.status === 'overdue' ? 'text-red-700' : 'text-zinc-900'
                }`}
              >
                {formatDateId(loan.due_date)}
              </p>
            </div>
          </div>
          <LoanStatusPanels
            loan={loan}
            daysLate={daysLate}
            suggestedCompensation={suggestedCompensation}
          />
          <LoanDetailActions
            loan={loan}
            isOwner={isOwner}
            isBorrower={isBorrower}
            onApprove={onApprove}
            onOpenReject={onOpenReject}
            onCancel={onCancel}
            onConfirmHandover={onConfirmHandover}
            onRequestExtension={onRequestExtension}
            onResolveExtension={onResolveExtension}
            onReturn={onReturn}
          />
          <LoanActivityTimeline events={events} users={state.users} />
        </div>
      </aside>
    </div>
  );
}
