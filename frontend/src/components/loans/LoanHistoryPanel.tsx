import { History } from 'lucide-react';
import { LoanEvent } from '../../types/p2p';
import { formatDateTimeId } from '../../utils/format';

export function LoanHistoryPanel({ events }: { events: LoanEvent[] }) {
  return (
    <section className="rounded-lg border border-[#E6E4DD] bg-white overflow-hidden">
      <div className="border-b border-[#E6E4DD] bg-[#FAF9F5] px-4 py-3 flex items-center gap-2">
        <History className="h-4 w-4 text-zinc-500" />
        <h3 className="font-display text-sm font-bold text-zinc-900">Riwayat Aktivitas</h3>
      </div>
      {events.length === 0 ? (
        <p className="p-4 text-xs text-zinc-500">Belum ada aktivitas.</p>
      ) : (
        <div className="divide-y divide-[#F0EFE9]">
          {events.map((event) => (
            <div key={event.id} className="px-4 py-3 space-y-0.5 text-xs">
              <p className="font-medium text-zinc-800">{event.note}</p>
              <p className="text-[11px] text-zinc-400 tabular-nums">{formatDateTimeId(event.created_at)}</p>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
