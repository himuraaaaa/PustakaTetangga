import { Loan } from '../../types/p2p';
import { formatDateId } from '../../utils/format';
import { StatusFilter, LoanPerspective } from './loanTypes';

export const STATUS_TABS: { id: StatusFilter; label: string }[] = [
  { id: 'all', label: 'Semua' },
  { id: 'requested', label: 'Menunggu' },
  { id: 'approved', label: 'Siap Ketemu' },
  { id: 'handed_over', label: 'Dipinjam' },
  { id: 'overdue', label: 'Lewat Tempo' },
  { id: 'closed', label: 'Selesai' },
];

export function isOwnerLoanPendingAction(loan: Loan): boolean {
  if (loan.status === 'requested') return true;
  if (loan.status === 'handed_over' && loan.extension_requested) return true;
  if (loan.status === 'approved' && !loan.owner_confirmed_at) return true;
  return false;
}

export function getLoanBottomNote(
  loan: Loan,
  perspective: LoanPerspective,
  daysLate: number
): string {
  if (loan.status === 'approved') {
    if (perspective === 'borrower') {
      if (loan.owner_confirmed_at && !loan.borrower_confirmed_at) {
        return 'Sudah diserahkan pemilik Â· Siap kamu konfirmasi';
      }
      if (!loan.owner_confirmed_at && loan.borrower_confirmed_at) {
        return 'Sudah kamu konfirmasi Â· Menunggu pemilik menyerahkan';
      }
      return 'Disetujui pemilik Â· Siap ketemu serah-terima';
    }
    if (loan.owner_confirmed_at && !loan.borrower_confirmed_at) {
      return 'Sudah kamu serahkan Â· Menunggu konfirmasi peminjam';
    }
    if (!loan.owner_confirmed_at && loan.borrower_confirmed_at) {
      return 'Menunggu kamu serahkan Â· Sudah diterima peminjam';
    }
    return 'Disetujui Â· Siap ketemu serah-terima';
  }
  if (loan.status === 'handed_over') {
    const extNote = loan.extension_requested
      ? perspective === 'owner'
        ? ' Â· Peminjam minta +7 hari'
        : ' Â· Menunggu persetujuan +7 hari'
      : '';
    return `Kembali ${formatDateId(loan.due_date)}${extNote}`;
  }
  if (loan.status === 'overdue') {
    return `Terlambat ${daysLate} hari Â· Batas ${formatDateId(loan.due_date)}`;
  }
  if (loan.status === 'returned') {
    return `Dikembalikan ${formatDateId(loan.returned_at)}`;
  }
  if (loan.status === 'rejected' && loan.reject_reason) {
    return `Alasan: ${loan.reject_reason}`;
  }
  return `Durasi ${loan.duration_days} hari`;
}
