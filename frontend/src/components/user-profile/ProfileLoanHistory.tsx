import { Award, BookOpen, CheckCircle2, Clock, Star } from 'lucide-react';
import { useState } from 'react';
import { getDaysDiff } from '../../engine/lendingEngine';
import { AppState, Loan } from '../../types/p2p';
import { formatDateId } from '../../utils/format';
import { ProfileMetrics } from '../../pages/user-profile/profileMetrics';
import { BookCover } from '../BookCover';
import { LoanStatusBadge } from '../LoanStatusBadge';

type HistoryTab = 'borrowed' | 'lent';

export function ProfileLoanHistory({
  state,
  metrics,
  historyTab,
  onHistoryTabChange,
  onNavigateCatalog,
  onRateLoan,
  fullWidth = false,
}: {
  state: AppState;
  metrics: ProfileMetrics;
  historyTab: HistoryTab;
  onHistoryTabChange: (tab: HistoryTab) => void;
  onNavigateCatalog: () => void;
  onRateLoan?: (loanId: string, score: number) => void;
  fullWidth?: boolean;
}) {
  const [ratingSelections, setRatingSelections] = useState<Record<string, string>>({});
  const activeLoans: Loan[] =
    historyTab === 'borrowed' ? metrics.borrowedLoans : metrics.lentLoans;
  return (
    <div className={fullWidth ? 'lg:col-span-12' : 'lg:col-span-7'}>
      <div className="border-b border-[#E6E4DD] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 pb-3 sm:pb-3">
          <Award className="h-4 w-4 text-[#E85D2A]" />
          <h3 className="font-display text-base font-bold text-zinc-900">
            Riwayat Pinjam-Meminjam
          </h3>
        </div>
        <div className="flex items-center gap-5">
          <button
            type="button"
            onClick={() => onHistoryTabChange('borrowed')}
            className={`pb-3 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer border-b-2 -mb-px ${
              historyTab === 'borrowed'
                ? 'border-[#1D4ED8] text-zinc-900 font-semibold'
                : 'border-transparent text-zinc-500 hover:text-zinc-900'
            }`}
          >
            Pernah Dipinjam ({metrics.borrowedLoans.length})
          </button>
          <button
            type="button"
            onClick={() => onHistoryTabChange('lent')}
            className={`pb-3 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer border-b-2 -mb-px ${
              historyTab === 'lent'
                ? 'border-[#1D4ED8] text-zinc-900 font-semibold'
                : 'border-transparent text-zinc-500 hover:text-zinc-900'
            }`}
          >
            Pernah Dipinjamkan ({metrics.lentLoans.length})
          </button>
        </div>
      </div>
      {activeLoans.length === 0 ? (
        <div className="py-12 text-center space-y-3 border-b border-[#E6E4DD]">
          <BookOpen className="mx-auto h-8 w-8 text-zinc-300" />
          <div className="space-y-1">
            <p className="font-display text-sm font-bold text-zinc-900">
              Belum ada riwayat di bagian ini
            </p>
            <p className="text-xs text-zinc-500">
              {historyTab === 'borrowed'
                ? 'Coba pinjam satu buku dari katalog komunitas untuk memulai.'
                : 'Bagikan buku dari rakmu agar pembaca lain bisa meminjam.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onNavigateCatalog}
            className="rounded-md bg-zinc-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-zinc-800 cursor-pointer"
          >
            Jelajahi Buku
          </button>
        </div>
      ) : (
        <div className="divide-y divide-[#E6E4DD] border-b border-[#E6E4DD]">
          {activeLoans.map((loan) => {
            const copy = state.book_copies.find((candidateCopy) => candidateCopy.id === loan.copy_id);
            const book = copy && state.books.find((candidateBook) => candidateBook.id === copy.book_id);
            const counterparty =
              historyTab === 'borrowed'
                ? state.users.find((candidateUser) => candidateUser.id === copy?.owner_id)
                : state.users.find((candidateUser) => candidateUser.id === loan.borrower_id);
            const reputationEvent = state.reputation_events.find(
              (event) => event.loan_id === loan.id
            );
            const returnedOnTime =
              loan.status === 'returned' &&
              loan.due_date &&
              loan.returned_at &&
              getDaysDiff(loan.returned_at, loan.due_date) <= 0;
            const lateDays =
              loan.status === 'returned' && loan.due_date && loan.returned_at
                ? Math.max(0, getDaysDiff(loan.returned_at, loan.due_date))
                : loan.status === 'overdue' && loan.due_date
                  ? Math.max(1, getDaysDiff(state.simulated_now, loan.due_date))
                  : 0;
            return (
              <div
                key={loan.id}
                className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  {book && (
                    <BookCover
                      title={book.title}
                      author={book.author}
                      coverUrl={book.cover_url}
                      accentHex={book.accent_hex}
                      size="sm"
                    />
                  )}
                  <div className="min-w-0 space-y-1">
                    <LoanStatusBadge status={loan.status} />
                    <h4 className="font-display text-sm font-bold text-zinc-900 truncate">
                      {book?.title ?? 'Judul Buku'}
                    </h4>
                    <p className="text-xs text-zinc-500">
                      {historyTab === 'borrowed' ? 'Dari' : 'Dipinjam oleh'}{' '}
                      <strong className="font-medium text-zinc-800">{counterparty?.name}</strong> ·{' '}
                      {formatDateId(loan.requested_at)}
                      {loan.due_date && ` · Batas ${formatDateId(loan.due_date)}`}
                    </p>
                  </div>
                </div>
                <div className="flex sm:flex-col items-center sm:items-end justify-between gap-1 shrink-0 text-xs">
                  {returnedOnTime && (
                    <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>Tepat Waktu</span>
                    </span>
                  )}
                  {lateDays > 0 && (
                    <span className="inline-flex items-center gap-1 font-medium text-red-700">
                      <Clock className="h-3.5 w-3.5" />
                      <span>Terlambat {lateDays} hari</span>
                    </span>
                  )}
                  {reputationEvent && (
                    <span
                      className={`font-mono font-bold tabular-nums ${
                        reputationEvent.delta > 0
                          ? 'text-emerald-700'
                          : reputationEvent.delta < 0
                            ? 'text-red-700'
                            : 'text-zinc-500'
                      }`}
                    >
                      Skor {reputationEvent.delta > 0
                        ? `+${reputationEvent.delta}`
                        : reputationEvent.delta}
                    </span>
                  )}
                  {loan.returned_at && (
                    <span className="font-mono text-[11px] text-zinc-400 tabular-nums">
                      Kembali {formatDateId(loan.returned_at)}
                    </span>
                  )}
                  {historyTab === 'lent' && loan.status === 'returned' && onRateLoan && (
                    loan.owner_rating != null ? (
                      <span className="inline-flex items-center gap-1 font-medium text-amber-700">
                        <Star className="h-3 w-3 fill-current" />
                        Penilaian diberikan: {loan.owner_rating}/5
                      </span>
                    ) : (
                      <div className="flex items-center gap-2">
                        <label htmlFor={`loan-rating-${loan.id}`} className="sr-only">
                          Nilai peminjam dari 1 sampai 5
                        </label>
                        <select
                          id={`loan-rating-${loan.id}`}
                          value={ratingSelections[loan.id] ?? ''}
                          onChange={(event) => setRatingSelections((current) => ({
                            ...current,
                            [loan.id]: event.target.value,
                          }))}
                          className="rounded border border-zinc-300 bg-white px-2 py-1 text-[11px] text-zinc-700"
                        >
                          <option value="">Pilih rating</option>
                          <option value="1">1 · Sangat buruk</option>
                          <option value="2">2 · Kurang</option>
                          <option value="3">3 · Cukup</option>
                          <option value="4">4 · Baik</option>
                          <option value="5">5 · Sangat baik</option>
                        </select>
                        <button
                          type="button"
                          disabled={!ratingSelections[loan.id]}
                          onClick={() => onRateLoan(loan.id, Number(ratingSelections[loan.id]))}
                          className="rounded bg-[#1D4ED8] px-2 py-1 text-[11px] font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          Kirim
                        </button>
                      </div>
                    )
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
