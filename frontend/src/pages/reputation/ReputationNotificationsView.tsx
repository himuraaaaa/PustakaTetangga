import { AppState } from '../../types/p2p';
import { NotificationsList } from '../../components/reputation/NotificationsList';
import { WaitlistList } from '../../components/reputation/WaitlistList';

interface ReputationNotificationsViewProps {
  state: AppState;
  onMarkRead: (notifId: string) => void;
  onMarkAllRead: () => void;
  onLeaveWaitlist: (copyId: string) => void;
}

export function ReputationNotificationsView({
  state,
  onMarkRead,
  onMarkAllRead,
  onLeaveWaitlist,
}: ReputationNotificationsViewProps) {
  const notifications = state.notifications.filter(
    (item) => item.user_id === state.active_user_id
  );
  const unreadCount = notifications.filter((item) => !item.read_at).length;
  const waitlists = state.waitlists.filter(
    (entry) => entry.user_id === state.active_user_id && !entry.notified_at
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <NotificationsList
          notifications={notifications}
          unreadCount={unreadCount}
          onMarkRead={onMarkRead}
          onMarkAllRead={onMarkAllRead}
        />
        <WaitlistList
          state={state}
          waitlists={waitlists}
          onLeaveWaitlist={onLeaveWaitlist}
        />
    </div>
  );
}
