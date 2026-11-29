import { useMemo } from 'react';
import { getActiveLoanForCopy } from '../../engine/lendingEngine';
import { AppState, BookCopy, Loan } from '../../types/p2p';
import { isOwnerLoanPendingAction } from '../LoanTransactionsSection';

export type ShelfFilter = 'all' | 'action' | 'active_loan' | 'available' | 'history';
export interface CopyWithLoan {
  copy: BookCopy;
  activeLoan: Loan | undefined;
  needsAction: boolean;
}

export function useMyCopiesData(
  state: AppState,
  shelfFilter: ShelfFilter,
  searchQuery: string,
  selectedCopyId: string | null,
  selectedLoanId: string | null
) {
  const myCopies = useMemo(
    () => state.book_copies.filter((copy) => copy.owner_id === state.active_user_id),
    [state.book_copies, state.active_user_id]
  );
  const myCopiesWithLoans = useMemo(() => myCopies.map((copy) => {
    const activeLoan = getActiveLoanForCopy(state, copy.id);
    return { copy, activeLoan, needsAction: activeLoan ? isOwnerLoanPendingAction(activeLoan) : false };
  }), [myCopies, state]);
  const closedOwnerLoans = useMemo(() => {
    const ownedCopyIds = new Set(myCopies.map((copy) => copy.id));
    return state.loans.filter((loan) => ownedCopyIds.has(loan.copy_id) &&
      ['returned', 'rejected', 'cancelled'].includes(loan.status));
  }, [myCopies, state.loans]);
  const counts = useMemo(() => {
    let actionCount = 0;
    let activeLoanCount = 0;
    let availableCount = 0;
    for (const item of myCopiesWithLoans) {
      if (item.needsAction) actionCount += 1;
      if (item.activeLoan || item.copy.status === 'borrowed') activeLoanCount += 1;
      else if (item.copy.status === 'available') availableCount += 1;
    }
    return { all: myCopiesWithLoans.length, action: actionCount,
      active_loan: activeLoanCount, available: availableCount, history: closedOwnerLoans.length };
  }, [myCopiesWithLoans, closedOwnerLoans.length]);
  const filteredCopies = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();
    return myCopiesWithLoans.filter(({ copy, activeLoan, needsAction }) => {
      if (shelfFilter === 'action' && !needsAction) return false;
      if (shelfFilter === 'active_loan' && !activeLoan && copy.status !== 'borrowed') return false;
      if (shelfFilter === 'available' && (activeLoan || copy.status !== 'available')) return false;
      if (!normalizedQuery) return true;
      const book = state.books.find((item) => item.id === copy.book_id);
      const borrower = activeLoan
        ? state.users.find((user) => user.id === activeLoan.borrower_id) : undefined;
      return [book?.title ?? '', book?.author ?? '', borrower?.name ?? '',
        borrower?.city ?? ''].join(' ').toLowerCase().includes(normalizedQuery);
    }).sort((left, right) => {
      if (left.needsAction !== right.needsAction) return left.needsAction ? -1 : 1;
      if (Boolean(left.activeLoan) !== Boolean(right.activeLoan)) return left.activeLoan ? -1 : 1;
      return 0;
    });
  }, [myCopiesWithLoans, shelfFilter, searchQuery, state.books, state.users]);
  const filteredHistoryLoans = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();
    if (!normalizedQuery) return closedOwnerLoans;
    return closedOwnerLoans.filter((loan) => {
      const copy = state.book_copies.find((item) => item.id === loan.copy_id);
      const book = copy ? state.books.find((item) => item.id === copy.book_id) : undefined;
      const borrower = state.users.find((user) => user.id === loan.borrower_id);
      return [book?.title ?? '', book?.author ?? '', borrower?.name ?? '',
        borrower?.city ?? ''].join(' ').toLowerCase().includes(normalizedQuery);
    });
  }, [closedOwnerLoans, searchQuery, state.book_copies, state.books, state.users]);
  const selectedCopy = useMemo(() => selectedCopyId
    ? state.book_copies.find((copy) => copy.id === selectedCopyId &&
      copy.owner_id === state.active_user_id) ?? null
    : null, [selectedCopyId, state.book_copies, state.active_user_id]);
  const selectedLoan = useMemo(() => {
    if (!selectedLoanId) return null;
    const loan = state.loans.find((item) => item.id === selectedLoanId);
    const copy = loan ? state.book_copies.find((item) => item.id === loan.copy_id) : undefined;
    return copy?.owner_id === state.active_user_id ? loan ?? null : null;
  }, [selectedLoanId, state.loans, state.book_copies, state.active_user_id]);
  return { myCopies, counts, filteredCopies, filteredHistoryLoans, selectedCopy, selectedLoan };
}
