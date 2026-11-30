import { ArrowLeft } from 'lucide-react';
import { useState } from 'react';
import { ProfileLoanHistory } from '../../components/user-profile/ProfileLoanHistory';
import { AppState } from '../../types/p2p';
import { ProfileMetrics } from './profileMetrics';

export function MyLoanHistoryView({
  state,
  metrics,
  onBack,
  onNavigateCatalog,
  onRateLoan,
}: {
  state: AppState;
  metrics: ProfileMetrics;
  onBack: () => void;
  onNavigateCatalog: () => void;
  onRateLoan: (loanId: string, score: number) => void;
}) {
  const [historyTab, setHistoryTab] = useState<'borrowed' | 'lent'>('borrowed');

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
      <div className="grid grid-cols-1 lg:grid-cols-12">
        <ProfileLoanHistory
          state={state}
          metrics={metrics}
          historyTab={historyTab}
          onHistoryTabChange={setHistoryTab}
          onNavigateCatalog={onNavigateCatalog}
          onRateLoan={onRateLoan}
          fullWidth
        />
      </div>
    </div>
  );
}
