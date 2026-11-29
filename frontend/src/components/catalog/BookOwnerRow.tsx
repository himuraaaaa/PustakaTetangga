import { Clock, MapPin, Users } from 'lucide-react';
import { getActiveLoanForCopy } from '../../engine/lendingEngine';
import type { AppState, BookCopy } from '../../types/p2p';

interface Props {
  state: AppState;
  copy: BookCopy;
  activeUserId?: string;
  durationDays: number;
  onRequestLoan: (copyId: string, durationDays: number) => void;
  onJoinWaitlist: (copyId: string) => void;
  onLeaveWaitlist: (copyId: string) => void;
  onClose: () => void;
}

export function BookOwnerRow({ state, copy, activeUserId, durationDays, onRequestLoan, onJoinWaitlist, onLeaveWaitlist, onClose }: Props) {
  const owner = state.users.find((user) => user.id === copy.owner_id);
  const activeLoan = getActiveLoanForCopy(state, copy.id);
  const isOwn = copy.owner_id === activeUserId;
  const waiting = state.waitlists.filter((entry) => entry.copy_id === copy.id && !entry.notified_at);
  const waitingCount = state.waitlist_counts?.[copy.id] ?? waiting.length;
  const isInWaitlist = waiting.some((entry) => entry.user_id === activeUserId);
  return <div className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
    <div className="space-y-1 min-w-0">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="font-semibold text-zinc-900">{owner?.name ?? 'Pembaca'}</span>
        <span className="text-xs text-zinc-400 tabular-nums">· Skor {owner?.reputation_score ?? 100}</span>
      </div>
      <p className="text-xs text-zinc-500 flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1"><MapPin className="h-3 w-3 text-zinc-400" />{owner?.city}</span>
        <span>· Kondisi {copy.condition}</span>
        {waitingCount > 0 && <span className="inline-flex items-center gap-1 text-[#E85D2A] font-medium">
          <Users className="h-3 w-3" />{waitingCount} mengantre
        </span>}
      </p>
      {copy.notes && <p className="text-xs text-zinc-500">{copy.notes}</p>}
    </div>
    <div className="flex items-center gap-2 shrink-0">
      {copy.status === 'available' && !activeLoan ? (isOwn
        ? <span className="text-xs font-medium text-zinc-400">Buku milikmu</span>
        : <button type="button" onClick={() => { onRequestLoan(copy.id, durationDays); onClose(); }}
          className="rounded-md bg-[#1D4ED8] px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 transition-colors cursor-pointer whitespace-nowrap">Ajukan Pinjam</button>
      ) : copy.status === 'borrowed' || activeLoan ? (isOwn
        ? <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700"><Clock className="h-3.5 w-3.5" />Sedang Dipinjam</span>
        : isInWaitlist
          ? <button type="button" onClick={() => onLeaveWaitlist(copy.id)}
            className="rounded-md border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-800 hover:bg-amber-100 cursor-pointer whitespace-nowrap">Keluar Antrean</button>
          : <button type="button" onClick={() => onJoinWaitlist(copy.id)}
            className="rounded-md border border-blue-300 bg-white px-3 py-1.5 text-xs font-semibold text-[#1D4ED8] hover:bg-blue-50 cursor-pointer whitespace-nowrap">Ikut Antrean</button>
      ) : <span className="text-xs text-zinc-400">Sedang Dijeda</span>}
    </div>
  </div>;
}
