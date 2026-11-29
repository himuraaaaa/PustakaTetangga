import { History, Users } from 'lucide-react';
import { AppState, Loan, User, WaitlistEntry } from '../../types/p2p';
import { formatDateId } from '../../utils/format';
import { LoanStatusBadge } from '../LoanStatusBadge';
import { getLoanBottomNote, OwnerLoanActions } from '../LoanTransactionsSection';

interface Props {
  state: AppState;
  copyId: string;
  activeLoan?: Loan;
  activeBorrower?: User;
  activeDaysLate: number;
  waitlistEntries: WaitlistEntry[];
  closedLoans: Loan[];
  onOpenLoanDetail: (loanId: string) => void;
  onApprove: (loanId: string) => void;
  onOpenReject: (loanId: string) => void;
  onConfirmHandover: (loanId: string) => void;
  onResolveExtension: (loanId: string, approve: boolean) => void;
  onReturn: (loanId: string) => void;
}

export function CopyLoanPanels(props: Props) {
  const { state, copyId, activeLoan, activeBorrower, activeDaysLate, waitlistEntries,
    closedLoans, onOpenLoanDetail, onApprove, onOpenReject,
    onConfirmHandover, onResolveExtension, onReturn } = props;
  const waitlistCount = state.waitlist_counts?.[copyId] ?? waitlistEntries.length;
  return (
    <div className="lg:col-span-5 space-y-4">
      {activeLoan && (
        <section className="rounded-lg border border-[#E6E4DD] bg-[#FAF9F5] p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-sm font-bold text-zinc-900">Transaksi Aktif</h3>
            <LoanStatusBadge status={activeLoan.status} />
          </div>
          <div className="space-y-1 text-xs">
            <p className="text-zinc-700">Peminjam: <strong className="text-zinc-900">{activeBorrower?.name ?? '—'}</strong>{activeBorrower?.city ? ` · ${activeBorrower.city}` : ''}</p>
            <p className={activeLoan.status === 'overdue' ? 'font-semibold text-red-700' : 'text-zinc-600'}>{getLoanBottomNote(activeLoan, 'owner', activeDaysLate)}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#E6E4DD]">
            <OwnerLoanActions loan={activeLoan} onApprove={onApprove} onOpenReject={onOpenReject} onConfirmHandover={onConfirmHandover} onResolveExtension={onResolveExtension} onReturn={onReturn} />
            <button type="button" onClick={() => onOpenLoanDetail(activeLoan.id)} className="rounded-md border border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50 cursor-pointer">Detail Transaksi</button>
          </div>
        </section>
      )}
      <section className="rounded-lg border border-[#E6E4DD] bg-white overflow-hidden">
        <div className="border-b border-[#E6E4DD] bg-[#FAF9F5] px-4 py-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2"><Users className="h-4 w-4 text-[#1D4ED8]" /><h3 className="font-display text-sm font-bold text-zinc-900">Daftar Tunggu</h3></div>
          <span className="text-xs text-zinc-500 tabular-nums">{waitlistCount} orang</span>
        </div>
        {waitlistCount === 0 ? <p className="p-4 text-xs text-zinc-500">Belum ada pembaca di daftar tunggu untuk buku ini.</p> : state.waitlist_counts !== undefined ? (
          <p className="p-4 text-xs text-zinc-500">Ada {waitlistCount} pembaca dalam daftar tunggu. Nama penunggu tidak ditampilkan oleh API.</p>
        ) : waitlistEntries.length === 0 ? (
          <p className="p-4 text-xs text-zinc-500">Belum ada pembaca di daftar tunggu untuk buku ini.</p>
        ) : (
          <div className="divide-y divide-[#F0EFE9]">
            {waitlistEntries.map((entry, index) => {
              const waitingUser = state.users.find((user) => user.id === entry.user_id);
              return <div key={entry.id} className="px-4 py-2.5 flex items-center justify-between text-xs"><span className="font-medium text-zinc-800">#{index + 1} · {waitingUser?.name ?? 'Pembaca'}</span><span className="text-zinc-400 tabular-nums">{formatDateId(entry.created_at)}</span></div>;
            })}
          </div>
        )}
      </section>
      <section className="rounded-lg border border-[#E6E4DD] bg-white overflow-hidden">
        <div className="border-b border-[#E6E4DD] bg-[#FAF9F5] px-4 py-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2"><History className="h-4 w-4 text-zinc-500" /><h3 className="font-display text-sm font-bold text-zinc-900">Riwayat Peminjaman Buku Ini</h3></div>
          <span className="text-xs text-zinc-500 tabular-nums">{closedLoans.length}</span>
        </div>
        {closedLoans.length === 0 ? <p className="p-4 text-xs text-zinc-500">Belum ada riwayat peminjaman selesai untuk buku ini.</p> : (
          <div className="divide-y divide-[#F0EFE9]">
            {closedLoans.map((loan) => {
              const borrower = state.users.find((user) => user.id === loan.borrower_id);
              return <button key={loan.id} type="button" onClick={() => onOpenLoanDetail(loan.id)} className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-[#FAF9F5] cursor-pointer"><div className="min-w-0"><p className="text-xs font-semibold text-zinc-900 truncate">{borrower?.name ?? 'Peminjam'}</p><p className="text-[11px] text-zinc-500 tabular-nums">{getLoanBottomNote(loan, 'owner', 0)}</p></div><LoanStatusBadge status={loan.status} /></button>;
            })}
          </div>
        )}
      </section>
    </div>
  );
}
