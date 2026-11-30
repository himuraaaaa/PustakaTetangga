import { Award, ShieldCheck } from 'lucide-react';
import { LENDING_CONFIG } from '../../engine/lendingEngine';
import { User } from '../../types/p2p';

export function ProfileReputationScore({
  profileUser,
}: {
  profileUser: User;
}) {
  return (
    <section className="rounded-lg border border-[#E6E4DD] bg-white p-5 space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Award className="h-4 w-4 text-[#1D4ED8]" />
          <h2 className="font-display text-base font-bold text-zinc-900">
            Poin Reputasi
          </h2>
        </div>
        <span className="text-xs text-zinc-400">
          Poin awal {LENDING_CONFIG.INITIAL_REPUTATION}
        </span>
      </div>

      <div className="flex items-baseline gap-3">
        <span className="font-display text-4xl font-extrabold text-zinc-900 tabular-nums">
          {profileUser.reputation_score}
        </span>
        <span className="text-xs text-zinc-500">
          poin · {profileUser.name} · {profileUser.city || 'Lokasi belum diisi'}
        </span>
      </div>

      <div className="rounded-md border border-[#E6E4DD] bg-[#FAF9F5] p-4 text-xs text-zinc-600 space-y-1.5">
        <p className="font-semibold text-zinc-900 flex items-center gap-1.5">
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-700" />
          <span>Cara Kerja Poin Reputasi</span>
        </p>
        <p>Poin transaksi ini dapat melebihi 100; indeks kepercayaan di ringkasan dihitung terpisah dari ketepatan waktu, perawatan buku, dan kontribusi komunitas.</p>
        <p>
          Kembali tepat waktu:{' '}
          <strong className="font-mono text-emerald-700">
            +{LENDING_CONFIG.REP_ON_TIME} poin
          </strong>
        </p>
        <p>
          Terlambat:{' '}
          <strong className="font-mono text-red-700">
            {LENDING_CONFIG.REP_LATE_BASE}
          </strong>{' '}
          poin +{' '}
          <strong className="font-mono text-red-700">
            {LENDING_CONFIG.REP_LATE_PER_DAY}
          </strong>{' '}
          per hari.
        </p>
      </div>
    </section>
  );
}
