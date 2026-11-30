import { AppState, ReputationEvent, User } from '../../../types/p2p';
import { LENDING_CONFIG } from './constants';
import { uid } from './utils';

export interface ReputationTier {
  name: string;
  maxActiveLoans: number;
}

export function getReputationTier(score: number): ReputationTier {
  if (score >= 100) return { name: 'Terpercaya', maxActiveLoans: 3 };
  if (score >= 90) return { name: 'Baik', maxActiveLoans: 2 };
  if (score >= 60) return { name: 'Perlu perhatian', maxActiveLoans: 1 };
  return { name: 'Berisiko', maxActiveLoans: 0 };
}

export function applyReputationChange(
  state: AppState,
  user: User,
  counterpartyId: string,
  loanId: string,
  eventType: string,
  reason: string,
  proposedDelta: number,
  pairLimited: boolean,
  at: string,
): { score: number; event: ReputationEvent } {
  let pairCounted = false;
  if (pairLimited) {
    const now = new Date(at).getTime();
    const cooldown = LENDING_CONFIG.REPUTATION_PAIR_COOLDOWN_DAYS * 24 * 60 * 60 * 1000;
    const alreadyCounted = state.reputation_events.some((event) => {
      if (!event.pair_counted || event.loan_id === loanId) return false;
      const samePair =
        (event.user_id === user.id && event.counterparty_id === counterpartyId) ||
        (event.user_id === counterpartyId && event.counterparty_id === user.id);
      const age = now - new Date(event.created_at).getTime();
      return samePair && age >= 0 && age < cooldown;
    });
    pairCounted = !alreadyCounted;
    if (alreadyCounted) {
      proposedDelta = 0;
      reason += ' Tidak dihitung karena transaksi dengan akun ini sudah memberi poin dalam 30 hari terakhir.';
    }
  }

  if (proposedDelta > 0) {
    const day = at.slice(0, 10);
    const earnedToday = state.reputation_events
      .filter((event) =>
        event.user_id === user.id &&
        event.event_type !== 'migration_clamp' &&
        event.delta > 0 &&
        event.created_at.slice(0, 10) === day
      )
      .reduce((sum, event) => sum + event.delta, 0);
    const remaining = Math.max(0, LENDING_CONFIG.MAX_DAILY_REPUTATION_RECOVERY - earnedToday);
    if (proposedDelta > remaining) {
      proposedDelta = remaining;
      reason += ' Pemulihan dibatasi maksimal +4 poin per hari.';
    }
  }

  const score = Math.max(
    0,
    Math.min(LENDING_CONFIG.MAX_REPUTATION_SCORE, user.reputation_score + proposedDelta),
  );
  const delta = score - user.reputation_score;
  if (delta === 0 && user.reputation_score === LENDING_CONFIG.MAX_REPUTATION_SCORE) {
    reason += ' Skor sudah mencapai batas maksimal.';
  }
  return {
    score,
    event: {
      id: uid('rep'),
      user_id: user.id,
      loan_id: loanId,
      counterparty_id: counterpartyId,
      event_type: eventType,
      delta,
      score_before: user.reputation_score,
      score_after: score,
      pair_counted: pairCounted,
      reason,
      created_at: at,
    },
  };
}
