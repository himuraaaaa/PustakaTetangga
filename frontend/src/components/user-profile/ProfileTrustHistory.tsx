import { ShieldCheck } from 'lucide-react';
import { AppState } from '../../types/p2p';
import { ProfileMetrics } from '../../pages/user-profile/profileMetrics';
import { TrustRadarChart } from '../TrustRadarChart';
import { ProfileLoanHistory } from './ProfileLoanHistory';

type HistoryTab = 'borrowed' | 'lent';

export function ProfileTrustHistory({
  state,
  metrics,
  historyTab,
  onHistoryTabChange,
  onNavigateCatalog,
}: {
  state: AppState;
  metrics: ProfileMetrics;
  historyTab: HistoryTab;
  onHistoryTabChange: (tab: HistoryTab) => void;
  onNavigateCatalog: () => void;
}) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      <div data-tour="profile-radar" className="lg:col-span-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-[#1D4ED8]" />
            <h3 className="font-display text-base font-bold text-zinc-900">
              Penilaian Pembaca
            </h3>
          </div>
          <span className="font-mono text-xs text-zinc-400 tabular-nums">0–100</span>
        </div>
        <p className="text-xs text-zinc-500 leading-relaxed">
          Ringkasan kebiasaan membaca dan berbagi berdasarkan ketepatan pengembalian, kondisi buku, serta keaktifan di komunitas.
        </p>
        <TrustRadarChart metrics={metrics.radarMetrics} />
      </div>
      <ProfileLoanHistory
        state={state}
        metrics={metrics}
        historyTab={historyTab}
        onHistoryTabChange={onHistoryTabChange}
        onNavigateCatalog={onNavigateCatalog}
      />
    </div>
  );
}
