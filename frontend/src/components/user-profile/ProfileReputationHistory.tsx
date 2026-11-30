import { ReputationEvent } from '../../types/p2p';
import { formatDateTimeId } from '../../utils/format';

export function ProfileReputationHistory({
  events,
}: {
  events: ReputationEvent[];
}) {
  return (
    <section className="space-y-3">
      <h2 className="border-b border-[#E6E4DD] pb-3 font-display text-sm font-bold text-zinc-900">
        Riwayat Perubahan Skor
      </h2>
      {events.length === 0 ? (
        <p className="py-6 text-center text-xs text-zinc-500">
          Belum ada perubahan skor untuk akun ini.
        </p>
      ) : (
        <div className="divide-y divide-[#E6E4DD]">
          {events.map((event) => (
            <div
              key={event.id}
              className="py-3 flex items-start justify-between gap-3 text-xs"
            >
              <div className="space-y-0.5">
                <p className="font-medium text-zinc-900">{event.reason}</p>
                <p className="font-mono text-[11px] text-zinc-400 tabular-nums">
                  {formatDateTimeId(event.created_at)}
                </p>
              </div>
              <span
                className={`font-mono font-bold tabular-nums shrink-0 ${
                  event.delta > 0
                    ? 'text-emerald-700'
                    : event.delta < 0
                      ? 'text-red-700'
                      : 'text-zinc-500'
                }`}
              >
                {event.delta > 0 ? `+${event.delta}` : event.delta}
              </span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
