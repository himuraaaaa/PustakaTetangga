import { LoanStatus } from '../../../types/p2p';

export const LENDING_CONFIG = {
  INITIAL_REPUTATION: 100,
  REP_ON_TIME: 2,
  REP_LATE_BASE: -5,
  REP_LATE_PER_DAY: -1,
  REP_LATE_TOTAL_MAX: -15,
  MAX_REPUTATION_SCORE: 110,
  MAX_DAILY_REPUTATION_RECOVERY: 4,
  REPUTATION_PAIR_COOLDOWN_DAYS: 30,
  DEFAULT_DURATION_DAYS: 14,
  MAX_EXTENSIONS: 1,
  EXTENSION_DAYS: 7,
  SUGGESTED_COMPENSATION_PER_DAY_IDR: 2500,
} as const;

export const ACTIVE_LOAN_STATUSES: LoanStatus[] = [
  'requested',
  'approved',
  'handed_over',
  'overdue',
];
