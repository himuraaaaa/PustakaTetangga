import { ActionResult, AppState } from '../../../types/p2p';
import { LENDING_CONFIG } from './constants';
import { addDaysIso, getBookTitleForCopy, pushEvent, pushNotification } from './utils';

export function requestExtension(state: AppState, actorId: string, loanId: string): ActionResult {
  const loan = state.loans.find((l) => l.id === loanId);
  if (!loan) return { ok: false, state, message: 'Transaksi tidak ditemukan.' };
  if (loan.borrower_id !== actorId) {
    return { ok: false, state, message: 'Hanya peminjam yang dapat mengajukan perpanjangan.' };
  }
  if (loan.status !== 'handed_over') {
    return { ok: false, state, message: 'Perpanjangan hanya dapat diajukan saat buku sedang dipinjam (handed_over).' };
  }
  if (loan.extended_count >= LENDING_CONFIG.MAX_EXTENSIONS) {
    return { ok: false, state, message: 'Batas maksimal 1x perpanjangan telah digunakan.' };
  }
  if (loan.extension_requested) {
    return { ok: false, state, message: 'Pengajuan perpanjangan sudah dikirim dan menunggu persetujuan pemilik.' };
  }

  const copy = state.book_copies.find((c) => c.id === loan.copy_id);
  const now = state.simulated_now;
  const title = getBookTitleForCopy(state, loan.copy_id);

  const updatedLoans = state.loans.map((l) =>
    l.id === loanId ? { ...l, extension_requested: true } : l
  );

  const updatedEvents = pushEvent(
    state.loan_events,
    loanId,
    actorId,
    'handed_over',
    'handed_over',
    `Peminjam mengajukan perpanjangan masa pinjam +${LENDING_CONFIG.EXTENSION_DAYS} hari.`,
    now
  );

  let updatedNotifications = state.notifications;
  if (copy) {
    updatedNotifications = pushNotification(
      updatedNotifications,
      copy.owner_id,
      'extension_requested',
      loanId,
      `Peminjam mengajukan perpanjangan +${LENDING_CONFIG.EXTENSION_DAYS} hari untuk "${title}".`,
      now
    );
  }

  return {
    ok: true,
    loanId,
    message: 'Permintaan perpanjangan +7 hari dikirim ke pemilik.',
    state: {
      ...state,
      loans: updatedLoans,
      loan_events: updatedEvents,
      notifications: updatedNotifications,
    },
  };
}

export function resolveExtension(
  state: AppState,
  actorId: string,
  loanId: string,
  approve: boolean
): ActionResult {
  const loan = state.loans.find((l) => l.id === loanId);
  if (!loan) return { ok: false, state, message: 'Transaksi tidak ditemukan.' };

  const copy = state.book_copies.find((c) => c.id === loan.copy_id);
  if (!copy || copy.owner_id !== actorId) {
    return { ok: false, state, message: 'Hanya pemilik yang dapat memproses permintaan perpanjangan.' };
  }
  if (!loan.extension_requested || loan.status !== 'handed_over' || !loan.due_date) {
    return { ok: false, state, message: 'Tidak ada pengajuan perpanjangan aktif untuk transaksi ini.' };
  }

  const now = state.simulated_now;
  const title = getBookTitleForCopy(state, copy.id);

  if (approve) {
    const newDueDate = addDaysIso(loan.due_date, LENDING_CONFIG.EXTENSION_DAYS);
    const updatedLoans = state.loans.map((l) =>
      l.id === loanId
        ? {
          ...l,
          due_date: newDueDate,
          extended_count: l.extended_count + 1,
          extension_requested: false,
        }
        : l
    );

    const updatedEvents = pushEvent(
      state.loan_events,
      loanId,
      actorId,
      'handed_over',
      'handed_over',
      `Pemilik menyetujui perpanjangan +${LENDING_CONFIG.EXTENSION_DAYS} hari. Jatuh tempo baru: ${newDueDate.slice(0, 10)}.`,
      now
    );

    const updatedNotifications = pushNotification(
      state.notifications,
      loan.borrower_id,
      'extension_approved',
      loanId,
      `Perpanjangan "${title}" disetujui! Jatuh tempo baru: ${newDueDate.slice(0, 10)}.`,
      now
    );

    return {
      ok: true,
      loanId,
      message: `Perpanjangan disetujui. Jatuh tempo baru ${newDueDate.slice(0, 10)}.`,
      state: {
        ...state,
        loans: updatedLoans,
        loan_events: updatedEvents,
        notifications: updatedNotifications,
      },
    };
  }

  const updatedLoans = state.loans.map((l) =>
    l.id === loanId ? { ...l, extension_requested: false } : l
  );
  const updatedEvents = pushEvent(
    state.loan_events,
    loanId,
    actorId,
    'handed_over',
    'handed_over',
    'Pemilik menolak pengajuan perpanjangan masa pinjam.',
    now
  );
  const updatedNotifications = pushNotification(
    state.notifications,
    loan.borrower_id,
    'extension_rejected',
    loanId,
    `Pengajuan perpanjangan "${title}" tidak disetujui pemilik. Harap kembalikan sesuai jatuh tempo.`,
    now
  );

  return {
    ok: true,
    loanId,
    message: 'Pengajuan perpanjangan ditolak.',
    state: {
      ...state,
      loans: updatedLoans,
      loan_events: updatedEvents,
      notifications: updatedNotifications,
    },
  };
}
