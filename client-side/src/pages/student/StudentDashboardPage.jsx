import { useEffect, useMemo, useState } from 'react';
import {
  AlarmClock,
  ArrowRight,
  Bell,
  Calendar,
  CheckCircle2,
  Compass,
  MapPin,
  Ticket,
  UserCheck,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import EmptyState from '../../components/common/EmptyState';
import Loader from '../../components/common/Loader';
import MetricCard from '../../components/common/MetricCard';
import StatusBadge from '../../components/common/StatusBadge';
import EventCard from '../../components/events/EventCard';
import { useAuth } from '../../context/useAuth';
import { useNotifications } from '../../context/useNotifications';
import { SAMPLE_EVENTS } from '../../data/mockEvents';
import eventService from '../../services/eventService';
import registrationService from '../../services/registrationService';
import { ROUTES } from '../../utils/constants';
import { formatCurrency, formatDate, formatRelativeTime } from '../../utils/formatters';

/**
 * Student Dashboard page faithful to Stitch student_dashboard_campusconnect & PRD Section 6.2.
 */
export default function StudentDashboardPage() {
  const { user } = useAuth();
  const { notifications, unreadCount } = useNotifications();

  const [registrations, setRegistrations] = useState([]);
  const [recommendedEvents, setRecommendedEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [nowTimestamp] = useState(() => Date.now());

  useEffect(() => {
    let isMounted = true;

    async function loadDashboard() {
      try {
        const [regRes, eventsRes] = await Promise.allSettled([
          registrationService.getMyEvents(),
          eventService.getEvents({ limit: 3 }),
        ]);

        if (!isMounted) return;

        if (regRes.status === 'fulfilled') {
          const list = regRes.value?.registrations || regRes.value || [];
          setRegistrations(Array.isArray(list) ? list : []);
        }

        if (eventsRes.status === 'fulfilled') {
          const list = eventsRes.value?.events || [];
          setRecommendedEvents(list.slice(0, 3));
        } else {
          setRecommendedEvents(SAMPLE_EVENTS.slice(0, 3));
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    loadDashboard();
    return () => {
      isMounted = false;
    };
  }, []);

  const stats = useMemo(() => {
    const weekLater = nowTimestamp + 7 * 24 * 60 * 60 * 1000;

    const upcomingThisWeek = registrations.filter((reg) => {
      const time = new Date(reg.event?.date).getTime();
      return time >= nowTimestamp && time <= weekLater;
    }).length;

    const freeCount = registrations.filter(
      (reg) => reg.paymentStatus === 'free'
    ).length;

    const attendedCount = registrations.filter(
      (reg) => reg.attendanceStatus === 'present'
    ).length;

    return {
      total: registrations.length,
      upcomingThisWeek,
      freeCount,
      attendedCount,
    };
  }, [registrations, nowTimestamp]);

  const nextUpcoming = useMemo(() => {
    const upcoming = registrations
      .filter((reg) => new Date(reg.event?.date).getTime() >= nowTimestamp)
      .sort((a, b) => new Date(a.event?.date) - new Date(b.event?.date));
    return upcoming[0] || null;
  }, [registrations, nowTimestamp]);

  const firstName = user?.name?.split(' ')[0] || 'Student';

  if (loading) {
    return <Loader label="Loading your student workspace..." />;
  }

  return (
    <div className="flex flex-col gap-space-xl">
      {/* Welcome & Master Action Header */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-space-md">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-secondary-fixed text-on-secondary-fixed font-label-sm text-label-sm">
            <span className="w-2 h-2 rounded-full bg-secondary animate-pulse" />
            <span>Active Student Portal</span>
            {user?.enrollmentNumber && <span>• {user.enrollmentNumber}</span>}
          </div>
          <h1 className="font-headline-lg text-headline-lg text-on-surface tracking-tight">
            Welcome back, {firstName}!
          </h1>
          <p className="font-body-md text-body-md text-on-surface-variant max-w-2xl">
            Track your registered events, view payment confirmations, and discover upcoming
            campus activities.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-space-sm">
          <Link
            to={ROUTES.STUDENT_MY_EVENTS}
            className="inline-flex items-center gap-space-xs h-10 px-space-md rounded-xl bg-surface-container-high text-on-surface hover:bg-surface-container-highest transition-colors font-label-md text-label-md"
          >
            <Ticket className="w-4 h-4" />
            <span>My Events</span>
          </Link>
          <Link
            to={ROUTES.EXPLORE}
            className="inline-flex items-center gap-space-xs h-10 px-space-md rounded-xl bg-primary text-on-primary hover:bg-primary-container transition-all shadow-sm font-label-md text-label-md"
          >
            <Compass className="w-4 h-4" />
            <span>Explore New Events</span>
          </Link>
        </div>
      </section>

      {/* KPI Statistics Matrix */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-space-md">
        <MetricCard
          label="Registered Events"
          value={stats.total}
          icon={Ticket}
          badge={<StatusBadge status="active" />}
          subtitle="Total active bookings"
        />
        <MetricCard
          label="Upcoming This Week"
          value={stats.upcomingThisWeek}
          icon={AlarmClock}
          iconBgClass="bg-tertiary-fixed text-tertiary"
          subtitle="Scheduled within 7 days"
        />
        <MetricCard
          label="Free Event Passes"
          value={stats.freeCount}
          icon={CheckCircle2}
          iconBgClass="bg-secondary-fixed text-secondary"
          subtitle="Zero-fee student passes"
        />
        <MetricCard
          label="Events Attended"
          value={stats.attendedCount}
          icon={UserCheck}
          iconBgClass="bg-emerald-50 text-emerald-700"
          subtitle="Marked present by organizer"
        />
      </section>

      {/* Next Up Spotlight + Live Campus Alerts */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-space-lg">
        <div className="lg:col-span-8 bg-surface-container-lowest rounded-2xl border border-slate-200 shadow-level-1 overflow-hidden flex flex-col justify-between">
          {nextUpcoming ? (
            <>
              <div className="p-space-lg space-y-space-md">
                <div className="flex flex-wrap items-center justify-between gap-space-sm">
                  <StatusBadge status="published" label="Next Registered Event" pulse />
                  <StatusBadge status={nextUpcoming.registrationStatus || 'confirmed'} />
                </div>

                <div>
                  <h2 className="font-headline-md text-headline-md text-on-surface">
                    {nextUpcoming.event?.title}
                  </h2>
                  <p className="font-body-md text-body-md text-on-surface-variant mt-1 line-clamp-2">
                    {nextUpcoming.event?.description}
                  </p>
                </div>

                <div className="flex flex-wrap gap-space-md pt-1 font-label-md text-label-md text-on-surface">
                  <span className="inline-flex items-center gap-1.5 tabular-nums">
                    <Calendar className="w-4 h-4 text-primary" />
                    <span>
                      {formatDate(nextUpcoming.event?.date)} • {nextUpcoming.event?.startTime}
                    </span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-secondary" />
                    <span>{nextUpcoming.event?.venue}</span>
                  </span>
                </div>
              </div>

              <div className="bg-surface-container-low px-space-lg py-space-sm flex flex-wrap items-center justify-between gap-space-sm border-t border-slate-100">
                <span className="font-body-sm text-body-sm text-on-surface">
                  Payment Status:{' '}
                  <strong className="capitalize">{nextUpcoming.paymentStatus}</strong>
                </span>
                <Link
                  to={`/events/${nextUpcoming.event?._id}`}
                  className="inline-flex items-center gap-1.5 h-9 px-space-md rounded-lg bg-primary-container hover:bg-primary text-on-primary font-label-sm text-label-sm font-semibold"
                >
                  <span>View Event Details</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </>
          ) : (
            <div className="p-space-lg flex-1 flex items-center justify-center">
              <EmptyState
                icon={Compass}
                title="No Upcoming Registered Events"
                description="Explore approved technical, cultural, and workshop listings to register for upcoming events."
                actionElement={
                  <Link
                    to={ROUTES.EXPLORE}
                    className="inline-flex items-center justify-center h-10 px-space-md rounded-lg bg-primary-container hover:bg-primary text-on-primary font-label-md"
                  >
                    Browse Published Events
                  </Link>
                }
              />
            </div>
          )}
        </div>

        {/* Notifications Preview Card */}
        <div className="lg:col-span-4 bg-surface-container-lowest rounded-2xl border border-slate-200 shadow-level-1 p-space-md flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-space-md">
              <div className="flex items-center gap-2">
                <Bell className="w-5 h-5 text-primary" />
                <h2 className="font-headline-sm text-headline-sm text-on-surface">
                  Notifications
                </h2>
              </div>
              {unreadCount > 0 && (
                <span className="font-label-sm text-label-sm px-2 py-0.5 rounded-full bg-primary-fixed text-on-primary-fixed font-bold">
                  {unreadCount} New
                </span>
              )}
            </div>

            {notifications.length === 0 ? (
              <p className="font-body-sm text-body-sm text-on-surface-variant py-space-lg text-center">
                You&rsquo;re all caught up! Registration and event updates will appear here.
              </p>
            ) : (
              <div className="space-y-space-sm">
                {notifications.slice(0, 3).map((item) => (
                  <div
                    key={item._id}
                    className={`p-space-sm rounded-xl ${
                      item.read ? 'bg-surface-container-low/60' : 'bg-primary-fixed/30'
                    }`}
                  >
                    <p className="font-label-sm text-label-sm text-on-surface font-semibold">
                      {item.title}
                    </p>
                    <p className="font-body-sm text-body-sm text-on-surface-variant line-clamp-2 mt-0.5">
                      {item.message}
                    </p>
                    <span className="font-body-sm text-[11px] text-outline block mt-1">
                      {formatRelativeTime(item.createdAt)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="pt-space-md mt-space-sm border-t border-slate-100">
            <Link
              to={ROUTES.STUDENT_NOTIFICATIONS}
              className="font-label-sm text-label-sm text-primary hover:underline font-semibold inline-flex items-center gap-1"
            >
              <span>View All Notifications</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </section>

      {/* Registered Events Quick Table */}
      <section className="bg-surface-container-lowest rounded-2xl border border-slate-200 shadow-level-1 p-space-lg">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-space-sm mb-space-md">
          <div>
            <h2 className="font-headline-sm text-headline-sm text-on-surface">
              My Recent Registrations
            </h2>
            <p className="font-body-sm text-body-sm text-on-surface-variant">
              Overview of your confirmed registrations and payment statuses.
            </p>
          </div>
          <Link
            to={ROUTES.STUDENT_MY_EVENTS}
            className="font-label-sm text-label-sm text-primary hover:underline font-semibold"
          >
            View All ({registrations.length}) →
          </Link>
        </div>

        {registrations.length === 0 ? (
          <p className="font-body-md text-body-md text-on-surface-variant py-space-md">
            You haven&rsquo;t registered for any events yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-outline font-label-sm text-label-sm uppercase tracking-wider">
                  <th className="py-3 px-4">Event Name</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Venue</th>
                  <th className="py-3 px-4">Payment</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {registrations.slice(0, 5).map((reg) => (
                  <tr key={reg._id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 px-4 font-label-md text-label-md text-on-surface font-semibold">
                      <Link
                        to={`/events/${reg.event?._id}`}
                        className="hover:text-primary transition-colors"
                      >
                        {reg.event?.title}
                      </Link>
                    </td>
                    <td className="py-3.5 px-4 font-body-sm text-body-sm text-on-surface-variant tabular-nums">
                      {formatDate(reg.event?.date)}
                    </td>
                    <td className="py-3.5 px-4 font-body-sm text-body-sm text-on-surface-variant">
                      {reg.event?.venue}
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusBadge
                        status={reg.paymentStatus}
                        label={
                          reg.paymentStatus === 'free'
                            ? 'Free'
                            : formatCurrency(reg.event?.fee)
                        }
                      />
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusBadge status={reg.registrationStatus || 'confirmed'} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Recommended / Published Events */}
      <section className="space-y-space-md">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-headline-sm text-headline-sm text-on-surface">
              Recently Published Campus Events
            </h2>
            <p className="font-body-sm text-body-sm text-on-surface-variant">
              Open registrations across technical, cultural, and workshop categories.
            </p>
          </div>
          <Link
            to={ROUTES.EXPLORE}
            className="font-label-sm text-label-sm text-primary hover:underline font-semibold"
          >
            Explore All →
          </Link>
        </div>

        {recommendedEvents.length === 0 ? (
          <EmptyState
            icon={Compass}
            title="No published events yet"
            description="Check back soon or browse the public events catalog once organizers publish upcoming activities."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-space-lg">
            {recommendedEvents.map((event) => (
              <EventCard key={event._id} event={event} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
