import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { ProfileReputationHistory } from '../../components/user-profile/ProfileReputationHistory';
import { ProfileReputationScore } from '../../components/user-profile/ProfileReputationScore';
import { TrustRadarChart } from '../../components/TrustRadarChart';
import { ReputationEvent, User } from '../../types/p2p';
import { ProfileMetrics } from './profileMetrics';

export function MyReputationView({
  profileUser,
  metrics,
  events,
  activeLoanCount,
  onBack,
}: {
  profileUser: User;
  metrics: ProfileMetrics;
  events: ReputationEvent[];
  activeLoanCount: number;
  onBack: () => void;
}) {
  return (
    <div className="space-y-6">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-sm font-medium text-zinc-600 hover:text-zinc-900"
      >
        <ArrowLeft className="h-4 w-4" />
        Kembali ke Profil Saya
      </button>
      <ProfileReputationScore profileUser={profileUser} activeLoanCount={activeLoanCount} />
      <section className="rounded-lg border border-[#E6E4DD] bg-white p-5">
        <div className="mb-4 flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-[#1D4ED8]" />
          <h2 className="font-display text-base font-bold text-zinc-900">Penilaian Pembaca</h2>
        </div>
        <p className="mb-4 text-sm leading-relaxed text-zinc-500">
          Ringkasan kebiasaan membaca dan berbagi berdasarkan ketepatan pengembalian, perawatan buku, dan keaktifan di komunitas.
        </p>
        <TrustRadarChart metrics={metrics.radarMetrics} />
      </section>
      <section className="rounded-lg border border-[#E6E4DD] bg-white p-5">
        <ProfileReputationHistory events={events} />
      </section>
    </div>
  );
}
