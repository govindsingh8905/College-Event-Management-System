import { Bell, CheckCheck, CheckCircle2, Info, Megaphone } from 'lucide-react';
import { Link } from 'react-router-dom';
import EmptyState from '../../components/common/EmptyState';
import Loader from '../../components/common/Loader';
import { useNotifications } from '../../context/useNotifications';
import { formatRelativeTime } from '../../utils/formatters';

function getNotificationIcon(type) {
  switch (type) {
    case 'registration_confirmation':
    case 'payment_confirmation':
      return CheckCircle2;
    case 'event_cancelled':
    case 'event_updated':
      return Megaphone;
    default:
      return Info;
  }
}

/**
 * Dedicated in-app notifications center fulfilling PRD Section 6.12.
 */
export default function NotificationsPage() {
  const { notifications, unreadCount, loading, markAsRead, markAllAsRead } =
    useNotifications();

  if (loading && notifications.length === 0) {
    return <Loader label="Loading notifications..." />;
  }

  return (
    <div className="max-w-4xl mx-auto flex flex-col gap-space-lg">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-space-md">
        <div>
          <h1 className="font-headline-lg text-headline-lg text-on-surface">
            Notifications
          </h1>
          <p className="font-body-md text-body-md text-on-surface-variant">
            Stay updated with registration confirmations, payments, and event schedule notices.
          </p>
        </div>

        {unreadCount > 0 && (
          <button
            type="button"
            onClick={markAllAsRead}
            className="inline-flex items-center gap-1.5 h-10 px-space-md rounded-lg bg-surface-container-lowest border border-slate-200 hover:bg-surface-container-low text-on-surface font-label-md text-label-md shadow-sm self-start sm:self-auto"
          >
            <CheckCheck className="w-4 h-4 text-primary" />
            <span>Mark All as Read ({unreadCount})</span>
          </button>
        )}
      </div>

      {notifications.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="No notifications yet"
          description="When you register for events, complete payments, or organizers publish updates, alerts will appear here."
        />
      ) : (
        <div className="bg-surface-container-lowest rounded-2xl border border-slate-200 shadow-level-1 divide-y divide-slate-100 overflow-hidden">
          {notifications.map((item) => {
            const Icon = getNotificationIcon(item.type);
            return (
              <div
                key={item._id}
                className={`p-space-md sm:p-space-lg flex items-start justify-between gap-space-md transition-colors ${
                  item.read ? 'bg-surface-container-lowest' : 'bg-primary-fixed/15'
                }`}
              >
                <div className="flex items-start gap-space-md min-w-0">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                      item.read
                        ? 'bg-surface-container-low text-on-surface-variant'
                        : 'bg-primary-fixed text-primary'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>

                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <h2 className="font-label-md text-label-md font-semibold text-on-surface">
                        {item.title}
                      </h2>
                      {!item.read && (
                        <span className="w-2 h-2 rounded-full bg-primary shrink-0" />
                      )}
                    </div>
                    <p className="font-body-md text-body-md text-on-surface-variant">
                      {item.message}
                    </p>
                    <div className="flex flex-wrap items-center gap-space-md pt-1">
                      <span className="font-body-sm text-body-sm text-outline">
                        {formatRelativeTime(item.createdAt)}
                      </span>
                      {item.relatedEvent && (
                        <Link
                          to={`/events/${item.relatedEvent}`}
                          className="font-label-sm text-label-sm text-primary hover:underline font-semibold"
                        >
                          View Event →
                        </Link>
                      )}
                    </div>
                  </div>
                </div>

                {!item.read && (
                  <button
                    type="button"
                    onClick={() => markAsRead(item._id)}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 bg-surface-container-lowest hover:bg-surface-container-low text-on-surface font-label-sm text-label-sm shrink-0"
                  >
                    Mark as Read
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
