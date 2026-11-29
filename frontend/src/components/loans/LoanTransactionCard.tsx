import { LENDING_CONFIG, getDaysDiff } from '../../engine/lendingEngine';
import { AppState, Loan } from '../../types/p2p';
import { formatDateId } from '../../utils/format';
import { BookCover } from '../BookCover';
import { LoanStatusBadge } from '../LoanStatusBadge';
import { LoanPerspective } from './loanTypes';
import { getLoanBottomNote } from './loanUtils';
import { OwnerLoanActions } from './OwnerLoanActions';
import { ConfirmActionButton } from './ConfirmActionButton';

interface LoanTransactionCardProps {
  state: AppState;
  loan: Loan;
  perspective: LoanPerspective;
  onSelect: (loanId: string) => void;
  onConfirmHandover: (loanId: string) => void;
  onCancel?: (loanId: string) => void;
  onRequestExtension?: (loanId: string) => void;
  onApprove?: (loanId: string) => void;
  onOpenReject?: (loanId: string) => void;
  onResolveExtension?: (loanId: string, approve: boolean) => void;
  onReturn?: (loanId: string) => void;
}

export function LoanTransactionCard({
  state,
  loan,
  perspective,
  onSelect,
  onConfirmHandover,
  onCancel,
  onRequestExtension,
  onApprove,
  onOpenReject,
  onResolveExtension,
  onReturn,
}: LoanTransactionCardProps) {
  const isOwnerView = perspective === 'owner';
  const bookCopy = state.book_copies.find((candidateCopy) => candidateCopy.id === loan.copy_id);
  const catalogBook = bookCopy
    ? state.books.find((candidateBook) => candidateBook.id === bookCopy.book_id)
    : undefined;
  const ownerUser = bookCopy
    ? state.users.find((candidateUser) => candidateUser.id === bookCopy.owner_id)
    : undefined;
  const borrowerUser = state.users.find((candidateUser) => candidateUser.id === loan.borrower_id);
  const partnerUser = isOwnerView ? borrowerUser : ownerUser;
  const partnerDisplayName = partnerUser?.name ?? (isOwnerView ? 'Peminjam' : 'Pemilik');
  const lateDays =
    loan.status === 'overdue' && loan.due_date
      ? Math.max(1, getDaysDiff(state.simulated_now, loan.due_date))
      : 0;
  const bottomNote = getLoanBottomNote(loan, perspective, lateDays);
  const borrowerCanConfirm =
    perspective === 'borrower' &&
    loan.status === 'approved' &&
    !loan.borrower_confirmed_at;

  return (
    <article
      onClick={() => onSelect(loan.id)}
      className="rounded-lg border border-[#E6E4DD] bg-white overflow-hidden transition-colors hover:border-zinc-400 cursor-pointer"
    >
      <div className="px-4 py-3.5 flex items-start gap-3.5 min-w-0">
        {catalogBook && (
          <BookCover title={catalogBook.title} author={catalogBook.author} coverUrl={catalogBook.cover_url} accentHex={catalogBook.accent_hex} size="sm" />
        )}
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-display text-sm font-bold text-zinc-900 truncate">{catalogBook?.title ?? 'Buku'}</h3>
            <LoanStatusBadge status={loan.status} />
          </div>
          <p className="mt-0.5 text-xs text-zinc-500 truncate">
            {catalogBook?.author ?? 'Penulis'} · Kondisi {bookCopy?.condition ?? 'Baik'}
            {partnerUser?.city ? ` · ${partnerUser.city}` : ''}
          </p>
          <p className="mt-1.5 text-xs text-zinc-600 tabular-nums truncate">
            <span className="font-medium text-zinc-800">
              {isOwnerView ? `Peminjam: ${partnerDisplayName}` : `Pemilik: ${partnerDisplayName}`}
            </span>
            <span className="text-zinc-300 mx-1.5" aria-hidden="true">·</span>
            <span className="text-zinc-400">{formatDateId(loan.requested_at)}</span>
          </p>
        </div>
      </div>
      <div className="border-t border-[#F0EFE9] px-4 py-2.5 flex flex-wrap items-center justify-between gap-2.5 bg-white">
        <span className={`text-xs tabular-nums ${loan.status === 'overdue' ? 'font-semibold text-red-700' : loan.status === 'rejected' ? 'text-rose-700' : 'text-zinc-500'}`}>
          {bottomNote}
        </span>
        <div onClick={(event) => event.stopPropagation()} className="flex flex-wrap items-center gap-2 ml-auto shrink-0">
          {isOwnerView && (
            <OwnerLoanActions
              loan={loan}
              onApprove={onApprove}
              onOpenReject={onOpenReject}
              onConfirmHandover={onConfirmHandover}
              onResolveExtension={onResolveExtension}
              onReturn={onReturn}
            />
          )}
          {loan.status === 'requested' && perspective === 'borrower' && onCancel && (
            <ConfirmActionButton
              title="Batalkan pengajuan pinjaman?"
              description="Pengajuan ini akan dibatalkan dan tidak bisa dilanjutkan kembali."
              confirmLabel="Ya, batalkan"
              confirmTone="danger"
              className="rounded-md border border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50 cursor-pointer whitespace-nowrap"
              onConfirm={() => onCancel(loan.id)}
            >
              Batalkan
            </ConfirmActionButton>
          )}
          {borrowerCanConfirm && (
            <ConfirmActionButton
              title="Konfirmasi penerimaan buku"
              description="Lanjutkan hanya jika buku sudah benar-benar diterima. Pinjaman dimulai setelah pemilik dan peminjam sama-sama mengonfirmasi serah-terima."
              confirmLabel="Ya, saya sudah menerima"
              confirmTone="success"
              className="rounded-md bg-emerald-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 cursor-pointer whitespace-nowrap"
              onConfirm={() => onConfirmHandover(loan.id)}
            >
              Terima Buku
            </ConfirmActionButton>
          )}
          {loan.status === 'handed_over' &&
            perspective === 'borrower' &&
            loan.extended_count < LENDING_CONFIG.MAX_EXTENSIONS &&
            !loan.extension_requested &&
            onRequestExtension && (
              <button type="button" onClick={() => onRequestExtension(loan.id)} className="rounded-md border border-blue-300 bg-white px-3 py-1.5 text-xs font-semibold text-[#1D4ED8] hover:bg-blue-50 cursor-pointer whitespace-nowrap">Minta +7 Hari</button>
            )}
          <button type="button" onClick={() => onSelect(loan.id)} className="rounded-md border border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50 cursor-pointer whitespace-nowrap">Detail</button>
        </div>
      </div>
    </article>
  );
}
