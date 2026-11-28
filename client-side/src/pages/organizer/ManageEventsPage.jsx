import { useEffect, useMemo, useState } from 'react';
import {
  Ban,
  CalendarPlus,
  Edit3,
  Eye,
  Search,
  UserCheck,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import AlertBanner from '../../components/common/AlertBanner';
import CapacityMeter from '../../components/common/CapacityMeter';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import EmptyState from '../../components/common/EmptyState';
import { TableSkeleton } from '../../components/common/Loader';
import StatusBadge from '../../components/common/StatusBadge';
import { SAMPLE_EVENTS } from '../../data/mockEvents';
import eventService from '../../services/eventService';
import { EVENT_STATUS, ROUTES } from '../../utils/constants';
import { formatCurrency, formatDate } from '../../utils/formatters';

/**
 * Organizer Manage My Events page fulfilling PRD Section 6.8.
 */
export default function ManageEventsPage() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);
  const [feedback, setFeedback] = useState({ variant: '', message: '' });

  useEffect(() => {
    let isMounted = true;
    async function loadEvents() {
      try {
        const res = await eventService.getOrganizerEvents();
        const list = res?.events || res || [];
        if (isMounted) setEvents(Array.isArray(list) ? list : []);
      } catch {
        if (isMounted) setEvents(SAMPLE_EVENTS.slice(0, 4));
      } finally {
        if (isMounted) setLoading(false);
      }
    }
    loadEvents();
    return () => {
      isMounted = false;
    };
  }, []);

  const filteredEvents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return events.filter((ev) => {
      if (statusFilter !== 'all' && ev.status !== statusFilter) return false;
      if (q) {
        const text = [ev.title, ev.venue, ev.category]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!text.includes(q)) return false;
      }
      return true;
    });
  }, [events, statusFilter, searchQuery]);

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      await eventService.cancelEvent(cancelTarget._id);
      setEvents((prev) =>
        prev.map((ev) =>
          ev._id === cancelTarget._id ? { ...ev, status: EVENT_STATUS.CANCELLED } : ev
        )
      );
      setFeedback({
        variant: 'success',
        message: `"${cancelTarget.title}" has been cancelled.`,
      });
    } catch (err) {
      setFeedback({
        variant: 'error',
        message: err?.message || 'Unable to cancel event.',
      });
    } finally {
      setCancelling(false);
      setCancelTarget(null);
    }
  };

  return (
    <div className="flex flex-col gap-space-lg">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-space-md">
        <div>
          <h1 className="font-headline-lg text-headline-lg text-on-surface">
            Manage My Events
          </h1>
          <p className="font-body-md text-body-md text-on-surface-variant">
            Track approval statuses, update event details, and manage participants.
          </p>
        </div>

        <Link
          to={ROUTES.ORGANIZER_CREATE_EVENT}
          className="inline-flex items-center gap-2 h-10 px-space-md rounded-lg bg-primary-container hover:bg-primary text-on-primary font-label-md font-semibold shadow-sm self-start sm:self-auto"
        >
          <CalendarPlus className="w-4 h-4" />
          <span>Create Event</span>
        </Link>
      </div>

      {feedback.message && (
        <AlertBanner
          variant={feedback.variant}
          message={feedback.message}
          onDismiss={() => setFeedback({ variant: '', message: '' })}
        />
      )}

      <div className="bg-surface-container-lowest rounded-2xl border border-slate-200 shadow-level-1 p-space-lg space-y-space-md">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-space-sm">
          <div className="relative flex items-center w-full lg:max-w-xs h-10 px-3 rounded-lg bg-surface-container-low border border-transparent focus-within:border-primary-container focus-within:bg-surface-container-lowest">
            <Search className="w-4 h-4 text-outline mr-2 shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search your events..."
              className="w-full bg-transparent font-body-sm text-on-surface placeholder:text-outline focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {[
              'all',
              EVENT_STATUS.PENDING,
              EVENT_STATUS.PUBLISHED,
              EVENT_STATUS.REJECTED,
              EVENT_STATUS.CANCELLED,
              EVENT_STATUS.COMPLETED,
            ].map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`px-3 py-1.5 rounded-lg font-label-sm text-label-sm capitalize transition-colors ${
                  statusFilter === status
                    ? 'bg-primary-container text-on-primary font-semibold'
                    : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container'
                }`}
              >
                {status === 'all' ? 'All Events' : status}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <TableSkeleton rows={4} columns={6} />
        ) : filteredEvents.length === 0 ? (
          <EmptyState
            title="No events found"
            description="Create a new event proposal or adjust your status filter."
            actionElement={
              <Link
                to={ROUTES.ORGANIZER_CREATE_EVENT}
                className="inline-flex items-center justify-center h-10 px-space-md rounded-lg bg-primary-container text-on-primary font-label-md"
              >
                Create Event
              </Link>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-outline font-label-sm text-label-sm uppercase tracking-wider">
                  <th className="py-3 px-4">Event</th>
                  <th className="py-3 px-4">Schedule</th>
                  <th className="py-3 px-4">Fee</th>
                  <th className="py-3 px-4">Registrations</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredEvents.map((ev) => {
                  const canEdit =
                    ev.status !== EVENT_STATUS.CANCELLED &&
                    ev.status !== EVENT_STATUS.COMPLETED;
                  return (
                    <tr key={ev._id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3.5 px-4">
                        <p className="font-label-md text-label-md text-on-surface font-semibold">
                          {ev.title}
                        </p>
                        <span className="font-body-sm text-body-sm text-on-surface-variant">
                          {ev.category} • {ev.venue}
                        </span>
                        {ev.status === EVENT_STATUS.REJECTED && ev.rejectionReason && (
                          <p className="font-body-sm text-xs text-error mt-1">
                            Reason: {ev.rejectionReason}
                          </p>
                        )}
                      </td>
                      <td className="py-3.5 px-4 font-body-sm text-body-sm text-on-surface-variant tabular-nums whitespace-nowrap">
                        {formatDate(ev.date)} • {ev.startTime}
                      </td>
                      <td className="py-3.5 px-4 font-label-md text-on-surface tabular-nums">
                        {formatCurrency(ev.fee)}
                      </td>
                      <td className="py-3.5 px-4 min-w-[160px]">
                        <CapacityMeter
                          registeredCount={ev.registeredCount || 0}
                          capacity={ev.capacity || 0}
                        />
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusBadge
                          status={ev.status}
                          pulse={ev.status === EVENT_STATUS.PUBLISHED}
                        />
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <Link
                            to={`/events/${ev._id}`}
                            title="View Details"
                            className="p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-low"
                          >
                            <Eye className="w-4 h-4" />
                          </Link>
                          <Link
                            to={`${ROUTES.ORGANIZER_PARTICIPANTS}?event=${ev._id}`}
                            title="Manage Participants & Attendance"
                            className="p-1.5 rounded-lg text-primary hover:bg-primary-fixed/40"
                          >
                            <UserCheck className="w-4 h-4" />
                          </Link>
                          {canEdit && (
                            <Link
                              to={`${ROUTES.ORGANIZER_CREATE_EVENT}?edit=${ev._id}`}
                              title="Edit Event"
                              className="p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-low"
                            >
                              <Edit3 className="w-4 h-4" />
                            </Link>
                          )}
                          {canEdit && (
                            <button
                              type="button"
                              onClick={() => setCancelTarget(ev)}
                              title="Cancel Event"
                              className="p-1.5 rounded-lg text-error hover:bg-rose-50"
                            >
                              <Ban className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ConfirmDialog
        isOpen={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        onConfirm={handleConfirmCancel}
        loading={cancelling}
        variant="danger"
        title="Cancel Event"
        message={`Are you sure you want to cancel "${cancelTarget?.title}"? Registered participants will be notified.`}
        confirmLabel="Cancel Event"
      />
    </div>
  );
}
