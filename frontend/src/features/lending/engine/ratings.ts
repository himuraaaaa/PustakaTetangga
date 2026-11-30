import { ActionResult, AppState } from '../../../types/p2p';
import { applyReputationChange } from './reputation';
import { pushNotification } from './utils';

export function rateLoan(
  state: AppState,
  actorId: string,
  loanId: string,
  score: number,
): ActionResult {
  const loan = state.loans.find((item) => item.id === loanId);
  if (!loan) return { ok: false, state, message: 'Transaksi pinjaman tidak ditemukan.' };
  const copy = state.book_copies.find((item) => item.id === loan.copy_id);
  if (!copy || copy.owner_id !== actorId) {
    return { ok: false, state, message: 'Hanya pemilik buku yang dapat memberi penilaian.' };
  }
  if (loan.status !== 'returned') {
    return { ok: false, state, message: 'Penilaian dapat diberikan setelah buku dikembalikan.' };
  }
  if (loan.owner_rating != null) {
    return { ok: false, state, message: 'Kamu sudah memberi penilaian untuk transaksi ini.' };
  }
  if (!Number.isInteger(score) || score < 1 || score > 5) {
    return { ok: false, state, message: 'Pilih penilaian dari 1 sampai 5.' };
  }
  const borrower = state.users.find((user) => user.id === loan.borrower_id);
  if (!borrower) return { ok: false, state, message: 'Data peminjam tidak ditemukan.' };

  const delta = score <= 2 ? -3 : score >= 4 ? 1 : 0;
  const change = applyReputationChange(
    state,
    borrower,
    actorId,
    loanId,
    'owner_rating',
    `Mendapat rating ${score}/5 dari pemilik.`,
    delta,
    true,
    state.simulated_now,
  );
  const loans = state.loans.map((item) =>
    item.id === loanId ? { ...item, owner_rating: score } : item
  );
  const notifications = pushNotification(
    state.notifications,
    borrower.id,
    'loan_rated',
    loanId,
    `Pemilik memberi rating ${score}/5. Perubahan reputasi: ${change.event.delta > 0 ? '+' : ''}${change.event.delta}.`,
    state.simulated_now,
  );
  return {
    ok: true,
    loanId,
    message: 'Penilaian berhasil disimpan.',
    state: {
      ...state,
      loans,
      users: state.users.map((user) =>
        user.id === borrower.id ? { ...user, reputation_score: change.score } : user
      ),
      reputation_events: [change.event, ...state.reputation_events],
      notifications,
    },
  };
}
