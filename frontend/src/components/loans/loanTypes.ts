import { AppState, Loan } from '../../types/p2p';

export type LoanPerspective = 'borrower' | 'owner';
export type StatusFilter =
  | 'all'
  | 'requested'
  | 'approved'
  | 'handed_over'
  | 'overdue'
  | 'closed';

export interface LoanTransactionsSectionProps {
  state: AppState;
  perspective: LoanPerspective;
  onConfirmHandover: (loanId: string) => void;
  onCancel?: (loanId: string) => void;
  onRequestExtension?: (loanId: string) => void;
  onApprove?: (loanId: string) => void;
  onReject?: (loanId: string, reason: string) => void;
  onResolveExtension?: (loanId: string, approve: boolean) => void;
  onReturn?: (loanId: string) => void;
  onNavigateCatalog?: () => void;
  onDetailModeChange?: (isDetailOpen: boolean) => void;
}

export interface OwnerLoanActionsProps {
  loan: Loan;
  onApprove?: (loanId: string) => void;
  onOpenReject?: (loanId: string) => void;
  onConfirmHandover: (loanId: string) => void;
  onResolveExtension?: (loanId: string, approve: boolean) => void;
  onReturn?: (loanId: string) => void;
  verbose?: boolean;
}

export interface LoanDetailViewProps {
  state: AppState;
  loan: Loan;
  perspective: LoanPerspective;
  backLabel: string;
  onBack: () => void;
  onConfirmHandover: (loanId: string) => void;
  onCancel?: (loanId: string) => void;
  onRequestExtension?: (loanId: string) => void;
  onApprove?: (loanId: string) => void;
  onOpenReject?: (loanId: string) => void;
  onResolveExtension?: (loanId: string, approve: boolean) => void;
  onReturn?: (loanId: string) => void;
}
