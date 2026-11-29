import { LENDING_CONFIG } from '../../engine/lendingEngine';
import { Loan } from '../../types/p2p';
import { ConfirmActionButton } from '../loans/ConfirmActionButton';

interface LoanDetailActionsProps {
  loan: Loan;
  isOwner: boolean;
  isBorrower: boolean;
  onApprove: (loanId: string) => void;
  onOpenReject: (loanId: string) => void;
  onCancel: (loanId: string) => void;
  onConfirmHandover: (loanId: string) => void;
  onRequestExtension: (loanId: string) => void;
  onResolveExtension: (loanId: string, approve: boolean) => void;
  onReturn: (loanId: string) => void;
}

export function LoanDetailActions({
  loan,
  isOwner,
  isBorrower,
  onApprove,
  onOpenReject,
  onCancel,
  onConfirmHandover,
  onRequestExtension,
  onResolveExtension,
  onReturn,
}: LoanDetailActionsProps) {
  return (
    <div className="flex flex-wrap items-center gap-2 pb-4 border-b border-[#E6E4DD]">
      {loan.status === 'requested' && isOwner && (
        <>
          <button
            type="button"
            onClick={() => onApprove(loan.id)}
            className="rounded-md bg-[#1D4ED8] px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 transition-colors cursor-pointer whitespace-nowrap"
          >
            Terima Permintaan
          </button>
          <button
            type="button"
            onClick={() => onOpenReject(loan.id)}
            className="rounded-md border border-rose-300 bg-white px-4 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50 transition-colors cursor-pointer whitespace-nowrap"
          >
            Tolak
          </button>
        </>
      )}
      {(loan.status === 'requested' || loan.status === 'approved') && isBorrower && (
        <ConfirmActionButton
          title="Batalkan pengajuan pinjaman?"
          description="Pengajuan ini akan dibatalkan dan tidak bisa dilanjutkan kembali."
          confirmLabel="Ya, batalkan"
          confirmTone="danger"
          className="rounded-md border border-zinc-300 bg-white px-4 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 transition-colors cursor-pointer whitespace-nowrap"
          onConfirm={() => onCancel(loan.id)}
        >
          Batalkan Pengajuan
        </ConfirmActionButton>
      )}
      {loan.status === 'approved' &&
        ((isOwner && !loan.owner_confirmed_at) ||
          (isBorrower && !loan.borrower_confirmed_at)) && (
          <ConfirmActionButton
            title={isOwner ? 'Konfirmasi serah-terima buku' : 'Konfirmasi penerimaan buku'}
            description={isOwner
              ? 'Lanjutkan hanya jika buku sudah benar-benar diserahkan kepada peminjam.'
              : 'Lanjutkan hanya jika buku sudah benar-benar diterima. Pinjaman dimulai setelah pemilik dan peminjam sama-sama mengonfirmasi serah-terima.'}
            confirmLabel={isOwner ? 'Ya, buku sudah diserahkan' : 'Ya, saya sudah menerima'}
            confirmTone="success"
            className="rounded-md bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800 transition-colors cursor-pointer whitespace-nowrap"
            onConfirm={() => onConfirmHandover(loan.id)}
          >
            {isOwner ? 'Saya Sudah Serahkan Buku' : 'Saya Sudah Terima Buku'}
          </ConfirmActionButton>
        )}
      {loan.status === 'handed_over' &&
        isBorrower &&
        loan.extended_count < LENDING_CONFIG.MAX_EXTENSIONS &&
        !loan.extension_requested && (
          <button
            type="button"
            onClick={() => onRequestExtension(loan.id)}
            className="rounded-md border border-blue-300 bg-white px-4 py-2 text-xs font-semibold text-[#1D4ED8] hover:bg-blue-50 transition-colors cursor-pointer whitespace-nowrap"
          >
            Minta Tambah Waktu (+7 Hari)
          </button>
        )}
      {loan.status === 'handed_over' && isOwner && loan.extension_requested && (
        <>
          <button
            type="button"
            onClick={() => onResolveExtension(loan.id, true)}
            className="rounded-md bg-[#1D4ED8] px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 transition-colors cursor-pointer whitespace-nowrap"
          >
            Setujui Tambah Waktu (+7 Hari)
          </button>
          <button
            type="button"
            onClick={() => onResolveExtension(loan.id, false)}
            className="rounded-md border border-zinc-300 px-4 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 transition-colors cursor-pointer whitespace-nowrap"
          >
            Tolak
          </button>
        </>
      )}
      {(loan.status === 'handed_over' || loan.status === 'overdue') && isOwner && (
        <ConfirmActionButton
          title="Konfirmasi buku sudah kembali"
          description="Pastikan buku sudah diterima kembali. Konfirmasi ini akan menyelesaikan pinjaman dan menghitung reputasi peminjam."
          confirmLabel="Ya, buku sudah kembali"
          confirmTone="dark"
          className="rounded-md bg-zinc-900 px-4 py-2 text-xs font-semibold text-white hover:bg-zinc-800 transition-colors cursor-pointer whitespace-nowrap"
          onConfirm={() => onReturn(loan.id)}
        >
          Buku Sudah Kembali
        </ConfirmActionButton>
      )}
    </div>
  );
}
