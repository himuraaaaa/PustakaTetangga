import { AppState, LoanStatus } from '../../../types/p2p';
import { addDaysIso, getBookTitleForCopy, pushEvent, pushNotification } from './utils';
import { applyReputationChange } from './reputation';

export function runOverdueCron(state: AppState): {
  state: AppState;
  overdueTransitioned: number;
  remindersSent: number;
  ghostPenalties: number;
} {
  const now = state.simulated_now;
  let overdueTransitioned = 0;
  let remindersSent = 0;
  let ghostPenalties = 0;

  let updatedLoans = [...state.loans];
  let updatedEvents = [...state.loan_events];
  let updatedNotifications = [...state.notifications];
  let updatedUsers = [...state.users];
  let updatedReputationEvents = [...state.reputation_events];

  for (const loan of state.loans) {
    if (
      loan.status !== 'approved' ||
      !loan.approved_at ||
      new Date(loan.approved_at).getTime() > new Date(now).getTime() - 48 * 60 * 60 * 1000
    ) continue;

    const copy = state.book_copies.find((candidate) => candidate.id === loan.copy_id);
    if (!copy) continue;
    const participants = [
      { userId: loan.borrower_id, counterpartyId: copy.owner_id, confirmed: loan.borrower_confirmed_at },
      { userId: copy.owner_id, counterpartyId: loan.borrower_id, confirmed: loan.owner_confirmed_at },
    ];
    for (const participant of participants) {
      if (
        participant.confirmed ||
        updatedReputationEvents.some((event) =>
          event.loan_id === loan.id && event.user_id === participant.userId &&
          event.event_type === 'handover_ghost'
        )
      ) continue;
      const user = updatedUsers.find((candidate) => candidate.id === participant.userId);
      if (!user) continue;
      const scoringState = { ...state, users: updatedUsers, reputation_events: updatedReputationEvents };
      const title = getBookTitleForCopy(state, copy.id);
      const change = applyReputationChange(
        scoringState,
        user,
        participant.counterpartyId,
        loan.id,
        'handover_ghost',
        `Tidak mengonfirmasi serah-terima "${title}" dalam 48 jam.`,
        -1,
        false,
        now,
      );
      updatedUsers = updatedUsers.map((candidate) =>
        candidate.id === user.id ? { ...candidate, reputation_score: change.score } : candidate
      );
      updatedReputationEvents = [change.event, ...updatedReputationEvents];
      updatedEvents = pushEvent(
        updatedEvents,
        loan.id,
        'system_cron',
        'approved',
        'approved',
        `${user.name} dikenai penalti ghosting karena belum mengonfirmasi dalam 48 jam.`,
        now,
      );
      updatedNotifications = pushNotification(
        updatedNotifications,
        user.id,
        'reputation_changed',
        loan.id,
        `Kamu belum mengonfirmasi serah-terima "${title}" dalam 48 jam. Reputasi berubah ${change.event.delta}.`,
        now,
      );
      ghostPenalties += 1;
    }
  }

  updatedLoans = updatedLoans.map((loan) => {
    if (loan.status !== 'handed_over' || !loan.due_date) {
      return loan;
    }

    const msLeft = new Date(loan.due_date).getTime() - new Date(now).getTime();
    const daysLeft = msLeft / (1000 * 60 * 60 * 24);
    const title = getBookTitleForCopy(state, loan.copy_id);
    const copy = state.book_copies.find((c) => c.id === loan.copy_id);

    if (msLeft < 0) {
      overdueTransitioned += 1;
      const daysLate = Math.max(1, Math.ceil(Math.abs(daysLeft)));
      updatedEvents = pushEvent(
        updatedEvents,
        loan.id,
        'system_cron',
        'handed_over',
        'overdue',
        `Scheduler otomatis mendeteksi keterlambatan (${daysLate} hari melewati due_date).`,
        now
      );

      updatedNotifications = pushNotification(
        updatedNotifications,
        loan.borrower_id,
        'overdue_alert',
        loan.id,
        `Jatuh tempo "${title}" telah terlewat ${daysLate} hari. Segera kembalikan ke pemilik.`,
        now
      );

      if (copy) {
        updatedNotifications = pushNotification(
          updatedNotifications,
          copy.owner_id,
          'overdue_alert',
          loan.id,
          `Pinjaman "${title}" oleh peminjam melewati jatuh tempo (${daysLate} hari).`,
          now
        );
      }

      return { ...loan, status: 'overdue' as LoanStatus };
    }

    if (daysLeft <= 2) {
      const alreadyRemindedToday = updatedNotifications.some(
        (n) =>
          n.loan_id === loan.id &&
          n.type === 'due_soon' &&
          n.created_at.slice(0, 10) === now.slice(0, 10)
      );
      if (!alreadyRemindedToday) {
        remindersSent += 1;
        updatedNotifications = pushNotification(
          updatedNotifications,
          loan.borrower_id,
          'due_soon',
          loan.id,
          `Pengingat: Masa pinjam "${title}" akan berakhir pada ${loan.due_date.slice(0, 10)}.`,
          now
        );
      }
    }

    return loan;
  });

  return {
    overdueTransitioned,
    remindersSent,
    state: {
      ...state,
      loans: updatedLoans,
      users: updatedUsers,
      loan_events: updatedEvents,
      reputation_events: updatedReputationEvents,
      notifications: updatedNotifications,
    },
    ghostPenalties,
  };
}

export function advanceSimulatedClock(
  state: AppState,
  days: number
): { state: AppState; overdueTransitioned: number; remindersSent: number; ghostPenalties: number } {
  const nextNow = addDaysIso(state.simulated_now, days);
  const withNextClock: AppState = {
    ...state,
    simulated_now: nextNow,
  };
  return runOverdueCron(withNextClock);
}
