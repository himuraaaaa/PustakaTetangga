import { AlertTriangle, Check, Clock } from 'lucide-react';
import { Loan } from '../../types/p2p';
import { formatIdr } from '../../utils/format';

interface LoanDetailNoticesProps {
  loan: Loan;
  daysLate: number;
  suggestedCompensation: number;
}

export function LoanDetailNotices({
  loan,
  daysLate,
  suggestedCompensation,
}: LoanDetailNoticesProps) {
  return (
    <>
      {(loan.status === 'approved' || loan.status === 'handed_over') && (
        <div className="rounded-md border border-[#E6E4DD] bg-[#FAF9F5] p-3.5 space-y-2 text-xs">
          <p className="font-semibold text-zinc-900">Konfirmasi Serah-Terima</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <ConfirmationStatus label="Pemilik serahkan" confirmed={!!loan.owner_confirmed_at} />
            <ConfirmationStatus label="Peminjam terima" confirmed={!!loan.borrower_confirmed_at} />
          </div>
        </div>
      )}
      {loan.status === 'overdue' && (
        <div className="rounded-md border border-red-200 bg-red-50/70 px-3.5 py-2.5 text-xs text-red-800 flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 shrink-0 text-red-600" />
          <span>
            Terlambat {daysLate} hari · Saran uang pengganti{' '}
            <strong className="tabular-nums">{formatIdr(suggestedCompensation)}</strong>
          </span>
        </div>
      )}
      {loan.status === 'rejected' && loan.reject_reason && (
        <div className="rounded-md border border-rose-200 bg-rose-50/70 px-3.5 py-2.5 text-xs text-rose-800">
          <strong>Alasan ditolak:</strong> {loan.reject_reason}
        </div>
      )}
    </>
  );
}

function ConfirmationStatus({ label, confirmed }: { label: string; confirmed: boolean }) {
  return (
    <div className="flex items-center justify-between border-b border-zinc-200 pb-1.5">
      <span className="text-zinc-600">{label}</span>
      {confirmed ? (
        <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
          <Check className="h-3.5 w-3.5" />Sudah
        </span>
      ) : (
        <span className="inline-flex items-center gap-1 text-amber-700">
          <Clock className="h-3.5 w-3.5" />Menunggu
        </span>
      )}
    </div>
  );
}
