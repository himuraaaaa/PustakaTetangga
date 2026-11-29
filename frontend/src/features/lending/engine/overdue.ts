import { AppState, LoanStatus } from '../../../types/p2p';
import { addDaysIso, getBookTitleForCopy, pushEvent, pushNotification } from './utils';

export function runOverdueCron(state: AppState): {
  state: AppState;
  overdueTransitioned: number;
  remindersSent: number;
} {
  const now = state.simulated_now;
  let overdueTransitioned = 0;
  let remindersSent = 0;

  let updatedLoans = [...state.loans];
  let updatedEvents = [...state.loan_events];
  let updatedNotifications = [...state.notifications];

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
      loan_events: updatedEvents,
      notifications: updatedNotifications,
    },
  };
}

export function advanceSimulatedClock(
  state: AppState,
  days: number
): { state: AppState; overdueTransitioned: number; remindersSent: number } {
  const nextNow = addDaysIso(state.simulated_now, days);
  const withNextClock: AppState = {
    ...state,
    simulated_now: nextNow,
  };
  return runOverdueCron(withNextClock);
}
