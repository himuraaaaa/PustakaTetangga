import { ArrowLeft } from 'lucide-react';
import { useState } from 'react';
import { getActiveLoanForCopy, getDaysDiff } from '../../engine/lendingEngine';
import { AppState, BookCopy, CopyCondition, CopyStatus } from '../../types/p2p';
import { CopyEditForm } from '../../components/copy-detail/CopyEditForm';
import { CopyLoanPanels } from '../../components/copy-detail/CopyLoanPanels';

export interface CopyDetailPageProps {
  state: AppState;
  copy: BookCopy;
  backendMode?: boolean;
  onBack: () => void;
  onSaveCopy: (copyId: string, updates: {
    condition: CopyCondition;
    status: CopyStatus;
    notes: string;
    coverUrl: string | null;
  }) => void;
  onRemoveCopy: (copyId: string) => void;
  onOpenLoanDetail: (loanId: string) => void;
  onApprove: (loanId: string) => void;
  onOpenReject: (loanId: string) => void;
  onConfirmHandover: (loanId: string) => void;
  onResolveExtension: (loanId: string, approve: boolean) => void;
  onReturn: (loanId: string) => void;
}

export function CopyDetailPage(props: CopyDetailPageProps) {
  const { state, copy, onBack, onSaveCopy, backendMode = false } = props;
  const book = state.books.find((item) => item.id === copy.book_id);
  const category = book
    ? state.categories.find((item) => item.id === book.category_id)
    : undefined;
  const activeLoan = getActiveLoanForCopy(state, copy.id);
  const waitlistEntries = state.waitlists.filter(
    (entry) => entry.copy_id === copy.id && !entry.notified_at
  );
  const copyLoans = state.loans.filter((loan) => loan.copy_id === copy.id);
  const closedLoans = copyLoans.filter((loan) =>
    ['returned', 'rejected', 'cancelled'].includes(loan.status)
  );
  const [condition, setCondition] = useState<CopyCondition>(copy.condition);
  const [status, setStatus] = useState<CopyStatus>(copy.status);
  const [notes, setNotes] = useState(copy.notes ?? '');
  const [coverUrl, setCoverUrl] = useState<string | null>(book?.cover_url ?? null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const isStatusLocked = Boolean(activeLoan) || copy.status === 'borrowed';
  const effectiveStatus = isStatusLocked ? copy.status : status;
  const isDirty =
    condition !== copy.condition ||
    effectiveStatus !== copy.status ||
    notes.trim() !== (copy.notes ?? '').trim() ||
    coverUrl !== (book?.cover_url ?? null);
  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    onSaveCopy(copy.id, { condition, status: effectiveStatus, notes, coverUrl });
  };
  const activeBorrower = activeLoan
    ? state.users.find((user) => user.id === activeLoan.borrower_id)
    : undefined;
  const activeDaysLate =
    activeLoan?.status === 'overdue' && activeLoan.due_date
      ? Math.max(1, getDaysDiff(state.simulated_now, activeLoan.due_date))
      : 0;

  return (
    <div className="space-y-5">
      <button type="button" onClick={onBack} className="inline-flex items-center gap-1.5 rounded-md border border-[#E6E4DD] bg-white px-3 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-[#FAF9F5] hover:text-zinc-900 transition-colors cursor-pointer">
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>Kembali ke Rak Buku Saya</span>
      </button>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <CopyEditForm
          backendMode={backendMode}
          book={book}
          category={category}
          copy={copy}
          activeLoan={activeLoan}
          condition={condition}
          setCondition={setCondition}
          status={status}
          setStatus={setStatus}
          effectiveStatus={effectiveStatus}
          isStatusLocked={isStatusLocked}
          notes={notes}
          setNotes={setNotes}
          coverUrl={coverUrl}
          setCoverUrl={setCoverUrl}
          hasAnyLoan={copyLoans.length > 0}
          confirmDelete={confirmDelete}
          setConfirmDelete={setConfirmDelete}
          isDirty={isDirty}
          onSubmit={handleSubmit}
          onRemoveCopy={() => props.onRemoveCopy(copy.id)}
        />
        <CopyLoanPanels
          state={state}
          copyId={copy.id}
          activeLoan={activeLoan}
          activeBorrower={activeBorrower}
          activeDaysLate={activeDaysLate}
          waitlistEntries={waitlistEntries}
          closedLoans={closedLoans}
          onOpenLoanDetail={props.onOpenLoanDetail}
          onApprove={props.onApprove}
          onOpenReject={props.onOpenReject}
          onConfirmHandover={props.onConfirmHandover}
          onResolveExtension={props.onResolveExtension}
          onReturn={props.onReturn}
        />
      </div>
    </div>
  );
}
