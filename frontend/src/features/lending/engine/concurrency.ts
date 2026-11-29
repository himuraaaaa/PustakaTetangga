import { ActionResult, AppState, ConcurrencyAttemptResult } from '../../../types/p2p';
import { LENDING_CONFIG } from './constants';
import { getBookTitleForCopy, uid } from './utils';
import { requestLoan } from './loanRequest';

export function runConcurrencySimulation(
  state: AppState,
  copyId: string,
  candidateUserIds: string[]
): ActionResult {
  const copy = state.book_copies.find((c) => c.id === copyId);
  if (!copy) return { ok: false, state, message: 'Eksemplar tidak ditemukan.' };

  const title = getBookTitleForCopy(state, copyId);
  let nextState = state;
  let winnerUserId: string | null = null;
  const results: ConcurrencyAttemptResult[] = [];

  for (const userId of candidateUserIds) {
    const user = nextState.users.find((u) => u.id === userId);
    const userName = user ? user.name : userId;

    const attempt = requestLoan(nextState, userId, copyId, LENDING_CONFIG.DEFAULT_DURATION_DAYS);
    if (attempt.ok) {
      nextState = attempt.state;
      winnerUserId = userId;
      results.push({
        user_id: userId,
        user_name: userName,
        success: true,
        message: 'BERHASIL — Memperoleh lock SELECT ... FOR UPDATE & lolos constraint uq_active_loan_per_copy.',
        loan_id: attempt.loanId || null,
      });
    } else {
      results.push({
        user_id: userId,
        user_name: userName,
        success: false,
        message: `DITOLAK — ${attempt.message}`,
        loan_id: null,
      });
    }
  }

  const logEntry = {
    id: uid('sim'),
    timestamp: state.simulated_now,
    copy_id: copyId,
    book_title: title,
    winner_user_id: winnerUserId,
    results,
  };

  return {
    ok: true,
    message: winnerUserId
      ? `Simulasi selesai: hanya 1 permintaan berhasil mengunci "${title}", sisanya ditolak.`
      : `Simulasi selesai: seluruh permintaan ditolak karena constraint aktif.`,
    state: {
      ...nextState,
      concurrency_logs: [logEntry, ...nextState.concurrency_logs].slice(0, 10),
    },
  };
}
