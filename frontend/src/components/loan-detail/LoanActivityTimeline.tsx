import { History } from 'lucide-react';
import { LoanEvent, User } from '../../types/p2p';
import { formatDateTimeId } from '../../utils/format';

export function LoanActivityTimeline({
  events,
  users,
}: {
  events: LoanEvent[];
  users: User[];
}) {
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <History className="h-4 w-4 text-zinc-500" />
        <h4 className="font-display text-sm font-bold text-zinc-900">
          Catatan Waktu Peminjaman
        </h4>
      </div>
      <div className="divide-y divide-[#E6E4DD] border-t border-[#E6E4DD]">
        {events.map((event) => {
          const actorName =
            event.actor_id === 'system_cron'
              ? 'Pengingat Otomatis'
              : users.find((user) => user.id === event.actor_id)?.name ?? event.actor_id;
          return (
            <div key={event.id} className="py-3 text-xs space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-zinc-900">{actorName}</span>
                <span className="font-mono text-[11px] text-zinc-400 tabular-nums">
                  {formatDateTimeId(event.created_at)}
                </span>
              </div>
              <p className="text-zinc-600">{event.note}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
