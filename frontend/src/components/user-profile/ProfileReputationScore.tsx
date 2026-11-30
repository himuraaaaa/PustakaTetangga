import { Award, ShieldCheck } from 'lucide-react';
import { getReputationTier, LENDING_CONFIG } from '../../engine/lendingEngine';
import { User } from '../../types/p2p';

export function ProfileReputationScore({
  profileUser,
  activeLoanCount,
}: {
  profileUser: User;
  activeLoanCount: number;
}) {
  const tier = getReputationTier(profileUser.reputation_score);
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

      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="rounded-full bg-blue-50 px-2.5 py-1 font-semibold text-[#1D4ED8]">
          Tier {tier.name}
        </span>
        <span className="text-zinc-500">
          Pinjaman aktif {activeLoanCount}/{tier.maxActiveLoans}
        </span>
      </div>

      <div className="rounded-md border border-[#E6E4DD] bg-[#FAF9F5] p-4 text-xs text-zinc-600 space-y-1.5">
        <p className="font-semibold text-zinc-900 flex items-center gap-1.5">
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-700" />
          <span>Cara Kerja Credit Score</span>
        </p>
        <p>
          Tier pinjaman: 100–110 Terpercaya (3 buku), 90–99 Baik (2), 60–89 Perlu perhatian (1), dan di bawah 60 Berisiko (tidak bisa meminjam).
        </p>
        <p>
          Tepat waktu: +2 jika skor di bawah 100; mulai 100, +1 setiap 3 pengembalian bersih.
        </p>
        <p>Terlambat: -5 ditambah -1 per hari, maksimal -15. Pembatalan setelah disetujui: -3; tidak konfirmasi serah-terima dalam 48 jam: -1.</p>
        <p>Rating pemilik: 1–2 memberi -3, 4–5 memberi +1. Pemulihan dibatasi +4 per hari; bonus dan rating dari pasangan akun yang sama dihitung maksimal sekali per 30 hari.</p>
      </div>
    </section>
  );
}
