import { OwnerLoanActionsProps } from './loanTypes';
import { ConfirmActionButton } from './ConfirmActionButton';

export function OwnerLoanActions({
  loan,
  onApprove,
  onOpenReject,
  onConfirmHandover,
  onResolveExtension,
  onReturn,
  verbose = false,
}: OwnerLoanActionsProps) {
  return (
    <>
      {loan.status === 'requested' && (
        <>
          {onOpenReject && (
            <button type="button" onClick={() => onOpenReject(loan.id)} className="rounded-md border border-rose-300 bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 cursor-pointer whitespace-nowrap">
              Tolak
            </button>
          )}
          {onApprove && (
            <button type="button" onClick={() => onApprove(loan.id)} className="rounded-md bg-[#1D4ED8] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-800 cursor-pointer whitespace-nowrap">
              {verbose ? 'Terima Permintaan' : 'Terima'}
            </button>
          )}
        </>
      )}
      {loan.status === 'approved' && !loan.owner_confirmed_at && (
        <ConfirmActionButton
          title="Konfirmasi serah-terima buku"
          description="Lanjutkan hanya jika buku sudah benar-benar diserahkan kepada peminjam."
          confirmLabel="Ya, buku sudah diserahkan"
          confirmTone="success"
          className="rounded-md bg-emerald-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 cursor-pointer whitespace-nowrap"
          onConfirm={() => onConfirmHandover(loan.id)}
        >
          {verbose ? 'Saya Sudah Serahkan Buku' : 'Serahkan Buku'}
        </ConfirmActionButton>
      )}
      {loan.status === 'handed_over' && loan.extension_requested && onResolveExtension && (
        <>
          <button type="button" onClick={() => onResolveExtension(loan.id, false)} className="rounded-md border border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50 cursor-pointer whitespace-nowrap">
            {verbose ? 'Tolak Tambah Waktu' : 'Tolak +7 Hari'}
          </button>
          <button type="button" onClick={() => onResolveExtension(loan.id, true)} className="rounded-md bg-[#1D4ED8] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-800 cursor-pointer whitespace-nowrap">
            {verbose ? 'Setujui Tambah +7 Hari' : 'Setujui +7 Hari'}
          </button>
        </>
      )}
      {(loan.status === 'handed_over' || loan.status === 'overdue') && onReturn && (
        <ConfirmActionButton
          title="Konfirmasi buku sudah kembali"
          description="Pastikan buku sudah diterima kembali. Konfirmasi ini akan menyelesaikan pinjaman dan menghitung reputasi peminjam."
          confirmLabel="Ya, buku sudah kembali"
          confirmTone="dark"
          className="rounded-md bg-zinc-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-zinc-800 cursor-pointer whitespace-nowrap"
          onConfirm={() => onReturn(loan.id)}
        >
          {verbose ? 'Buku Sudah Kembali' : 'Buku Kembali'}
        </ConfirmActionButton>
      )}
    </>
  );
}
