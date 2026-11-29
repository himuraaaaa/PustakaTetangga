import {
  ActionResult,
  AppState,
  CopyStatus,
  LoanStatus,
  ReputationEvent,
} from '../../../types/p2p';
import { LENDING_CONFIG } from './constants';
import { getDaysDiff, getBookTitleForCopy, pushEvent, pushNotification, uid } from './utils';

export function returnLoan(state: AppState, actorId: string, loanId: string): ActionResult {
  const loan = state.loans.find((l) => l.id === loanId);
  if (!loan) return { ok: false, state, message: 'Transaksi tidak ditemukan.' };

  const copy = state.book_copies.find((c) => c.id === loan.copy_id);
  if (!copy || copy.owner_id !== actorId) {
    return { ok: false, state, message: 'Hanya pemilik eksemplar yang dapat mengonfirmasi pengembalian.' };
  }

  if (loan.status !== 'handed_over' && loan.status !== 'overdue') {
    return { ok: false, state, message: 'Pengembalian hanya valid dari status handed_over atau overdue.' };
  }

  const now = state.simulated_now;
  const title = getBookTitleForCopy(state, copy.id);
  const prevStatus = loan.status;

  // Calculate late days
  const lateDays = loan.due_date ? Math.max(0, getDaysDiff(now, loan.due_date)) : 0;
  const delta =
    lateDays === 0
      ? LENDING_CONFIG.REP_ON_TIME
      : LENDING_CONFIG.REP_LATE_BASE + LENDING_CONFIG.REP_LATE_PER_DAY * lateDays;

  const repReason =
    lateDays === 0
      ? `Dikembalikan tepat waktu (${title})`
      : `Dikembalikan terlambat ${lateDays} hari (${title})`;

  const repEvent: ReputationEvent = {
    id: uid('rep'),
    user_id: loan.borrower_id,
    loan_id: loanId,
    delta,
    reason: repReason,
    created_at: now,
  };

  const updatedUsers = state.users.map((u) =>
    u.id === loan.borrower_id
      ? { ...u, reputation_score: u.reputation_score + delta }
      : u
  );

  const updatedLoans = state.loans.map((l) =>
    l.id === loanId ? { ...l, status: 'returned' as LoanStatus, returned_at: now } : l
  );

  const updatedCopies = state.book_copies.map((c) =>
    c.id === copy.id
      ? { ...c, status: 'available' as CopyStatus, holder_id: copy.owner_id }
      : c
  );

  const updatedEvents = pushEvent(
    state.loan_events,
    loanId,
    actorId,
    prevStatus,
    'returned',
    lateDays === 0
      ? `Buku dikembalikan tepat waktu. Reputasi peminjam +${delta}.`
      : `Buku dikembalikan terlambat ${lateDays} hari. Reputasi peminjam ${delta}.`,
    now
  );

  let updatedNotifications = pushNotification(
    state.notifications,
    loan.borrower_id,
    'loan_returned',
    loanId,
    `Pengembalian "${title}" telah dikonfirmasi pemilik. Reputasi Anda ${delta >= 0 ? `+${delta}` : delta}.`,
    now
  );

  // Waitlist FIFO: notify first waiting user who hasn't been notified yet
  const copyWaiters = state.waitlists
    .filter((w) => w.copy_id === copy.id && !w.notified_at)
    .sort((a, b) => a.created_at.localeCompare(b.created_at));

  let updatedWaitlists = state.waitlists;
  if (copyWaiters.length > 0) {
    const firstWaiter = copyWaiters[0];
    updatedWaitlists = state.waitlists.map((w) =>
      w.id === firstWaiter.id ? { ...w, notified_at: now } : w
    );
    updatedNotifications = pushNotification(
      updatedNotifications,
      firstWaiter.user_id,
      'waitlist_available',
      null,
      `Kabar baik! Buku "${title}" yang kamu tunggu di daftar tunggu sudah tersedia kembali.`,
      now
    );
  }

  return {
    ok: true,
    loanId,
    message:
      lateDays === 0
        ? `Pengembalian dikonfirmasi tepat waktu. Reputasi peminjam +${delta}.`
        : `Pengembalian terlambat ${lateDays} hari dikonfirmasi. Reputasi peminjam ${delta}.`,
    state: {
      ...state,
      users: updatedUsers,
      loans: updatedLoans,
      book_copies: updatedCopies,
      loan_events: updatedEvents,
      reputation_events: [repEvent, ...state.reputation_events],
      waitlists: updatedWaitlists,
      notifications: updatedNotifications,
    },
  };
}
