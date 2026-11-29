import { CheckCircle2, Cpu, Play, XCircle } from 'lucide-react';
import { AppState } from '../../types/p2p';
import { formatDateTimeId } from '../../utils/format';

export function ConcurrencySimulator({
  state,
  targetCopyId,
  eligibleCandidates,
  selectedCandidates,
  onCopyChange,
  onToggleCandidate,
  onRunConcurrency,
}: {
  state: AppState;
  targetCopyId: string;
  eligibleCandidates: AppState['users'];
  selectedCandidates: string[];
  onCopyChange: (copyId: string) => void;
  onToggleCandidate: (userId: string) => void;
  onRunConcurrency: (copyId: string, candidateIds: string[]) => void;
}) {
  return (
    <div className="lg:col-span-7 space-y-6">
      <div className="space-y-1.5 border-b border-[#E6E4DD] pb-4">
        <div className="flex items-center gap-2">
          <Cpu className="h-4 w-4 text-[#1D4ED8]" />
          <h2 className="font-display text-base font-bold text-zinc-900">
            Simulasi Konkurensi (Pencegahan Pinjam Ganda)
          </h2>
        </div>
        <p className="text-xs text-zinc-500 leading-relaxed">
          Menguji skenario N permintaan bersamaan terhadap satu eksemplar fisik. Sesuai transaksi{' '}
          <code className="font-mono text-zinc-800">SELECT ... FOR UPDATE</code> dan indeks{' '}
          <code className="font-mono text-zinc-800">uq_active_loan_per_copy</code>, hanya satu permintaan yang lolos.
        </p>
      </div>
      <div className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-zinc-700 mb-1.5">
            Pilih Eksemplar Target
          </label>
          <select
            value={targetCopyId}
            onChange={(event) => onCopyChange(event.target.value)}
            className="w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-[#1D4ED8] focus:outline-none"
          >
            {state.book_copies.map((copy) => {
              const book = state.books.find((candidateBook) => candidateBook.id === copy.book_id);
              const owner = state.users.find((candidateUser) => candidateUser.id === copy.owner_id);
              return (
                <option key={copy.id} value={copy.id}>
                  {book?.title} ({copy.id}) — Pemilik: {owner?.name} · Status: {copy.status}
                </option>
              );
            })}
          </select>
        </div>
        <div>
          <p className="text-xs font-medium text-zinc-700 mb-2">
            Peminjam yang Mengirim Request Bersamaan
          </p>
          <div className="flex flex-wrap gap-2">
            {eligibleCandidates.map((candidate) => {
              const isSelected = selectedCandidates.includes(candidate.id);
              return (
                <label
                  key={candidate.id}
                  className={`inline-flex items-center gap-2 rounded-md border px-3 py-2 text-xs font-medium cursor-pointer transition-colors ${
                    isSelected
                      ? 'border-[#1D4ED8] bg-blue-50/60 text-zinc-900'
                      : 'border-zinc-300 bg-white text-zinc-600'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={() => onToggleCandidate(candidate.id)}
                    className="h-3.5 w-3.5 rounded border-zinc-300 text-[#1D4ED8]"
                  />
                  <span>{candidate.name}</span>
                </label>
              );
            })}
          </div>
        </div>
        <button
          type="button"
          disabled={!targetCopyId || selectedCandidates.length < 2}
          onClick={() => onRunConcurrency(targetCopyId, selectedCandidates)}
          className="inline-flex items-center gap-2 rounded-md bg-[#1D4ED8] px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-40 cursor-pointer transition-colors"
        >
          <Play className="h-3.5 w-3.5" />
          <span>Jalankan Simulasi Request Ganda</span>
        </button>
      </div>
      {state.concurrency_logs.length > 0 && (
        <div className="space-y-3 pt-4 border-t border-[#E6E4DD]">
          <h3 className="font-display text-xs font-bold text-zinc-900">
            Hasil Eksekusi Simulasi Terakhir
          </h3>
          <div className="divide-y divide-[#E6E4DD] border-y border-[#E6E4DD]">
            {state.concurrency_logs.slice(0, 3).map((log) => (
              <div key={log.id} className="py-3.5 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-zinc-900">
                    {log.book_title} ({log.copy_id})
                  </span>
                  <span className="font-mono text-[11px] text-zinc-400 tabular-nums">
                    {formatDateTimeId(log.timestamp)}
                  </span>
                </div>
                <div className="space-y-1.5">
                  {log.results.map((result, index) => (
                    <div
                      key={`${log.id}-${result.user_id}-${index}`}
                      className="flex items-start gap-2 text-xs"
                    >
                      {result.success ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0 mt-0.5" />
                      ) : (
                        <XCircle className="h-4 w-4 text-rose-700 shrink-0 mt-0.5" />
                      )}
                      <div>
                        <span className="font-semibold text-zinc-900">{result.user_name}:</span>{' '}
                        <span className="text-zinc-600">{result.message}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
