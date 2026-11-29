import { useState } from 'react';
import { LoanDetailView } from './LoanDetailView';
import { LoanTransactionsList } from './LoanTransactionsList';
import { RejectLoanModal } from './RejectLoanModal';
import {
  LoanTransactionsSectionProps,
  StatusFilter,
} from './loanTypes';
import { useLoanTransactions } from './useLoanTransactions';

export function LoanTransactionsSection({
  state,
  perspective,
  onConfirmHandover,
  onCancel,
  onRequestExtension,
  onApprove,
  onReject,
  onResolveExtension,
  onReturn,
  onNavigateCatalog,
  onDetailModeChange,
}: LoanTransactionsSectionProps) {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedLoanId, setSelectedLoanId] = useState<string | null>(null);
  const [rejectTargetId, setRejectTargetId] = useState<string | null>(null);
  const {
    activeUserLoanCount,
    scopedLoans,
    statusCounts,
    pendingActionCount,
    filteredLoans,
    selectedLoan,
  } = useLoanTransactions({
    state,
    perspective,
    searchQuery,
    statusFilter,
    selectedLoanId,
  });

  const selectLoanDetail = (loanId: string | null) => {
    setSelectedLoanId(loanId);
    onDetailModeChange?.(loanId !== null);
    if (loanId !== null) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const submitRejection = (reason: string) => {
    if (rejectTargetId && onReject) onReject(rejectTargetId, reason);
    setRejectTargetId(null);
  };

  if (selectedLoan) {
    return (
      <>
        <LoanDetailView
          state={state}
          loan={selectedLoan}
          perspective={perspective}
          backLabel={
            perspective === 'owner'
              ? 'Kembali ke Rak Buku Saya'
              : 'Kembali ke Daftar Peminjaman'
          }
          onBack={() => selectLoanDetail(null)}
          onConfirmHandover={onConfirmHandover}
          onCancel={onCancel}
          onRequestExtension={onRequestExtension}
          onApprove={onApprove}
          onOpenReject={setRejectTargetId}
          onResolveExtension={onResolveExtension}
          onReturn={onReturn}
        />
        <RejectLoanModal
          isOpen={rejectTargetId !== null}
          onClose={() => setRejectTargetId(null)}
          onSubmit={submitRejection}
        />
      </>
    );
  }

  return (
    <>
      <LoanTransactionsList
        state={state}
        perspective={perspective}
        activeUserLoanCount={activeUserLoanCount}
        pendingActionCount={pendingActionCount}
        scopedLoanCount={scopedLoans.length}
        filteredLoans={filteredLoans}
        searchQuery={searchQuery}
        statusFilter={statusFilter}
        statusCounts={statusCounts}
        onSearchChange={setSearchQuery}
        onStatusChange={setStatusFilter}
        onClearFilters={() => {
          setSearchQuery('');
          setStatusFilter('all');
        }}
        onSelectLoan={selectLoanDetail}
        onConfirmHandover={onConfirmHandover}
        onCancel={onCancel}
        onRequestExtension={onRequestExtension}
        onApprove={onApprove}
        onOpenReject={setRejectTargetId}
        onResolveExtension={onResolveExtension}
        onReturn={onReturn}
        onNavigateCatalog={onNavigateCatalog}
      />
      <RejectLoanModal
        isOpen={rejectTargetId !== null}
        onClose={() => setRejectTargetId(null)}
        onSubmit={submitRejection}
      />
    </>
  );
}
