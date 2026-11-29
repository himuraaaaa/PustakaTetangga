import { ActionResult, AppState, Loan } from '../../../types/p2p';
import { LENDING_CONFIG } from './constants';
import {
  getActiveLoanCountForUser,
  getActiveLoanForCopy,
  getBookTitleForCopy,
  pushEvent,
  pushNotification,
  uid,
} from './utils';

export function requestLoan(
  state: AppState,
  borrowerId: string,
  copyId: string,
  durationDays: number = LENDING_CONFIG.DEFAULT_DURATION_DAYS
): ActionResult {
  const borrower = state.users.find((u) => u.id === borrowerId);
  if (!borrower || borrower.role === 'guest') {
    return { ok: false, state, message: 'Silakan pilih akun anggota terlebih dahulu untuk meminjam buku.' };
  }

  const copy = state.book_copies.find((c) => c.id === copyId);
  if (!copy) {
    return { ok: false, state, message: 'Buku yang dipilih tidak ditemukan.' };
  }

  if (copy.owner_id === borrowerId) {
    return { ok: false, state, message: 'Kamu tidak bisa meminjam buku milikmu sendiri.' };
  }

  // Enforces uq_active_loan_per_copy + copy availability
  const existingActive = getActiveLoanForCopy(state, copyId);
  if (existingActive || copy.status !== 'available') {
    return {
      ok: false,
      state,
      message: 'Maaf, buku ini sedang dipinjam orang lain. Kamu bisa masuk ke daftar tunggu.',
    };
  }

  const activeCount = getActiveLoanCountForUser(state, borrowerId);
  if (activeCount >= LENDING_CONFIG.MAX_ACTIVE_LOANS_PER_USER) {
    return {
      ok: false,
      state,
      message: `Batas maksimal ${LENDING_CONFIG.MAX_ACTIVE_LOANS_PER_USER} pinjaman aktif per pengguna telah tercapai.`,
    };
  }

  const clampedDuration = Math.min(30, Math.max(3, Math.round(durationDays)));
  const now = state.simulated_now;
  const loanId = uid('loan');
  const title = getBookTitleForCopy(state, copyId);

  const newLoan: Loan = {
    id: loanId,
    copy_id: copyId,
    borrower_id: borrowerId,
    status: 'requested',
    duration_days: clampedDuration,
    requested_at: now,
    approved_at: null,
    owner_confirmed_at: null,
    borrower_confirmed_at: null,
    handed_over_at: null,
    due_date: null,
    returned_at: null,
    extended_count: 0,
    extension_requested: false,
    reject_reason: null,
  };

  // Remove user from waitlist on this copy if they were waiting
  const updatedWaitlists = state.waitlists.filter(
    (w) => !(w.copy_id === copyId && w.user_id === borrowerId)
  );

  const updatedEvents = pushEvent(
    state.loan_events,
    loanId,
    borrowerId,
    null,
    'requested',
    `Mengajukan pinjam "${title}" selama ${clampedDuration} hari.`,
    now
  );

  const updatedNotifications = pushNotification(
    state.notifications,
    copy.owner_id,
    'loan_requested',
    loanId,
    `${borrower.name} mengajukan permintaan pinjam untuk "${title}" (${clampedDuration} hari).`,
    now
  );

  return {
    ok: true,
    loanId,
    message: `Permintaan pinjam "${title}" berhasil dikirim ke pemilik.`,
    state: {
      ...state,
      loans: [newLoan, ...state.loans],
      waitlists: updatedWaitlists,
      loan_events: updatedEvents,
      notifications: updatedNotifications,
    },
  };
}
