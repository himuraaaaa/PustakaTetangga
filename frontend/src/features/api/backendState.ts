import type {
  AppState,
  Book,
  BookCopy,
  Category,
  Loan,
  LoanEvent,
  Notification,
  ReputationEvent,
  User,
  WaitlistEntry,
} from '../../types/p2p';
import { apiRequest } from './client';

interface Page<T> {
  items: T[];
  total_pages: number;
}

interface PublicProfile {
  id: string;
  name: string;
  city: string;
  reputation_score: number;
  created_at: string;
}

interface WaitlistStatus {
  in_waitlist: boolean;
  position: number;
  waiting_count: number;
}

interface LoanDetails {
  loan: Loan;
  events: LoanEvent[];
}

async function mapInBatches<T, R>(
  items: T[],
  callback: (item: T) => Promise<R>,
): Promise<R[]> {
  const results: R[] = [];
  for (let index = 0; index < items.length; index += 8) {
    const batch = await Promise.all(items.slice(index, index + 8).map(callback));
    results.push(...batch);
  }
  return results;
}

export async function loadBackendState(): Promise<AppState> {
  const user = await apiRequest<User>('/auth/me');
  const loanPath = user.role === 'admin' ? '/admin/loans' : '/loans';
  const [categories, firstPage, copies, loans, notifications, reputationEvents] =
    await Promise.all([
      apiRequest<Category[]>('/categories', { authenticated: false }),
      apiRequest<Page<Book>>('/books?page=1&page_size=100', { authenticated: false }),
      apiRequest<BookCopy[]>('/copies', { authenticated: false }),
      apiRequest<Loan[]>(loanPath),
      apiRequest<Notification[]>('/notifications'),
      apiRequest<ReputationEvent[]>('/me/reputation/events'),
    ]);

  const remainingPages = await mapInBatches(
    Array.from({ length: Math.max(0, firstPage.total_pages - 1) }, (_, index) => index + 2),
    (pageNumber) =>
      apiRequest<Page<Book>>(`/books?page=${pageNumber}&page_size=100`, {
        authenticated: false,
      }),
  );
  const books = [...firstPage.items, ...remainingPages.flatMap((page) => page.items)];
  const userIds = new Set([
    user.id,
    ...copies.map((copy) => copy.owner_id),
    ...copies.map((copy) => copy.holder_id),
    ...loans.map((loan) => loan.borrower_id),
  ]);
  const profiles = await mapInBatches(
    [...userIds].filter((userId) => userId !== user.id),
    (userId) => apiRequest<PublicProfile>(`/users/${userId}`, { authenticated: false }),
  );
  const users: User[] = [
    user,
    ...profiles.map((profile): User => ({
      ...profile,
      email: '',
      role: 'member',
    })),
  ];

  const ownedCopyIds = new Set(
    copies.filter((copy) => copy.owner_id === user.id).map((copy) => copy.id),
  );
  const visibleLoanIds = new Set(
    loans
      .filter((loan) => loan.borrower_id === user.id || ownedCopyIds.has(loan.copy_id))
      .map((loan) => loan.id),
  );
  const loanDetails = await mapInBatches(
    loans.filter((loan) => visibleLoanIds.has(loan.id)),
    (loan) => apiRequest<LoanDetails>(`/loans/${loan.id}`),
  );
  const loanEvents = loanDetails.flatMap((details) => details.events);
  const waitlistedCopies = copies.filter((copy) => copy.status !== 'available');
  const waitlistResults = await mapInBatches(
    waitlistedCopies,
    async (copy) => ({
      copyId: copy.id,
      status: await apiRequest<WaitlistStatus>(`/copies/${copy.id}/waitlist`),
    }),
  );
  const waitlistCounts: Record<string, number> = {};
  const waitlistPositions: Record<string, number> = {};
  const waitlists: WaitlistEntry[] = [];
  for (const { copyId, status } of waitlistResults) {
    waitlistCounts[copyId] = status.waiting_count;
    if (status.in_waitlist) {
      waitlistPositions[copyId] = status.position;
      waitlists.push({
        id: `api-${copyId}-${user.id}`,
        copy_id: copyId,
        user_id: user.id,
        created_at: new Date().toISOString(),
        notified_at: null,
      });
    }
  }

  return {
    users,
    categories,
    books,
    book_copies: copies,
    loans,
    loan_events: loanEvents,
    waitlists,
    waitlist_counts: waitlistCounts,
    waitlist_positions: waitlistPositions,
    reputation_events: reputationEvents,
    notifications,
    concurrency_logs: [],
    simulated_now: new Date().toISOString(),
    active_user_id: user.id,
  };
}
