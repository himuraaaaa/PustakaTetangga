import { Clock } from 'lucide-react';
import { AppState, WaitlistEntry } from '../../types/p2p';

export function WaitlistList({
  state,
  waitlists,
  onLeaveWaitlist,
}: {
  state: AppState;
  waitlists: WaitlistEntry[];
  onLeaveWaitlist: (copyId: string) => void;
}) {
  return (
    <section className="lg:col-span-5">
      <div className="border-b border-[#E6E4DD] pb-3 flex items-center gap-2">
        <Clock className="h-4 w-4 text-[#E85D2A]" />
        <h2 className="font-display text-sm font-bold text-zinc-900">
          Buku yang Sedang Kamu Tunggu
        </h2>
      </div>
      {waitlists.length === 0 ? (
        <div className="py-8 text-center text-xs text-zinc-500 border-b border-[#E6E4DD]">
          Kamu tidak sedang menunggu buku apa pun.
        </div>
      ) : (
        <div className="divide-y divide-[#E6E4DD] border-b border-[#E6E4DD]">
          {waitlists.map((entry) => {
            const copy = state.book_copies.find(
              (item) => item.id === entry.copy_id
            );
            const book = copy && state.books.find(
              (item) => item.id === copy.book_id
            );
            const owner = copy && state.users.find(
              (item) => item.id === copy.owner_id
            );
            const waitingEntries = state.waitlists
              .filter(
                (item) => item.copy_id === entry.copy_id && !item.notified_at
              )
              .sort((first, second) =>
                first.created_at.localeCompare(second.created_at)
              );
            const position =
              state.waitlist_positions?.[entry.copy_id] ??
              waitingEntries.findIndex((item) => item.id === entry.id) + 1;

            return (
              <div
                key={entry.id}
                className="py-3 flex items-center justify-between gap-3 text-xs"
              >
                <div>
                  <p className="font-semibold text-zinc-900">{book?.title}</p>
                  <p className="text-zinc-500 tabular-nums">
                    Milik {owner?.name} · Urutan #{position}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onLeaveWaitlist(entry.copy_id)}
                  className="rounded-md border border-zinc-300 px-2.5 py-1 text-zinc-600 hover:bg-zinc-50 cursor-pointer"
                >
                  Batal Tunggu
                </button>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
