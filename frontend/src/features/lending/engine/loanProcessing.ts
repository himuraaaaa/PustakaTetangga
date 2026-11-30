import { ActionResult, AppState, LoanStatus } from '../../../types/p2p';
import { getBookTitleForCopy, pushEvent, pushNotification } from './utils';
import { applyReputationChange } from './reputation';

export function approveLoan(state: AppState, actorId: string, loanId: string): ActionResult {
  const loan = state.loans.find((l) => l.id === loanId);
  if (!loan) return { ok: false, state, message: 'Transaksi pinjaman tidak ditemukan.' };

  const copy = state.book_copies.find((c) => c.id === loan.copy_id);
  if (!copy || copy.owner_id !== actorId) {
    return { ok: false, state, message: 'Hanya pemilik eksemplar yang berhak menyetujui permintaan.' };
  }

  if (loan.status !== 'requested') {
    return { ok: false, state, message: 'Permintaan ini sudah diproses sebelumnya.' };
  }

  const now = state.simulated_now;
  const title = getBookTitleForCopy(state, copy.id);

  const updatedLoans = state.loans.map((l) =>
    l.id === loanId ? { ...l, status: 'approved' as LoanStatus, approved_at: now } : l
  );

  const updatedEvents = pushEvent(
    state.loan_events,
    loanId,
    actorId,
    'requested',
    'approved',
    'Permintaan disetujui pemilik. Siap janjian ketemu untuk serah-terima buku.',
    now
  );

  const updatedNotifications = pushNotification(
    state.notifications,
    loan.borrower_id,
    'loan_approved',
    loanId,
    `Permintaan pinjam "${title}" disetujui pemilik! Silakan jadwalkan serah-terima tatap muka.`,
    now
  );

  return {
    ok: true,
    loanId,
    message: `Permintaan pinjam "${title}" disetujui.`,
    state: {
      ...state,
      loans: updatedLoans,
      loan_events: updatedEvents,
      notifications: updatedNotifications,
    },
  };
}

export function rejectLoan(
  state: AppState,
  actorId: string,
  loanId: string,
  reason: string
): ActionResult {
  const trimmed = reason.trim();
  if (!trimmed) {
    return { ok: false, state, message: 'Alasan penolakan wajib diisi.' };
  }

  const loan = state.loans.find((l) => l.id === loanId);
  if (!loan) return { ok: false, state, message: 'Transaksi pinjaman tidak ditemukan.' };

  const copy = state.book_copies.find((c) => c.id === loan.copy_id);
  if (!copy || copy.owner_id !== actorId) {
    return { ok: false, state, message: 'Hanya pemilik eksemplar yang berhak menolak permintaan.' };
  }

  if (loan.status !== 'requested') {
    return { ok: false, state, message: 'Hanya permintaan berstatus requested yang dapat ditolak.' };
  }

  const now = state.simulated_now;
  const title = getBookTitleForCopy(state, copy.id);

  const updatedLoans = state.loans.map((l) =>
    l.id === loanId
      ? { ...l, status: 'rejected' as LoanStatus, reject_reason: trimmed }
      : l
  );

  const updatedEvents = pushEvent(
    state.loan_events,
    loanId,
    actorId,
    'requested',
    'rejected',
    `Permintaan ditolak pemilik. Alasan: ${trimmed}`,
    now
  );

  // Business rule #2: Peminjam hanya menerima notifikasi berisi alasan, tidak dioper otomatis
  const updatedNotifications = pushNotification(
    state.notifications,
    loan.borrower_id,
    'loan_rejected',
    loanId,
    `Permintaan pinjam "${title}" ditolak. Alasan: "${trimmed}". Anda dapat memilih eksemplar lain di katalog.`,
    now
  );

  return {
    ok: true,
    loanId,
    message: 'Permintaan ditolak dan notifikasi telah dikirim ke peminjam.',
    state: {
      ...state,
      loans: updatedLoans,
      loan_events: updatedEvents,
      notifications: updatedNotifications,
    },
  };
}

export function cancelLoan(state: AppState, actorId: string, loanId: string): ActionResult {
  const loan = state.loans.find((l) => l.id === loanId);
  if (!loan) return { ok: false, state, message: 'Transaksi pinjaman tidak ditemukan.' };

  if (loan.borrower_id !== actorId) {
    return { ok: false, state, message: 'Hanya peminjam yang dapat membatalkan pengajuan ini.' };
  }

  if (loan.status !== 'requested' && loan.status !== 'approved') {
    return { ok: false, state, message: 'Pinjaman yang sudah diserahterimakan tidak dapat dibatalkan.' };
  }

  const copy = state.book_copies.find((c) => c.id === loan.copy_id);
  const now = state.simulated_now;
  const title = getBookTitleForCopy(state, loan.copy_id);
  const prevStatus = loan.status;
  let updatedUsers = state.users;
  let updatedReputationEvents = state.reputation_events;
  let updatedNotifications = state.notifications;

  if (prevStatus === 'approved' && copy) {
    const borrower = state.users.find((user) => user.id === loan.borrower_id);
    if (!borrower) return { ok: false, state, message: 'Data peminjam tidak ditemukan.' };
    const change = applyReputationChange(
      state,
      borrower,
      copy.owner_id,
      loanId,
      'cancel_after_approval',
      `Membatalkan pinjaman "${title}" setelah disetujui.`,
      -3,
      false,
      now,
    );
    updatedUsers = state.users.map((user) =>
      user.id === borrower.id ? { ...user, reputation_score: change.score } : user
    );
    updatedReputationEvents = [change.event, ...state.reputation_events];
    updatedNotifications = pushNotification(
      updatedNotifications,
      borrower.id,
      'reputation_changed',
      loanId,
      `Pembatalan setelah disetujui mengubah reputasi ${change.event.delta}.`,
      now,
    );
  }

  const updatedLoans = state.loans.map((l) =>
    l.id === loanId ? { ...l, status: 'cancelled' as LoanStatus } : l
  );

  const updatedEvents = pushEvent(
    state.loan_events,
    loanId,
    actorId,
    prevStatus,
    'cancelled',
    'Pengajuan dibatalkan oleh peminjam.',
    now
  );

  if (copy) {
    updatedNotifications = pushNotification(
      updatedNotifications,
      copy.owner_id,
      'loan_cancelled',
      loanId,
      `Pengajuan pinjam "${title}" telah dibatalkan oleh peminjam.`,
      now
    );
  }

  return {
    ok: true,
    loanId,
    message: 'Pengajuan pinjaman berhasil dibatalkan.',
    state: {
      ...state,
      users: updatedUsers,
      loans: updatedLoans,
      loan_events: updatedEvents,
      reputation_events: updatedReputationEvents,
      notifications: updatedNotifications,
    },
  };
}
