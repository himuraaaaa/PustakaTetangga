import { LENDING_CONFIG } from '../../engine/lendingEngine';
import { Loan } from '../../types/p2p';
import { LoanPerspective } from './loanTypes';
import { OwnerLoanActions } from './OwnerLoanActions';
import { ConfirmActionButton } from './ConfirmActionButton';

interface LoanDetailActionsProps {
  loan: Loan;
  perspective: LoanPerspective;
  onConfirmHandover: (loanId: string) => void;
  onCancel?: (loanId: string) => void;
  onRequestExtension?: (loanId: string) => void;
  onApprove?: (loanId: string) => void;
  onOpenReject?: (loanId: string) => void;
  onResolveExtension?: (loanId: string, approve: boolean) => void;
  onReturn?: (loanId: string) => void;
}

export function LoanDetailActions({
  loan,
  perspective,
  onConfirmHandover,
  onCancel,
  onRequestExtension,
  onApprove,
  onOpenReject,
  onResolveExtension,
  onReturn,
}: LoanDetailActionsProps) {
  const isOwnerView = perspective === 'owner';
  const canBorrowerConfirm =
    perspective === 'borrower' &&
    loan.status === 'approved' &&
    !loan.borrower_confirmed_at;

  return (
    <div className="flex flex-wrap items-center justify-end gap-2 pt-3 border-t border-[#F0EFE9]">
      {isOwnerView && (
        <OwnerLoanActions
          loan={loan}
          onApprove={onApprove}
          onOpenReject={onOpenReject}
          onConfirmHandover={onConfirmHandover}
          onResolveExtension={onResolveExtension}
          onReturn={onReturn}
          verbose
        />
      )}
      {(loan.status === 'requested' || loan.status === 'approved') &&
        perspective === 'borrower' &&
        onCancel && (
          <ConfirmActionButton
            title="Batalkan pengajuan pinjaman?"
            description="Pengajuan ini akan dibatalkan dan tidak bisa dilanjutkan kembali."
            confirmLabel="Ya, batalkan"
            confirmTone="danger"
            className="rounded-md border border-zinc-300 bg-white px-3.5 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-50 cursor-pointer"
            onConfirm={() => onCancel(loan.id)}
          >
            Batalkan Pengajuan
          </ConfirmActionButton>
        )}
      {canBorrowerConfirm && (
        <ConfirmActionButton
          title="Konfirmasi penerimaan buku"
          description="Lanjutkan hanya jika buku sudah benar-benar diterima. Pinjaman dimulai setelah pemilik dan peminjam sama-sama mengonfirmasi serah-terima."
          confirmLabel="Ya, saya sudah menerima"
          confirmTone="success"
          className="rounded-md bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800 cursor-pointer"
          onConfirm={() => onConfirmHandover(loan.id)}
        >
          Saya Sudah Terima Buku
        </ConfirmActionButton>
      )}
      {loan.status === 'handed_over' &&
        perspective === 'borrower' &&
        loan.extended_count < LENDING_CONFIG.MAX_EXTENSIONS &&
        !loan.extension_requested &&
        onRequestExtension && (
          <button type="button" onClick={() => onRequestExtension(loan.id)} className="rounded-md border border-blue-300 bg-white px-3.5 py-2 text-xs font-semibold text-[#1D4ED8] hover:bg-blue-50 cursor-pointer">
            Minta Tambah +7 Hari
          </button>
        )}
    </div>
  );
}
