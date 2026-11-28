import { useEffect, useMemo, useState } from 'react';
import { BarChart3, CalendarCheck, Ticket, UserCheck, UserX } from 'lucide-react';
import { Link } from 'react-router-dom';
import EmptyState from '../../components/common/EmptyState';
import Loader from '../../components/common/Loader';
import MetricCard from '../../components/common/MetricCard';
import StatusBadge from '../../components/common/StatusBadge';
import { SAMPLE_EVENTS } from '../../data/mockEvents';
import eventService from '../../services/eventService';
import { ROUTES } from '../../utils/constants';
import { formatDate } from '../../utils/formatters';

/**
 * Organizer Basic Reports page fulfilling PRD Section 6.17.
 */
export default function OrganizerReportsPage() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    async function loadReportEvents() {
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
    loadReportEvents();
    return () => {
      isMounted = false;
    };
  }, []);

  const summary = useMemo(() => {
    const totalRegistrations = events.reduce(
      (sum, ev) => sum + (Number(ev.registeredCount) || 0),
      0
    );
    const totalPresent = events.reduce(
      (sum, ev) => sum + (Number(ev.presentCount) || 0),
      0
    );
    const totalAbsent = events.reduce(
      (sum, ev) => sum + (Number(ev.absentCount) || 0),
      0
    );

    return {
      totalEvents: events.length,
      totalRegistrations,
      totalPresent,
      totalAbsent,
    };
  }, [events]);

  if (loading) {
    return <Loader label="Compiling organizer reports..." />;
  }

  return (
    <div className="flex flex-col gap-space-lg">
      <div>
        <h1 className="font-headline-lg text-headline-lg text-on-surface">
          Organizer Event Reports
        </h1>
        <p className="font-body-md text-body-md text-on-surface-variant">
          Summary of registrations, seat occupancy, and attendance across your events.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-space-md">
        <MetricCard
          label="Total Events"
          value={summary.totalEvents}
          icon={CalendarCheck}
        />
        <MetricCard
          label="Total Registrations"
          value={summary.totalRegistrations}
          icon={Ticket}
          iconBgClass="bg-secondary-fixed text-secondary"
        />
        <MetricCard
          label="Total Attendance (Present)"
          value={summary.totalPresent}
          icon={UserCheck}
          iconBgClass="bg-emerald-50 text-emerald-700"
        />
        <MetricCard
          label="Total Absent"
          value={summary.totalAbsent}
          icon={UserX}
          iconBgClass="bg-rose-50 text-rose-700"
        />
      </div>

      <section className="bg-surface-container-lowest rounded-2xl border border-slate-200 shadow-level-1 p-space-lg">
        <div className="flex items-center gap-2 mb-space-md">
          <BarChart3 className="w-5 h-5 text-primary" />
          <h2 className="font-headline-sm text-headline-sm text-on-surface">
            Event Registration &amp; Attendance Breakdown
          </h2>
        </div>

        {events.length === 0 ? (
          <EmptyState
            title="No event report data available"
            description="Create and host events to see per-event registration and attendance statistics."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-outline font-label-sm text-label-sm uppercase tracking-wider">
                  <th className="py-3 px-4">Event Name</th>
                  <th className="py-3 px-4">Event Date</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Registered / Capacity</th>
                  <th className="py-3 px-4">Present</th>
                  <th className="py-3 px-4">Absent</th>
                  <th className="py-3 px-4 text-right">Participant List</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {events.map((ev) => (
                  <tr key={ev._id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 px-4 font-label-md text-label-md text-on-surface font-semibold">
                      {ev.title}
                    </td>
                    <td className="py-3.5 px-4 font-body-sm text-body-sm text-on-surface-variant tabular-nums">
                      {formatDate(ev.date)}
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusBadge status={ev.status} />
                    </td>
                    <td className="py-3.5 px-4 font-label-md font-semibold text-on-surface tabular-nums">
                      {ev.registeredCount || 0} / {ev.capacity || 0}
                    </td>
                    <td className="py-3.5 px-4 font-label-md text-emerald-700 font-semibold tabular-nums">
                      {ev.presentCount || 0}
                    </td>
                    <td className="py-3.5 px-4 font-label-md text-rose-700 font-semibold tabular-nums">
                      {ev.absentCount || 0}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <Link
                        to={`${ROUTES.ORGANIZER_PARTICIPANTS}?event=${ev._id}`}
                        className="font-label-sm text-label-sm text-primary hover:underline font-semibold"
                      >
                        View Participants →
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
