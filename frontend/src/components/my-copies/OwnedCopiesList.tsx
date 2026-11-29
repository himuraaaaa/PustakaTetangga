import { Settings2, Users } from 'lucide-react';
import { getDaysDiff } from '../../engine/lendingEngine';
import { AppState, CopyStatus } from '../../types/p2p';
import { formatDateId } from '../../utils/format';
import { BookCover } from '../BookCover';
import { LoanStatusBadge } from '../LoanStatusBadge';
import { getLoanBottomNote, OwnerLoanActions } from '../LoanTransactionsSection';
import { CopyWithLoan } from './useMyCopiesData';

interface Props {
  state: AppState;
  copies: CopyWithLoan[];
  onOpenCopyDetail: (copyId: string) => void;
  onOpenLoanDetail: (loanId: string) => void;
  onUpdateCopy: (copyId: string, updates: { status?: CopyStatus }) => void;
  onApprove: (loanId: string) => void;
  onOpenReject: (loanId: string) => void;
  onConfirmHandover: (loanId: string) => void;
  onResolveExtension: (loanId: string, approve: boolean) => void;
  onReturn: (loanId: string) => void;
}

export function OwnedCopiesList(props: Props) {
  const { state, copies, onOpenCopyDetail, onOpenLoanDetail, onUpdateCopy,
    onApprove, onOpenReject, onConfirmHandover, onResolveExtension, onReturn } = props;
  return <div className="space-y-3" data-tour="lent-loans-list">
    {copies.map(({ copy, activeLoan, needsAction }) => {
      const book = state.books.find((item) => item.id === copy.book_id);
      const waitlistEntries = state.waitlists.filter((entry) => entry.copy_id === copy.id && !entry.notified_at);
      const waitlistCount = state.waitlist_counts?.[copy.id] ?? waitlistEntries.length;
      const borrower = activeLoan ? state.users.find((user) => user.id === activeLoan.borrower_id) : undefined;
      const daysLate = activeLoan?.status === 'overdue' && activeLoan.due_date
        ? Math.max(1, getDaysDiff(state.simulated_now, activeLoan.due_date)) : 0;
      const statusLabels = { available: 'Bisa Dipinjam', borrowed: 'Sedang Dipinjam', unavailable: 'Disimpan Sementara' };
      const statusColors = { available: 'text-emerald-700', borrowed: 'text-amber-700', unavailable: 'text-zinc-500' };
      return <article key={copy.id} className={`rounded-lg border bg-white overflow-hidden ${needsAction ? 'border-orange-300' : 'border-[#E6E4DD]'}`}>
        <div onClick={() => onOpenCopyDetail(copy.id)} className="p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-4 cursor-pointer hover:bg-[#FAF9F5]/70">
          <div className="flex items-start gap-3.5 min-w-0">
            {book && <BookCover title={book.title} author={book.author} coverUrl={book.cover_url} accentHex={book.accent_hex} size="sm" />}
            <div className="min-w-0 space-y-1">
              <div>{activeLoan ? <LoanStatusBadge status={activeLoan.status} /> : <span className={`text-xs font-semibold ${statusColors[copy.status]}`}>{statusLabels[copy.status]}</span>}</div>
              <h3 className="font-display text-sm font-bold text-zinc-900">{book?.title ?? 'Buku'}</h3>
              <p className="text-xs text-zinc-500">{book?.author ?? 'Penulis'} · Kondisi {copy.condition}</p>
              {copy.notes && <p className="text-xs text-zinc-500">{copy.notes}</p>}
              {waitlistCount > 0 && <p className="text-xs text-[#1D4ED8] flex items-center gap-1 pt-0.5"><Users className="h-3.5 w-3.5 shrink-0" /><span>Daftar Tunggu ({waitlistCount}){state.waitlist_counts === undefined && waitlistEntries.length > 0 ? `: ${waitlistEntries.map((entry) => state.users.find((user) => user.id === entry.user_id)?.name).join(', ')}` : ''}</span></p>}
            </div>
          </div>
          <div onClick={(event) => event.stopPropagation()} className="flex flex-wrap items-center gap-2 self-start shrink-0">
            {!activeLoan && copy.status !== 'borrowed' && <button type="button" onClick={() => onUpdateCopy(copy.id, { status: copy.status === 'available' ? 'unavailable' : 'available' })} className="rounded-md border border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 cursor-pointer whitespace-nowrap">{copy.status === 'available' ? 'Simpan Sementara' : 'Buka untuk Dipinjam'}</button>}
            <button type="button" onClick={() => onOpenCopyDetail(copy.id)} className="inline-flex items-center gap-1.5 rounded-md border border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 cursor-pointer whitespace-nowrap"><Settings2 className="h-3.5 w-3.5 text-zinc-500" /><span>Kelola</span></button>
          </div>
        </div>
        {activeLoan && <div onClick={() => onOpenLoanDetail(activeLoan.id)} className={`border-t px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer ${needsAction ? 'border-orange-200/80 bg-orange-50/40' : 'border-[#E6E4DD] bg-[#FAF9F5]'}`}>
          <div className="min-w-0 space-y-0.5 text-xs">
            <p className="text-zinc-700 truncate"><strong className="text-zinc-900">Peminjam: {borrower?.name ?? '—'}</strong>{borrower?.city && ` · ${borrower.city}`} · Skor {borrower?.reputation_score ?? 100} · {formatDateId(activeLoan.requested_at)}</p>
            <p className={activeLoan.status === 'overdue' ? 'font-semibold text-red-700' : 'text-zinc-600'}>{getLoanBottomNote(activeLoan, 'owner', daysLate)}</p>
          </div>
          <div onClick={(event) => event.stopPropagation()} className="flex flex-wrap items-center gap-2 shrink-0">
            <OwnerLoanActions loan={activeLoan} onApprove={onApprove} onOpenReject={onOpenReject} onConfirmHandover={onConfirmHandover} onResolveExtension={onResolveExtension} onReturn={onReturn} />
            <button type="button" onClick={() => onOpenLoanDetail(activeLoan.id)} className="rounded-md border border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 cursor-pointer whitespace-nowrap">Detail</button>
          </div>
        </div>}
      </article>;
    })}
  </div>;
}
