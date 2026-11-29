import {
  AlertTriangle,
  Ban,
  CheckCircle2,
  Clock,
  Handshake,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import { Loan, LoanStatus } from '../../types/p2p';
import { LOAN_STATUS_META } from '../../utils/format';

export function LoanStatusBadge({ status }: { status: LoanStatus }) {
  const meta = LOAN_STATUS_META[status];

  const Icon = {
    requested: Clock,
    approved: Handshake,
    handed_over: CheckCircle2,
    returned: RotateCcw,
    rejected: XCircle,
    cancelled: Ban,
    overdue: AlertTriangle,
    disputed: AlertTriangle,
  }[status];

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap shrink-0 ${meta.badgeClass}`}
    >
      <Icon className="h-3 w-3 shrink-0" />
      <span>{meta.badgeLabel}</span>
    </span>
  );
}

const HAPPY_STEPS: { key: LoanStatus; label: string }[] = [
  { key: 'requested', label: 'Diajukan' },
  { key: 'approved', label: 'Siap Ketemu' },
  { key: 'handed_over', label: 'Dipinjam' },
  { key: 'returned', label: 'Dikembalikan' },
];

export function LoanStateProgress({ loan }: { loan: Loan }) {
  const isRejected = loan.status === 'rejected';
  const isCancelled = loan.status === 'cancelled';
  const isOverdue = loan.status === 'overdue';

  const activeIndex = (() => {
    if (loan.status === 'requested') return 0;
    if (loan.status === 'approved') return 1;
    if (loan.status === 'handed_over' || isOverdue) return 2;
    if (loan.status === 'returned') return 3;
    if (isRejected) return 0;
    if (isCancelled) return loan.approved_at ? 1 : 0;
    return 0;
  })();

  return (
    <div className="flex flex-wrap items-center gap-2 text-xs">
      {HAPPY_STEPS.map((step, idx) => {
        const isDone = idx < activeIndex || (loan.status === 'returned' && idx === 3);
        const isCurrent =
          (idx === activeIndex && loan.status !== 'returned' && !isRejected && !isCancelled) ||
          (isOverdue && step.key === 'handed_over');

        let textClass = 'text-zinc-300';
        if (isDone) textClass = 'text-emerald-700 font-medium';
        if (isCurrent) {
          textClass = isOverdue
            ? 'text-red-700 font-semibold underline decoration-red-300 underline-offset-4'
            : 'text-[#1D4ED8] font-semibold underline decoration-blue-300 underline-offset-4';
        }

        const label =
          isOverdue && step.key === 'handed_over' ? 'Lewat Tempo' : step.label;

        return (
          <div key={step.key} className="flex items-center gap-2">
            <span className={`text-[11px] whitespace-nowrap ${textClass}`}>
              {label}
            </span>
            {idx < HAPPY_STEPS.length - 1 && (
              <span className="text-zinc-300 select-none" aria-hidden="true">
                /
              </span>
            )}
          </div>
        );
      })}
      {(isRejected || isCancelled) && (
        <>
          <span className="text-rose-300 select-none" aria-hidden="true">
            /
          </span>
          <span className="text-[11px] font-semibold text-rose-700 whitespace-nowrap underline decoration-rose-300 underline-offset-4">
            {isRejected ? 'Ditolak' : 'Dibatalkan'}
          </span>
        </>
      )}
    </div>
  );
}
