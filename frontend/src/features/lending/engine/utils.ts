import {
  AppState,
  Loan,
  LoanEvent,
  LoanStatus,
  Notification,
  NotificationType,
} from '../../../types/p2p';
import { ACTIVE_LOAN_STATUSES } from './constants';

export function uid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function addDaysIso(iso: string, days: number): string {
  const date = new Date(iso);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString();
}

export function getDaysDiff(laterIso: string, earlierIso: string): number {
  const ms = new Date(laterIso).getTime() - new Date(earlierIso).getTime();
  return Math.ceil(ms / (1000 * 60 * 60 * 24));
}

export function getActiveLoanCountForUser(state: AppState, userId: string): number {
  return state.loans.filter(
    (l) => l.borrower_id === userId && ACTIVE_LOAN_STATUSES.includes(l.status)
  ).length;
}

export function getActiveLoanForCopy(state: AppState, copyId: string): Loan | undefined {
  return state.loans.find(
    (l) => l.copy_id === copyId && ACTIVE_LOAN_STATUSES.includes(l.status)
  );
}

export function pushEvent(
  events: LoanEvent[],
  loanId: string,
  actorId: string,
  fromStatus: LoanStatus | null,
  toStatus: LoanStatus,
  note: string,
  createdAt: string
): LoanEvent[] {
  return [
    ...events,
    {
      id: uid('ev'),
      loan_id: loanId,
      actor_id: actorId,
      from_status: fromStatus,
      to_status: toStatus,
      note,
      created_at: createdAt,
    },
  ];
}

export function pushNotification(
  notifications: Notification[],
  userId: string,
  type: NotificationType,
  loanId: string | null,
  message: string,
  createdAt: string
): Notification[] {
  return [
    {
      id: uid('notif'),
      user_id: userId,
      type,
      loan_id: loanId,
      message,
      read_at: null,
      created_at: createdAt,
    },
    ...notifications,
  ];
}

export function getBookTitleForCopy(state: AppState, copyId: string): string {
  const copy = state.book_copies.find((c) => c.id === copyId);
  if (!copy) return 'Buku';
  const book = state.books.find((b) => b.id === copy.book_id);
  return book ? book.title : 'Buku';
}
