import { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  Calendar,
  CalendarCheck,
  CalendarPlus,
  Clock,
  Edit3,
  Eye,
  Ticket,
  UserCheck,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import CapacityMeter from '../../components/common/CapacityMeter';
import EmptyState from '../../components/common/EmptyState';
import Loader from '../../components/common/Loader';
import MetricCard from '../../components/common/MetricCard';
import StatusBadge from '../../components/common/StatusBadge';
import { useAuth } from '../../context/useAuth';
import { SAMPLE_EVENTS } from '../../data/mockEvents';
import eventService from '../../services/eventService';
import { EVENT_STATUS, ROUTES } from '../../utils/constants';
import { formatDate } from '../../utils/formatters';

/**
 * Organizer Dashboard page faithful to Stitch organizer_dashboard_campusconnect & PRD Section 6.7.
 */
export default function OrganizerDashboardPage() {
  const { user } = useAuth();
  const [events, setEvents] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    async function loadOrganizerEvents() {
      try {
        const response = await eventService.getOrganizerEvents();
        const list = response?.events || response || [];
        if (isMounted) {
          setEvents(Array.isArray(list) ? list : []);
        }
      } catch {
        if (isMounted) {
          setEvents(SAMPLE_EVENTS.slice(0, 4));
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    loadOrganizerEvents();
    return () => {
      isMounted = false;
    };
  }, []);

  const stats = useMemo(() => {
    const published = events.filter((e) => e.status === EVENT_STATUS.PUBLISHED).length;
    const pending = events.filter((e) => e.status === EVENT_STATUS.PENDING).length;
    const totalRegistrations = events.reduce(
      (sum, e) => sum + (Number(e.registeredCount) || 0),
      0
    );

    return {
      total: events.length,
      published,
      pending,
      totalRegistrations,
    };
  }, [events]);

  const filteredEvents = useMemo(() => {
    if (statusFilter === 'all') return events;
    return events.filter((e) => e.status === statusFilter);
  }, [events, statusFilter]);

  const upcomingEvents = useMemo(
    () =>
      events
        .filter((e) => e.status === EVENT_STATUS.PUBLISHED)
        .sort((a, b) => new Date(a.date) - new Date(b.date))
        .slice(0, 4),
    [events]
  );

  if (loading) {
    return <Loader label="Loading organizer workspace..." />;
  }

  return (
    <div className="flex flex-col gap-space-xl">
      {/* Header Section */}
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-space-md">
        <div className="space-y-1">
          <span className="font-label-sm text-label-sm text-secondary uppercase font-semibold tracking-wider">
            Organizer Suite • {user?.organizationName || 'Verified Club Workspace'}
          </span>
          <h1 className="font-headline-lg text-headline-lg text-on-surface tracking-tight">
            Organizer Hub — {user?.name || 'Event Coordinator'}
          </h1>
          <p className="font-body-md text-body-md text-on-surface-variant max-w-2xl">
            Create campus events, monitor approval statuses, manage registered participants,
            and mark live attendance.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-space-sm">
          <Link
            to={ROUTES.ORGANIZER_REPORTS}
            className="inline-flex items-center gap-space-xs h-10 px-space-md rounded-lg bg-surface-container-lowest border border-slate-200 hover:bg-surface-container-low text-on-surface font-label-md text-label-md shadow-sm transition-colors"
          >
            <BarChart3 className="w-4 h-4 text-outline" />
            <span>View Reports</span>
          </Link>
          <Link
            to={ROUTES.ORGANIZER_CREATE_EVENT}
            className="inline-flex items-center gap-space-xs h-10 px-space-md rounded-lg bg-primary-container hover:bg-primary text-on-primary font-label-md text-label-md font-semibold shadow-sm transition-colors"
          >
            <CalendarPlus className="w-4 h-4" />
            <span>Create New Event</span>
          </Link>
        </div>
      </section>

      {/* KPI Metrics Bento Grid */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-space-md">
        <MetricCard
          label="Total Events Created"
          value={stats.total}
          icon={Calendar}
          subtitle="All submitted proposals"
        />
        <MetricCard
          label="Published Events"
          value={stats.published}
          icon={CalendarCheck}
          iconBgClass="bg-emerald-50 text-emerald-700"
          badge={<StatusBadge status="published" />}
          subtitle="Live for student registration"
        />
        <MetricCard
          label="Pending Approvals"
          value={stats.pending}
          icon={Clock}
          iconBgClass="bg-amber-50 text-amber-700"
          badge={stats.pending > 0 ? <StatusBadge status="pending" /> : null}
          subtitle="Awaiting admin review"
        />
        <MetricCard
          label="Total Registrations"
          value={stats.totalRegistrations}
          icon={Ticket}
          iconBgClass="bg-secondary-fixed text-secondary"
          subtitle="Across your hosted events"
        />
      </section>

      {/* Interactive Split Layout */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-space-lg items-start">
        {/* Left 8 Columns: Managed Events Table */}
        <div className="xl:col-span-8 bg-surface-container-lowest rounded-2xl border border-slate-200 shadow-level-1 overflow-hidden">
          <div className="p-space-md sm:p-space-lg border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-space-sm">
            <div>
              <h2 className="font-headline-sm text-headline-sm text-on-surface">
                My Events &amp; Approval Status
              </h2>
              <p className="font-body-sm text-body-sm text-on-surface-variant">
                Manage schedules, participant lists, and check-ins.
              </p>
            </div>

            <div className="flex items-center gap-1 bg-surface-container-low p-1 rounded-lg">
              {[
                { key: 'all', label: `All (${events.length})` },
                { key: EVENT_STATUS.PUBLISHED, label: `Published (${stats.published})` },
                { key: EVENT_STATUS.PENDING, label: `Pending (${stats.pending})` },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setStatusFilter(tab.key)}
                  className={`px-3 py-1 rounded-md font-label-sm text-label-sm transition-colors ${
                    statusFilter === tab.key
                      ? 'bg-surface-container-lowest text-primary font-semibold shadow-sm'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {filteredEvents.length === 0 ? (
            <div className="p-space-lg">
              <EmptyState
                title="No events in this status"
                description="Create a new event proposal or switch filter tabs to view your other submissions."
                actionElement={
                  <Link
                    to={ROUTES.ORGANIZER_CREATE_EVENT}
                    className="inline-flex items-center justify-center h-10 px-space-md rounded-lg bg-primary-container text-on-primary font-label-md"
                  >
                    Create Event
                  </Link>
                }
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-outline font-label-sm text-label-sm uppercase tracking-wider">
                    <th className="py-3 px-4">Event Name</th>
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4">Capacity</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredEvents.map((event) => (
                    <tr key={event._id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3.5 px-4">
                        <p className="font-label-md text-label-md text-on-surface font-semibold line-clamp-1">
                          {event.title}
                        </p>
                        <span className="font-body-sm text-body-sm text-on-surface-variant">
                          {event.category} • {event.venue}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-body-sm text-body-sm text-on-surface-variant tabular-nums whitespace-nowrap">
                        {formatDate(event.date)}
                      </td>
                      <td className="py-3.5 px-4 min-w-[160px]">
                        <CapacityMeter
                          registeredCount={event.registeredCount || 0}
                          capacity={event.capacity || 0}
                        />
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusBadge
                          status={event.status}
                          pulse={event.status === EVENT_STATUS.PUBLISHED}
                        />
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <Link
                            to={`/events/${event._id}`}
                            title="View Details"
                            className="p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface"
                          >
                            <Eye className="w-4 h-4" />
                          </Link>
                          <Link
                            to={`${ROUTES.ORGANIZER_CREATE_EVENT}?edit=${event._id}`}
                            title="Edit Event"
                            className="p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface"
                          >
                            <Edit3 className="w-4 h-4" />
                          </Link>
                          <Link
                            to={`${ROUTES.ORGANIZER_PARTICIPANTS}?event=${event._id}`}
                            title="Participants & Attendance"
                            className="p-1.5 rounded-lg text-primary hover:bg-primary-fixed/40"
                          >
                            <UserCheck className="w-4 h-4" />
                          </Link>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Right 4 Columns: Upcoming Published & Quick Controls */}
        <div className="xl:col-span-4 flex flex-col gap-space-lg">
          <div className="bg-surface-container-lowest rounded-2xl border border-slate-200 shadow-level-1 p-space-md space-y-space-md">
            <h2 className="font-headline-sm text-headline-sm text-on-surface">
              Quick Actions
            </h2>
            <div className="grid grid-cols-2 gap-space-sm">
              <Link
                to={ROUTES.ORGANIZER_CREATE_EVENT}
                className="p-space-md rounded-xl bg-surface-container-low hover:bg-surface-container transition-colors flex flex-col gap-2"
              >
                <div className="w-9 h-9 rounded-lg bg-primary-container text-on-primary flex items-center justify-center">
                  <CalendarPlus className="w-5 h-5" />
                </div>
                <span className="font-label-md text-label-md font-semibold text-on-surface">
                  Create Event
                </span>
              </Link>

              <Link
                to={ROUTES.ORGANIZER_PARTICIPANTS}
                className="p-space-md rounded-xl bg-surface-container-low hover:bg-surface-container transition-colors flex flex-col gap-2"
              >
                <div className="w-9 h-9 rounded-lg bg-secondary-fixed text-secondary flex items-center justify-center">
                  <UserCheck className="w-5 h-5" />
                </div>
                <span className="font-label-md text-label-md font-semibold text-on-surface">
                  Attendance
                </span>
              </Link>

              <Link
                to={ROUTES.ORGANIZER_MANAGE_EVENTS}
                className="p-space-md rounded-xl bg-surface-container-low hover:bg-surface-container transition-colors flex flex-col gap-2"
              >
                <div className="w-9 h-9 rounded-lg bg-tertiary-fixed text-tertiary flex items-center justify-center">
                  <CalendarCheck className="w-5 h-5" />
                </div>
                <span className="font-label-md text-label-md font-semibold text-on-surface">
                  All My Events
                </span>
              </Link>

              <Link
                to={ROUTES.ORGANIZER_REPORTS}
                className="p-space-md rounded-xl bg-surface-container-low hover:bg-surface-container transition-colors flex flex-col gap-2"
              >
                <div className="w-9 h-9 rounded-lg bg-surface-container-highest text-on-surface flex items-center justify-center">
                  <BarChart3 className="w-5 h-5" />
                </div>
                <span className="font-label-md text-label-md font-semibold text-on-surface">
                  Reports
                </span>
              </Link>
            </div>
          </div>

          <div className="bg-surface-container-lowest rounded-2xl border border-slate-200 shadow-level-1 p-space-md space-y-space-md">
            <h2 className="font-headline-sm text-headline-sm text-on-surface">
              Upcoming Published Events
            </h2>
            {upcomingEvents.length === 0 ? (
              <p className="font-body-sm text-body-sm text-on-surface-variant">
                No published upcoming events yet.
              </p>
            ) : (
              <div className="space-y-space-sm">
                {upcomingEvents.map((ev) => (
                  <Link
                    key={ev._id}
                    to={`${ROUTES.ORGANIZER_PARTICIPANTS}?event=${ev._id}`}
                    className="block p-space-sm rounded-xl bg-surface-container-low hover:bg-surface-container transition-colors"
                  >
                    <p className="font-label-md text-label-md text-on-surface font-semibold line-clamp-1">
                      {ev.title}
                    </p>
                    <div className="flex items-center justify-between text-body-sm text-on-surface-variant mt-1 tabular-nums">
                      <span>{formatDate(ev.date)}</span>
                      <span className="font-semibold text-primary">
                        {ev.registeredCount || 0}/{ev.capacity}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
