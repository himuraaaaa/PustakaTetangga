import { CalendarClock, RotateCcw, ShieldAlert } from 'lucide-react';
import { AppState } from '../../types/p2p';
import { formatDateTimeId } from '../../utils/format';

export function SimulationClockControls({
  state,
  onAdvanceClock,
  onRunCron,
  onResetSeed,
}: {
  state: AppState;
  onAdvanceClock: (days: number) => void;
  onRunCron: () => void;
  onResetSeed: () => void;
}) {
  return (
    <div className="lg:col-span-5 space-y-6">
      <div className="rounded-lg border border-[#E6E4DD] bg-[#FAF9F5] p-5 space-y-4">
        <div className="flex items-center gap-2">
          <CalendarClock className="h-4 w-4 text-[#E85D2A]" />
          <h2 className="font-display text-base font-bold text-zinc-900">
            Jam Simulasi & Cron Overdue
          </h2>
        </div>
        <div className="border-y border-[#E6E4DD] py-3">
          <p className="text-xs text-zinc-500">Waktu Simulasi Saat Ini</p>
          <p className="mt-1 font-mono text-lg font-bold text-zinc-900 tabular-nums">
            {formatDateTimeId(state.simulated_now)}
          </p>
        </div>
        <div className="space-y-2">
          <p className="text-xs font-medium text-zinc-700">
            Majukan Waktu untuk Menguji Jatuh Tempo
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {[1, 3, 7, 15].map((days) => (
              <button
                key={days}
                type="button"
                onClick={() => onAdvanceClock(days)}
                className="rounded-md border border-zinc-300 bg-white px-3 py-2 font-mono text-xs font-semibold text-zinc-800 hover:bg-zinc-50 transition-colors cursor-pointer"
              >
                +{days} Hari
              </button>
            ))}
          </div>
        </div>
        <button
          type="button"
          onClick={onRunCron}
          className="w-full inline-flex items-center justify-center gap-2 rounded-md bg-zinc-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-zinc-800 transition-colors cursor-pointer"
        >
          <ShieldAlert className="h-3.5 w-3.5" />
          <span>Jalankan Cron Check Overdue & Reminder</span>
        </button>
      </div>
      <div className="border-t border-[#E6E4DD] pt-5 space-y-3">
        <h3 className="font-display text-sm font-bold text-zinc-900">Reset Data Simulasi</h3>
        <p className="text-xs text-zinc-500 leading-relaxed">
          Kembalikan seluruh data katalog, transaksi pinjaman, waitlist, reputasi, dan jam simulasi ke kondisi awal seed demo.
        </p>
        <button
          type="button"
          onClick={onResetSeed}
          className="inline-flex items-center gap-1.5 rounded-md border border-rose-300 bg-white px-4 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50 transition-colors cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Reset ke Seed Awal</span>
        </button>
      </div>
    </div>
  );
}
