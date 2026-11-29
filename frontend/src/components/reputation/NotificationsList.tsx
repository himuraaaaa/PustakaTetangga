import { Bell, CheckCheck } from 'lucide-react';
import { Notification } from '../../types/p2p';
import { NOTIFICATION_TYPE_LABELS, formatDateTimeId } from '../../utils/format';

export function NotificationsList({
  notifications,
  unreadCount,
  onMarkRead,
  onMarkAllRead,
}: {
  notifications: Notification[];
  unreadCount: number;
  onMarkRead: (notifId: string) => void;
  onMarkAllRead: () => void;
}) {
  return (
    <div className="lg:col-span-7">
      <div className="border-b border-[#E6E4DD] pb-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Bell className="h-4 w-4 text-[#1D4ED8]" />
          <h2 className="font-display text-base font-bold text-zinc-900">Kabar Terbaru</h2>
          {unreadCount > 0 && (
            <span className="font-mono text-xs font-semibold text-[#E85D2A] tabular-nums">
              ({unreadCount} belum dibaca)
            </span>
          )}
        </div>
        {unreadCount > 0 && (
          <button
            type="button"
            onClick={onMarkAllRead}
            className="inline-flex items-center gap-1 text-xs font-medium text-[#1D4ED8] hover:underline cursor-pointer whitespace-nowrap"
          >
            <CheckCheck className="h-3.5 w-3.5" />
            <span>Tandai semua dibaca</span>
          </button>
        )}
      </div>
      {notifications.length === 0 ? (
        <div className="py-10 text-center text-sm text-zinc-500 border-b border-[#E6E4DD]">
          Belum ada kabar baru untuk akun ini.
        </div>
      ) : (
        <div className="divide-y divide-[#E6E4DD] border-b border-[#E6E4DD]">
          {notifications.map((notification) => {
            const isUnread = !notification.read_at;
            return (
              <div
                key={notification.id}
                className={`py-3.5 px-2 flex items-start justify-between gap-4 ${
                  isUnread ? 'bg-[#FAF9F5]' : 'bg-white'
                }`}
              >
                <div className="space-y-1 min-w-0">
                  <p
                    className={`text-sm ${
                      isUnread ? 'font-medium text-zinc-900' : 'text-zinc-600'
                    }`}
                  >
                    {notification.message}
                  </p>
                  <p className="text-[11px] text-zinc-400 tabular-nums">
                    {NOTIFICATION_TYPE_LABELS[notification.type]} ·{' '}
                    {formatDateTimeId(notification.created_at)}
                  </p>
                </div>
                {isUnread && (
                  <button
                    type="button"
                    onClick={() => onMarkRead(notification.id)}
                    className="rounded-md border border-zinc-300 bg-white px-2.5 py-1 text-[11px] font-medium text-zinc-700 hover:bg-zinc-50 shrink-0 cursor-pointer"
                  >
                    Sudah dibaca
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
