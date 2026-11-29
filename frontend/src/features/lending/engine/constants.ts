import { LoanStatus } from '../../../types/p2p';

export const LENDING_CONFIG = {
  INITIAL_REPUTATION: 100,
  REP_ON_TIME: 2,
  REP_LATE_BASE: -5,
  REP_LATE_PER_DAY: -1,
  MAX_ACTIVE_LOANS_PER_USER: 3,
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
