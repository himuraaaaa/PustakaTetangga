import { AlertTriangle, Check, Clock } from 'lucide-react';
import { LENDING_CONFIG } from '../../engine/lendingEngine';
import { Loan } from '../../types/p2p';
import { formatIdr } from '../../utils/format';

export function LoanStatusPanels({
  loan,
  daysLate,
  suggestedCompensation,
}: {
  loan: Loan;
  daysLate: number;
  suggestedCompensation: number;
}) {
  return (
    <>
      {(loan.status === 'approved' || loan.status === 'handed_over') && (
        <div className="space-y-2 rounded-md border border-[#E6E4DD] bg-[#FAF9F5] p-4">
          <p className="font-display text-xs font-bold text-zinc-900">
            Konfirmasi Serah-Terima Tatap Muka
          </p>
          <p className="text-xs text-zinc-500">
            Masa pinjam baru dihitung setelah pemilik menyerahkan dan peminjam mengonfirmasi penerimaan buku.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 text-xs">
            <HandoverConfirmation
              label="Dari Pemilik"
              confirmed={loan.owner_confirmed_at}
              done="Sudah Diserahkan"
            />
            <HandoverConfirmation
              label="Dari Peminjam"
              confirmed={loan.borrower_confirmed_at}
              done="Sudah Diterima"
            />
          </div>
        </div>
      )}
      {loan.status === 'rejected' && loan.reject_reason && (
        <div className="rounded-md border border-rose-200 bg-rose-50/70 p-4 text-sm text-rose-900">
          <p className="font-semibold text-xs text-rose-800 mb-1">
            Alasan dari Pemilik Buku
          </p>
          <p>{loan.reject_reason}</p>
        </div>
      )}
      {loan.status === 'overdue' && (
        <div className="rounded-md border border-red-200 bg-red-50/70 p-4 space-y-2 text-sm text-red-950">
          <div className="flex items-center gap-2 font-semibold text-red-800">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>Terlambat {daysLate} Hari dari Tanggal Kembali</span>
          </div>
          <p className="text-xs text-red-900 leading-relaxed">
            Saran uang pengganti keterlambatan:{' '}
            <strong className="font-mono tabular-nums">
              {formatIdr(suggestedCompensation)}
            </strong>{' '}
            ({formatIdr(LENDING_CONFIG.SUGGESTED_COMPENSATION_PER_DAY_IDR)}/hari).
            Nominal ini hanya saran dan diselesaikan langsung antar pembaca di luar aplikasi.
          </p>
        </div>
      )}
    </>
  );
}

function HandoverConfirmation({
  label,
  confirmed,
  done,
}: {
  label: string;
  confirmed: string | null;
  done: string;
}) {
  return (
    <div className="flex items-center justify-between border-b border-zinc-200 pb-2">
      <span className="text-zinc-600">{label}</span>
      {confirmed ? (
        <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
          <Check className="h-3.5 w-3.5" />
          {done}
        </span>
      ) : (
        <span className="inline-flex items-center gap-1 text-amber-700">
          <Clock className="h-3.5 w-3.5" />
          Belum
        </span>
      )}
    </div>
  );
}
