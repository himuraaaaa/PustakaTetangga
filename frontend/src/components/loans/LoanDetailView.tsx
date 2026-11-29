import { ArrowLeft } from 'lucide-react';
import { LENDING_CONFIG, getDaysDiff } from '../../engine/lendingEngine';
import { LoanDetailViewProps } from './loanTypes';
import { LoanDetailActions } from './LoanDetailActions';
import { LoanDetailNotices } from './LoanDetailNotices';
import { LoanDetailSummary } from './LoanDetailSummary';
import { LoanHistoryPanel } from './LoanHistoryPanel';

export function LoanDetailView({
  state,
  loan,
  perspective,
  backLabel,
  onBack,
  onConfirmHandover,
  onCancel,
  onRequestExtension,
  onApprove,
  onOpenReject,
  onResolveExtension,
  onReturn,
}: LoanDetailViewProps) {
  const activeCopy = state.book_copies.find((copy) => copy.id === loan.copy_id);
  const relatedBook = activeCopy
    ? state.books.find((candidateBook) => candidateBook.id === activeCopy.book_id)
    : undefined;
  const bookOwner = activeCopy
    ? state.users.find((user) => user.id === activeCopy.owner_id)
    : undefined;
  const loanBorrower = state.users.find((user) => user.id === loan.borrower_id);
  const lateDays =
    loan.status === 'overdue' && loan.due_date
      ? Math.max(1, getDaysDiff(state.simulated_now, loan.due_date))
      : 0;
  const suggestedCompensation =
    lateDays * LENDING_CONFIG.SUGGESTED_COMPENSATION_PER_DAY_IDR;
  const loanEvents = state.loan_events
    .filter((event) => event.loan_id === loan.id)
    .sort((firstEvent, nextEvent) =>
      firstEvent.created_at.localeCompare(nextEvent.created_at)
    );

  return (
    <div className="space-y-5">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 rounded-md border border-[#E6E4DD] bg-white px-3 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-[#FAF9F5] hover:text-zinc-900 transition-colors cursor-pointer"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>{backLabel}</span>
      </button>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
        <div className="lg:col-span-2 space-y-4">
          <section className="rounded-lg border border-[#E6E4DD] bg-white p-5 space-y-4">
            <LoanDetailSummary
              loan={loan}
              copy={activeCopy}
              book={relatedBook}
              owner={bookOwner}
              borrower={loanBorrower}
            />
            <LoanDetailNotices
              loan={loan}
              daysLate={lateDays}
              suggestedCompensation={suggestedCompensation}
            />
            <LoanDetailActions
              loan={loan}
              perspective={perspective}
              onConfirmHandover={onConfirmHandover}
              onCancel={onCancel}
              onRequestExtension={onRequestExtension}
              onApprove={onApprove}
              onOpenReject={onOpenReject}
              onResolveExtension={onResolveExtension}
              onReturn={onReturn}
            />
          </section>
        </div>
        <LoanHistoryPanel events={loanEvents} />
      </div>
    </div>
  );
}
