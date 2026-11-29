import type { AppState } from '../../types/p2p';
import { formatDateId } from '../../utils/format';
import { LoanStatusBadge } from '../LoanStatusBadge';

interface AdminLoansTableProps {
  state: AppState;
}

export function AdminLoansTable({ state }: AdminLoansTableProps) {
  return (
    <div>
      <div className="border-b border-[#E6E4DD] pb-3">
        <h2 className="font-display text-base font-bold text-zinc-900">
          Pantauan Peminjaman Komunitas
        </h2>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-[#E6E4DD] text-zinc-500">
              <th className="py-3 pr-4 font-medium">Judul Buku</th>
              <th className="py-3 px-4 font-medium">Pemilik → Peminjam</th>
              <th className="py-3 px-4 font-medium">Status</th>
              <th className="py-3 pl-4 font-medium text-right">Batas Kembali</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E6E4DD]">
            {state.loans.map((loan) => {
              const loanCopy = state.book_copies.find((copy) => copy.id === loan.copy_id);
              const loanBook = loanCopy
                ? state.books.find((book) => book.id === loanCopy.book_id)
                : undefined;
              const copyOwner = loanCopy
                ? state.users.find((user) => user.id === loanCopy.owner_id)
                : undefined;
              const loanBorrower = state.users.find((user) => user.id === loan.borrower_id);
              return (
                <tr key={loan.id} className="hover:bg-[#FAF9F5]">
                  <td className="py-3 pr-4 font-medium text-zinc-900">{loanBook?.title}</td>
                  <td className="py-3 px-4 text-zinc-600">
                    {copyOwner?.name} → {loanBorrower?.name}
                  </td>
                  <td className="py-3 px-4"><LoanStatusBadge status={loan.status} /></td>
                  <td className="py-3 pl-4 text-right font-mono text-zinc-600 tabular-nums">
                    {formatDateId(loan.due_date)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
