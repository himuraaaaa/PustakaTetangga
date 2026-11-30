import { AppState, Loan } from '../../types/p2p';
import { getReputationTier } from '../../engine/lendingEngine';
import { LoanPerspective, StatusFilter } from './loanTypes';
import { LoanEmptyState } from './LoanEmptyState';
import { LoanListToolbar } from './LoanListToolbar';
import { LoanTransactionCard } from './LoanTransactionCard';

interface LoanTransactionsListProps {
  state: AppState;
  perspective: LoanPerspective;
  activeUserLoanCount: number;
  pendingActionCount: number;
  scopedLoanCount: number;
  filteredLoans: Loan[];
  searchQuery: string;
  statusFilter: StatusFilter;
  statusCounts: Record<StatusFilter, number>;
  onSearchChange: (value: string) => void;
  onStatusChange: (value: StatusFilter) => void;
  onClearFilters: () => void;
  onSelectLoan: (loanId: string) => void;
  onConfirmHandover: (loanId: string) => void;
  onCancel?: (loanId: string) => void;
  onRequestExtension?: (loanId: string) => void;
  onApprove?: (loanId: string) => void;
  onOpenReject?: (loanId: string) => void;
  onResolveExtension?: (loanId: string, approve: boolean) => void;
  onReturn?: (loanId: string) => void;
  onNavigateCatalog?: () => void;
}

export function LoanTransactionsList({
  state,
  perspective,
  activeUserLoanCount,
  pendingActionCount,
  scopedLoanCount,
  filteredLoans,
  searchQuery,
  statusFilter,
  statusCounts,
  onSearchChange,
  onStatusChange,
  onClearFilters,
  onSelectLoan,
  onConfirmHandover,
  onCancel,
  onRequestExtension,
  onApprove,
  onOpenReject,
  onResolveExtension,
  onReturn,
  onNavigateCatalog,
}: LoanTransactionsListProps) {
  const activeUser = state.users.find((user) => user.id === state.active_user_id);
  const tier = getReputationTier(activeUser?.reputation_score ?? 100);
  return (
    <div className="space-y-4">
      <LoanListToolbar
        perspective={perspective}
        activeUserLoanCount={activeUserLoanCount}
        activeUserLoanLimit={tier.maxActiveLoans}
        activeUserTier={tier.name}
        pendingActionCount={pendingActionCount}
        totalLoanCount={scopedLoanCount}
        searchQuery={searchQuery}
        statusFilter={statusFilter}
        statusCounts={statusCounts}
        onSearchChange={onSearchChange}
        onStatusChange={onStatusChange}
        onNavigateCatalog={onNavigateCatalog}
      />
      <div data-tour={perspective === 'borrower' ? 'loans-list' : 'lent-loans-list'}>
        {filteredLoans.length === 0 ? (
          <LoanEmptyState
            perspective={perspective}
            searchQuery={searchQuery}
            statusFilter={statusFilter}
            onClearFilters={onClearFilters}
            onNavigateCatalog={onNavigateCatalog}
          />
        ) : (
          <div className="space-y-3">
            {filteredLoans.map((loan) => (
              <LoanTransactionCard
                key={loan.id}
                state={state}
                loan={loan}
                perspective={perspective}
                onSelect={onSelectLoan}
                onConfirmHandover={onConfirmHandover}
                onCancel={onCancel}
                onRequestExtension={onRequestExtension}
                onApprove={onApprove}
                onOpenReject={onOpenReject}
                onResolveExtension={onResolveExtension}
                onReturn={onReturn}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
