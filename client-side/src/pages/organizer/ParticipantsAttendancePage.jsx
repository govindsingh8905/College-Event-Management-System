import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Search,
  UserCheck,
  UserX,
  Users,
  X,
} from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import AlertBanner from '../../components/common/AlertBanner';
import EmptyState from '../../components/common/EmptyState';
import Loader, { TableSkeleton } from '../../components/common/Loader';
import MetricCard from '../../components/common/MetricCard';
import StatusBadge from '../../components/common/StatusBadge';
import { SAMPLE_EVENTS } from '../../data/mockEvents';
import eventService from '../../services/eventService';
import registrationService from '../../services/registrationService';
import { ATTENDANCE_STATUS } from '../../utils/constants';
import { formatDate, getInitials } from '../../utils/formatters';

/**
 * Organizer Participant Roster & Manual Attendance Tracking page
 * faithful to Stitch participant_attendance_management_campusconnect & PRD Sections 6.10-6.11.
 */
export default function ParticipantsAttendancePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [events, setEvents] = useState([]);
  const [selectedEventId, setSelectedEventId] = useState(
    () => searchParams.get('event') || ''
  );
  const [participants, setParticipants] = useState([]);
  const [loadingEvents, setLoadingEvents] = useState(true);
  const [loadingRoster, setLoadingRoster] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [attendanceFilter, setAttendanceFilter] = useState('all');
  const [updatingId, setUpdatingId] = useState(null);
  const [errorBanner, setErrorBanner] = useState('');

  useEffect(() => {
    let isMounted = true;
    async function loadEvents() {
      try {
        const res = await eventService.getOrganizerEvents();
        const list = res?.events || res || [];
        if (isMounted) {
          setEvents(Array.isArray(list) ? list : []);
          if (list.length > 0) {
            setSelectedEventId((prev) => prev || list[0]._id);
          }
        }
      } catch {
        if (isMounted) {
          const fallback = SAMPLE_EVENTS.slice(0, 4);
          setEvents(fallback);
          if (fallback.length > 0) {
            setSelectedEventId((prev) => prev || fallback[0]._id);
          }
        }
      } finally {
        if (isMounted) setLoadingEvents(false);
      }
    }
    loadEvents();
    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (!selectedEventId) return undefined;
    let isMounted = true;

    async function loadParticipants() {
      setLoadingRoster(true);
      try {
        const res = await registrationService.getEventParticipants(selectedEventId);
        const list = res?.participants || res || [];
        if (isMounted) {
          setParticipants(Array.isArray(list) ? list : []);
          setErrorBanner('');
        }
      } catch (err) {
        if (isMounted) {
          setParticipants([]);
          if (err?.response || err?.status) {
            setErrorBanner(err?.message || 'Unable to load participants for this event.');
          }
        }
      } finally {
        if (isMounted) setLoadingRoster(false);
      }
    }

    loadParticipants();
    return () => {
      isMounted = false;
    };
  }, [selectedEventId]);

  const handleEventChange = (nextEventId) => {
    setSelectedEventId(nextEventId);
    setSearchParams(nextEventId ? { event: nextEventId } : {}, { replace: true });
  };

  const handleMarkAttendance = async (registrationId, nextStatus) => {
    setUpdatingId(registrationId);
    setErrorBanner('');
    try {
      await registrationService.markAttendance(registrationId, nextStatus);
      setParticipants((prev) =>
        prev.map((item) =>
          item._id === registrationId
            ? { ...item, attendanceStatus: nextStatus }
            : item
        )
      );
    } catch (err) {
      setErrorBanner(err?.message || 'Failed to update attendance record.');
    } finally {
      setUpdatingId(null);
    }
  };

  const metrics = useMemo(() => {
    const total = participants.length;
    const present = participants.filter(
      (p) => p.attendanceStatus === ATTENDANCE_STATUS.PRESENT
    ).length;
    const absent = participants.filter(
      (p) => p.attendanceStatus === ATTENDANCE_STATUS.ABSENT
    ).length;
    const unmarked = total - present - absent;
    const rate = total > 0 ? Math.round((present / total) * 100) : 0;

    return { total, present, absent, unmarked, rate };
  }, [participants]);

  const filteredParticipants = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return participants.filter((p) => {
      if (attendanceFilter !== 'all' && p.attendanceStatus !== attendanceFilter) {
        return false;
      }
      if (q) {
        const text = [
          p.student?.name,
          p.student?.enrollmentNumber,
          p.student?.email,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!text.includes(q)) return false;
      }
      return true;
    });
  }, [participants, attendanceFilter, searchQuery]);

  if (loadingEvents) {
    return <Loader label="Loading event workspace..." />;
  }

  return (
    <div className="flex flex-col gap-space-lg">
      {/* Header & Workspace Selector */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-space-md">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-space-sm">
            <h1 className="font-headline-lg text-headline-lg text-on-surface tracking-tight">
              Participants &amp; Attendance Management
            </h1>
            <StatusBadge status="published" label="Manual Attendance" pulse />
          </div>

          <div className="inline-flex items-center bg-surface-container-low px-3 py-2 rounded-xl border border-slate-200 gap-2 w-full sm:w-auto">
            <span className="font-label-sm text-[11px] text-on-surface-variant uppercase tracking-wider shrink-0">
              Event:
            </span>
            <select
              aria-label="Select Event Workspace"
              value={selectedEventId}
              onChange={(e) => handleEventChange(e.target.value)}
              className="bg-transparent font-label-md text-label-md text-on-surface font-semibold focus:outline-none cursor-pointer w-full sm:w-auto"
            >
              {events.map((ev) => (
                <option key={ev._id} value={ev._id}>
                  {ev.title} ({formatDate(ev.date)})
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {errorBanner && (
        <AlertBanner
          variant="error"
          message={errorBanner}
          onDismiss={() => setErrorBanner('')}
        />
      )}

      {/* Attendance KPI Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-space-md">
        <MetricCard
          label="Total Registered"
          value={metrics.total}
          icon={Users}
          subtitle="Confirmed student participants"
        />
        <MetricCard
          label="Present"
          value={metrics.present}
          icon={UserCheck}
          iconBgClass="bg-emerald-50 text-emerald-700"
          subtitle={`${metrics.rate}% attendance rate`}
          progress={metrics.rate}
        />
        <MetricCard
          label="Absent"
          value={metrics.absent}
          icon={UserX}
          iconBgClass="bg-rose-50 text-rose-700"
          subtitle="Marked absent"
        />
        <MetricCard
          label="Unmarked"
          value={metrics.unmarked}
          icon={Users}
          iconBgClass="bg-slate-100 text-slate-700"
          subtitle="Pending attendance check"
        />
      </div>

      {/* Participant Roster Container */}
      <section className="bg-surface-container-lowest rounded-2xl border border-slate-200 shadow-level-1 overflow-hidden">
        <div className="p-space-md border-b border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-space-sm">
          <div className="relative flex items-center w-full lg:max-w-md h-10 px-3 rounded-lg bg-surface-container-low border border-transparent focus-within:border-primary-container focus-within:bg-surface-container-lowest">
            <Search className="w-4 h-4 text-outline mr-2 shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search student name, enrollment number, or email..."
              className="w-full bg-transparent font-body-sm text-on-surface placeholder:text-outline focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { key: 'all', label: `All (${metrics.total})` },
              { key: ATTENDANCE_STATUS.PRESENT, label: `Present (${metrics.present})` },
              { key: ATTENDANCE_STATUS.ABSENT, label: `Absent (${metrics.absent})` },
              { key: ATTENDANCE_STATUS.UNMARKED, label: `Unmarked (${metrics.unmarked})` },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setAttendanceFilter(tab.key)}
                className={`px-3 py-1.5 rounded-lg font-label-sm text-label-sm transition-colors ${
                  attendanceFilter === tab.key
                    ? 'bg-primary-container text-on-primary font-semibold'
                    : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {loadingRoster ? (
          <div className="p-space-md">
            <TableSkeleton rows={5} columns={6} />
          </div>
        ) : filteredParticipants.length === 0 ? (
          <div className="p-space-lg">
            <EmptyState
              icon={Users}
              title="No registered participants found"
              description="Student participants registered for this event will appear in this roster once enrolled."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-outline font-label-sm text-label-sm uppercase tracking-wider">
                  <th className="py-3 px-4">Student Name</th>
                  <th className="py-3 px-4">Enrollment No.</th>
                  <th className="py-3 px-4">Email</th>
                  <th className="py-3 px-4">Registration Date</th>
                  <th className="py-3 px-4">Payment</th>
                  <th className="py-3 px-4">Attendance</th>
                  <th className="py-3 px-4 text-right">Mark Attendance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredParticipants.map((reg) => {
                  const isPresent = reg.attendanceStatus === ATTENDANCE_STATUS.PRESENT;
                  const isAbsent = reg.attendanceStatus === ATTENDANCE_STATUS.ABSENT;
                  const busy = updatingId === reg._id;

                  return (
                    <tr key={reg._id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-space-sm">
                          <div className="w-9 h-9 rounded-full bg-primary-fixed text-primary font-label-sm font-bold flex items-center justify-center shrink-0">
                            {getInitials(reg.student?.name)}
                          </div>
                          <span className="font-label-md text-label-md text-on-surface font-semibold">
                            {reg.student?.name || 'Student'}
                          </span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs text-on-surface font-medium">
                        {reg.student?.enrollmentNumber || '—'}
                      </td>
                      <td className="py-3.5 px-4 font-body-sm text-body-sm text-on-surface-variant">
                        {reg.student?.email}
                      </td>
                      <td className="py-3.5 px-4 font-body-sm text-body-sm text-on-surface-variant tabular-nums whitespace-nowrap">
                        {formatDate(reg.registrationDate || reg.createdAt)}
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusBadge status={reg.paymentStatus} />
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusBadge status={reg.attendanceStatus || 'unmarked'} />
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={busy || isPresent}
                            onClick={() =>
                              handleMarkAttendance(reg._id, ATTENDANCE_STATUS.PRESENT)
                            }
                            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg font-label-sm text-label-sm transition-colors ${
                              isPresent
                                ? 'bg-emerald-600 text-white'
                                : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border border-emerald-200'
                            } disabled:opacity-60`}
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>Present</span>
                          </button>

                          <button
                            type="button"
                            disabled={busy || isAbsent}
                            onClick={() =>
                              handleMarkAttendance(reg._id, ATTENDANCE_STATUS.ABSENT)
                            }
                            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg font-label-sm text-label-sm transition-colors ${
                              isAbsent
                                ? 'bg-rose-600 text-white'
                                : 'bg-rose-50 text-rose-800 hover:bg-rose-100 border border-rose-200'
                            } disabled:opacity-60`}
                          >
                            <X className="w-3.5 h-3.5" />
                            <span>Absent</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
