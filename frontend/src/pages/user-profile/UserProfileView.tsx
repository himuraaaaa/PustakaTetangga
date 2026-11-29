import { useMemo, useState } from 'react';
import { AppState } from '../../types/p2p';
import { ProfileIdentity } from '../../components/user-profile/ProfileIdentity';
import { ProfileReputationHistory } from '../../components/user-profile/ProfileReputationHistory';
import { ProfileReputationScore } from '../../components/user-profile/ProfileReputationScore';
import { ProfileTrustHistory } from '../../components/user-profile/ProfileTrustHistory';
import { calculateProfileMetrics } from './profileMetrics';

interface UserProfileViewProps {
  state: AppState;
  inspectedUserId: string;
  onNavigateCatalog: () => void;
}

type HistoryTab = 'borrowed' | 'lent';

export function UserProfileView({
  state,
  inspectedUserId,
  onNavigateCatalog,
}: UserProfileViewProps) {
  const [historyTab, setHistoryTab] = useState<HistoryTab>('borrowed');
  const profileUsers = state.users.filter((user) => user.role !== 'guest');
  const profileUser =
    profileUsers.find((user) => user.id === inspectedUserId) ??
    profileUsers.find((user) => user.id === state.active_user_id) ??
    profileUsers[0];
  const metrics = useMemo(
    () => calculateProfileMetrics(state, profileUser.id),
    [
      profileUser.id,
      state.loans,
      state.book_copies,
      state.reputation_events,
      state.waitlists,
    ]
  );
  const reputationEvents = state.reputation_events.filter(
    (event) => event.user_id === profileUser.id
  );

  return (
    <div className="space-y-8">
      <ProfileIdentity
        profileUser={profileUser}
        metrics={metrics}
      />
      <ProfileReputationScore profileUser={profileUser} />
      <ProfileReputationHistory events={reputationEvents} />
      <ProfileTrustHistory
        state={state}
        metrics={metrics}
        historyTab={historyTab}
        onHistoryTabChange={setHistoryTab}
        onNavigateCatalog={onNavigateCatalog}
      />
    </div>
  );
}
