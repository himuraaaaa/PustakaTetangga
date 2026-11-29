import { useMemo } from 'react';
import {
  getActiveLoanCountForUser,
} from '../../engine/lendingEngine';
import { AppState, Loan, LoanStatus } from '../../types/p2p';
import { LoanPerspective, StatusFilter } from './loanTypes';
import { isOwnerLoanPendingAction } from './loanUtils';

interface UseLoanTransactionsOptions {
  state: AppState;
  perspective: LoanPerspective;
  searchQuery: string;
  statusFilter: StatusFilter;
  selectedLoanId: string | null;
}

export function useLoanTransactions({
  state,
  perspective,
  searchQuery,
  statusFilter,
  selectedLoanId,
}: UseLoanTransactionsOptions) {
  const isOwnerView = perspective === 'owner';
  const activeUser = state.users.find((user) => user.id === state.active_user_id);
  const activeUserLoanCount = activeUser
    ? getActiveLoanCountForUser(state, activeUser.id)
    : 0;

  const scopedLoans = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();
    return state.loans.filter((loan) => {
      const bookCopy = state.book_copies.find((copy) => copy.id === loan.copy_id);
      const matchesPerspective = isOwnerView
        ? bookCopy?.owner_id === state.active_user_id
        : loan.borrower_id === state.active_user_id;
      if (!matchesPerspective) return false;
      if (normalizedQuery) {
        const catalogBook = bookCopy
          ? state.books.find((book) => book.id === bookCopy.book_id)
          : undefined;
        const partnerUser = isOwnerView
          ? state.users.find((user) => user.id === loan.borrower_id)
          : bookCopy
            ? state.users.find((user) => user.id === bookCopy.owner_id)
            : undefined;
        const searchableText = [
          catalogBook?.title ?? '',
          catalogBook?.author ?? '',
          partnerUser?.name ?? '',
          partnerUser?.city ?? '',
        ]
          .join(' ')
          .toLowerCase();
        if (!searchableText.includes(normalizedQuery)) return false;
      }
      return true;
    });
  }, [
    state.loans,
    state.book_copies,
    state.books,
    state.users,
    state.active_user_id,
    isOwnerView,
    searchQuery,
  ]);

  const statusCounts = useMemo(() => {
    const counts: Record<StatusFilter, number> = {
      all: scopedLoans.length,
      requested: 0,
      approved: 0,
      handed_over: 0,
      overdue: 0,
      closed: 0,
    };
    for (const loan of scopedLoans) {
      if (loan.status === 'requested') counts.requested += 1;
      else if (loan.status === 'approved') counts.approved += 1;
      else if (loan.status === 'handed_over') counts.handed_over += 1;
      else if (loan.status === 'overdue') counts.overdue += 1;
      else if (['returned', 'rejected', 'cancelled'].includes(loan.status)) {
        counts.closed += 1;
      }
    }
    return counts;
  }, [scopedLoans]);

  const pendingActionCount = useMemo(
    () =>
      scopedLoans.filter((loan) =>
        isOwnerView
          ? isOwnerLoanPendingAction(loan)
          : loan.status === 'approved' && !loan.borrower_confirmed_at
      ).length,
    [scopedLoans, isOwnerView]
  );

  const filteredLoans = useMemo(
    () =>
      scopedLoans.filter((loan) => {
        if (statusFilter === 'closed') {
          return ['returned', 'rejected', 'cancelled'].includes(loan.status);
        }
        return (
          statusFilter === 'all' ||
          loan.status === (statusFilter as LoanStatus)
        );
      }),
    [scopedLoans, statusFilter]
  );

  const selectedLoan: Loan | null = useMemo(() => {
    if (!selectedLoanId) return null;
    const matchedLoan = state.loans.find((loan) => loan.id === selectedLoanId);
    if (!matchedLoan) return null;
    const selectedCopy = state.book_copies.find(
      (copy) => copy.id === matchedLoan.copy_id
    );
    const belongsToPerspective = isOwnerView
      ? selectedCopy?.owner_id === state.active_user_id
      : matchedLoan.borrower_id === state.active_user_id;
    return belongsToPerspective ? matchedLoan : null;
  }, [
    selectedLoanId,
    state.loans,
    state.book_copies,
    state.active_user_id,
    isOwnerView,
  ]);

  return {
    activeUserLoanCount,
    scopedLoans,
    statusCounts,
    pendingActionCount,
    filteredLoans,
    selectedLoan,
  };
}
