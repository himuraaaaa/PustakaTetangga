export type UserRole = 'guest' | 'member' | 'admin';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  city: string;
  reputation_score: number;
  created_at: string;
}

export interface Category {
  id: string;
  name: string;
}

export interface Book {
  id: string;
  isbn: string;
  title: string;
  author: string;
  cover_url: string | null;
  accent_hex: string;
  synopsis: string;
  category_id: string;
}

export type CopyCondition = 'Baru' | 'Baik' | 'Cukup';
export type CopyStatus = 'available' | 'borrowed' | 'unavailable';

export interface BookCopy {
  id: string;
  book_id: string;
  owner_id: string;
  holder_id: string;
  condition: CopyCondition;
  status: CopyStatus;
  notes?: string;
}

export type LoanStatus =
  | 'requested'
  | 'approved'
  | 'handed_over'
  | 'returned'
  | 'rejected'
  | 'cancelled'
  | 'overdue'
  | 'disputed';

export interface Loan {
  id: string;
  copy_id: string;
  borrower_id: string;
  status: LoanStatus;
  duration_days: number;
  requested_at: string;
  approved_at: string | null;
  owner_confirmed_at: string | null;
  borrower_confirmed_at: string | null;
  handed_over_at: string | null;
  due_date: string | null;
  returned_at: string | null;
  extended_count: number;
  extension_requested: boolean;
  reject_reason: string | null;
  owner_rating?: number | null;
}

export interface LoanEvent {
  id: string;
  loan_id: string;
  actor_id: string; // user id or 'system_cron'
  from_status: LoanStatus | null;
  to_status: LoanStatus;
  note: string;
  created_at: string;
}

export interface WaitlistEntry {
  id: string;
  copy_id: string;
  user_id: string;
  created_at: string;
  notified_at: string | null;
}

export interface ReputationEvent {
  id: string;
  user_id: string;
  loan_id: string | null;
  counterparty_id?: string | null;
  event_type?: string;
  delta: number;
  score_before?: number | null;
  score_after?: number | null;
  pair_counted?: boolean;
  reason: string;
  created_at: string;
}

export type NotificationType =
  | 'loan_requested'
  | 'loan_approved'
  | 'loan_rejected'
  | 'loan_cancelled'
  | 'handover_partial'
  | 'handover_complete'
  | 'extension_requested'
  | 'extension_approved'
  | 'extension_rejected'
  | 'loan_returned'
  | 'loan_rated'
  | 'reputation_changed'
  | 'waitlist_available'
  | 'due_soon'
  | 'overdue_alert';

export interface Notification {
  id: string;
  user_id: string;
  type: NotificationType;
  loan_id: string | null;
  message: string;
  read_at: string | null;
  created_at: string;
}

export interface ConcurrencyAttemptResult {
  user_id: string;
  user_name: string;
  success: boolean;
  message: string;
  loan_id: string | null;
}

export interface ConcurrencyLog {
  id: string;
  timestamp: string;
  copy_id: string;
  book_title: string;
  winner_user_id: string | null;
  results: ConcurrencyAttemptResult[];
}

export interface AppState {
  users: User[];
  categories: Category[];
  books: Book[];
  book_copies: BookCopy[];
  loans: Loan[];
  loan_events: LoanEvent[];
  waitlists: WaitlistEntry[];
  waitlist_counts?: Record<string, number>;
  waitlist_positions?: Record<string, number>;
  reputation_events: ReputationEvent[];
  notifications: Notification[];
  concurrency_logs: ConcurrencyLog[];
  simulated_now: string;
  active_user_id: string;
}

export interface ActionResult {
  ok: boolean;
  state: AppState;
  message: string;
  loanId?: string;
}
