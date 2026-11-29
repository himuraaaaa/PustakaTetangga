import { ActionResult, AppState, CopyStatus, LoanStatus } from '../../../types/p2p';
import { addDaysIso, getBookTitleForCopy, pushEvent, pushNotification } from './utils';

export function confirmHandover(state: AppState, actorId: string, loanId: string): ActionResult {
  const loan = state.loans.find((l) => l.id === loanId);
  if (!loan) return { ok: false, state, message: 'Transaksi pinjaman tidak ditemukan.' };

  if (loan.status !== 'approved') {
    return { ok: false, state, message: 'Serah-terima hanya dapat dilakukan pada status approved.' };
  }

  const copy = state.book_copies.find((c) => c.id === loan.copy_id);
  if (!copy) return { ok: false, state, message: 'Eksemplar tidak ditemukan.' };

  const isOwner = copy.owner_id === actorId;
  const isBorrower = loan.borrower_id === actorId;
  if (!isOwner && !isBorrower) {
    return { ok: false, state, message: 'Hanya pemilik atau peminjam terkait yang dapat mengonfirmasi.' };
  }

  const now = state.simulated_now;
  const nextOwnerConfirmed = isOwner ? loan.owner_confirmed_at || now : loan.owner_confirmed_at;
  const nextBorrowerConfirmed = isBorrower
    ? loan.borrower_confirmed_at || now
    : loan.borrower_confirmed_at;

  const bothConfirmed = Boolean(nextOwnerConfirmed && nextBorrowerConfirmed);
  const title = getBookTitleForCopy(state, copy.id);

  let updatedLoans = state.loans;
  let updatedCopies = state.book_copies;
  let updatedEvents = state.loan_events;
  let updatedNotifications = state.notifications;

  if (bothConfirmed) {
    const dueDate = addDaysIso(now, loan.duration_days);
    updatedLoans = state.loans.map((l) =>
      l.id === loanId
        ? {
          ...l,
          status: 'handed_over' as LoanStatus,
          owner_confirmed_at: nextOwnerConfirmed,
          borrower_confirmed_at: nextBorrowerConfirmed,
          handed_over_at: now,
          due_date: dueDate,
        }
        : l
    );

    updatedCopies = state.book_copies.map((c) =>
      c.id === copy.id ? { ...c, status: 'borrowed' as CopyStatus, holder_id: loan.borrower_id } : c
    );

    updatedEvents = pushEvent(
      updatedEvents,
      loanId,
      actorId,
      'approved',
      'handed_over',
      `Konfirmasi serah-terima kedua pihak lengkap. Masa pinjam aktif hingga ${dueDate.slice(0, 10)}.`,
      now
    );

    updatedNotifications = pushNotification(
      updatedNotifications,
      copy.owner_id,
      'handover_complete',
      loanId,
      `Serah-terima "${title}" selesai dikonfirmasi kedua pihak. Jatuh tempo: ${dueDate.slice(0, 10)}.`,
      now
    );
    updatedNotifications = pushNotification(
      updatedNotifications,
      loan.borrower_id,
      'handover_complete',
      loanId,
      `Serah-terima "${title}" lengkap. Selamat membaca! Jatuh tempo: ${dueDate.slice(0, 10)}.`,
      now
    );

    return {
      ok: true,
      loanId,
      message: 'Serah-terima selesai! Selamat membaca, masa pinjam resmi dimulai.',
      state: {
        ...state,
        loans: updatedLoans,
        book_copies: updatedCopies,
        loan_events: updatedEvents,
        notifications: updatedNotifications,
      },
    };
  }

  // Partial confirmation
  updatedLoans = state.loans.map((l) =>
    l.id === loanId
      ? {
        ...l,
        owner_confirmed_at: nextOwnerConfirmed,
        borrower_confirmed_at: nextBorrowerConfirmed,
      }
      : l
  );

  const actorRoleLabel = isOwner ? 'Pemilik' : 'Peminjam';
  const waitingLabel = isOwner ? 'peminjam' : 'pemilik';
  const targetUserId = isOwner ? loan.borrower_id : copy.owner_id;

  updatedEvents = pushEvent(
    updatedEvents,
    loanId,
    actorId,
    'approved',
    'approved',
    `${actorRoleLabel} mengonfirmasi serah-terima (menunggu konfirmasi ${waitingLabel}).`,
    now
  );

  updatedNotifications = pushNotification(
    updatedNotifications,
    targetUserId,
    'handover_partial',
    loanId,
    `${actorRoleLabel} sudah mengonfirmasi serah-terima "${title}". Silakan konfirmasi dari sisi Anda.`,
    now
  );

  return {
    ok: true,
    loanId,
    message: `Konfirmasi ${actorRoleLabel.toLowerCase()} dicatat. Menunggu konfirmasi ${waitingLabel}.`,
    state: {
      ...state,
      loans: updatedLoans,
      loan_events: updatedEvents,
      notifications: updatedNotifications,
    },
  };
}
