import { useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  MapPin,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import AlertBanner from '../../components/common/AlertBanner';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import EmptyState from '../../components/common/EmptyState';
import Loader from '../../components/common/Loader';
import Modal from '../../components/common/Modal';
import StatusBadge from '../../components/common/StatusBadge';
import { adminService } from '../../services/adminService';
import { EVENT_CATEGORIES, EVENT_STATUS } from '../../utils/constants';

const STATUS_TABS = [
  { label: 'All Proposals', value: 'all' },
  { label: 'Pending Clearance', value: EVENT_STATUS.PENDING },
  { label: 'Published', value: EVENT_STATUS.PUBLISHED },
  { label: 'Rejected', value: EVENT_STATUS.REJECTED },
];

export default function EventApprovalsPage() {
  const [loading, setLoading] = useState(true);
  const [events, setEvents] = useState([]);
  const [selectedStatusTab, setSelectedStatusTab] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [alert, setAlert] = useState(null);

  // Review modal
  const [selectedEvent, setSelectedEvent] = useState(null);

  // Approve dialog
  const [eventToApprove, setEventToApprove] = useState(null);
  const [isApproving, setIsApproving] = useState(false);

  // Reject modal
  const [eventToReject, setEventToReject] = useState(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [isRejecting, setIsRejecting] = useState(false);

  useEffect(() => {
    let isMounted = true;

    async function loadProposals() {
      try {
        const res = await adminService.getEvents();
        if (isMounted && res.success) {
          setEvents(res.events || []);
        }
      } catch (err) {
        if (isMounted) {
          setAlert({
            type: 'error',
            message:
              err?.message || 'Could not load event proposals. Displaying offline queue.',
          });
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    loadProposals();

    return () => {
      isMounted = false;
    };
  }, []);

  const handleConfirmApprove = async () => {
    if (!eventToApprove) return;
    setIsApproving(true);
    try {
      const res = await adminService.approveEvent(eventToApprove._id);
      if (res.success) {
        setAlert({
          type: 'success',
          message: `"${eventToApprove.title}" successfully approved and published across campus.`,
        });
        setEvents((prev) =>
          prev.map((e) =>
            e._id === eventToApprove._id
              ? { ...e, status: EVENT_STATUS.PUBLISHED, rejectionReason: null }
              : e
          )
        );
        setEventToApprove(null);
        setSelectedEvent(null);
      }
    } catch (err) {
      setAlert({ type: 'error', message: err?.message || 'Failed to approve proposal.' });
    } finally {
      setIsApproving(false);
    }
  };

  const handleConfirmReject = async () => {
    if (!eventToReject || !rejectionReason.trim()) return;
    setIsRejecting(true);
    try {
      const res = await adminService.rejectEvent(eventToReject._id, rejectionReason.trim());
      if (res.success) {
        setAlert({
          type: 'info',
          message: `Proposal "${eventToReject.title}" rejected with feedback dispatched.`,
        });
        setEvents((prev) =>
          prev.map((e) =>
            e._id === eventToReject._id
              ? { ...e, status: EVENT_STATUS.REJECTED, rejectionReason: rejectionReason.trim() }
              : e
          )
        );
        setEventToReject(null);
        setRejectionReason('');
        setSelectedEvent(null);
      }
    } catch (err) {
      setAlert({ type: 'error', message: err?.message || 'Failed to reject proposal.' });
    } finally {
      setIsRejecting(false);
    }
  };

  const filteredEvents = useMemo(() => {
    return events.filter((e) => {
      if (selectedStatusTab !== 'all' && e.status !== selectedStatusTab) {
        return false;
      }
      if (categoryFilter !== 'all' && e.category !== categoryFilter) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesTitle = (e.title || '').toLowerCase().includes(q);
        const matchesVenue = (e.venue || '').toLowerCase().includes(q);
        const matchesOrg =
          (e.organizer?.organizationName || '').toLowerCase().includes(q) ||
          (e.organizer?.name || '').toLowerCase().includes(q);
        return matchesTitle || matchesVenue || matchesOrg;
      }
      return true;
    });
  }, [events, selectedStatusTab, categoryFilter, searchQuery]);

  const pendingCount = events.filter((e) => e.status === EVENT_STATUS.PENDING).length;

  return (
    <div className="flex flex-col gap-space-lg">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-space-md">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="font-headline-lg text-headline-lg text-on-surface">Event Approvals Desk</h1>
            {pendingCount > 0 && (
              <span className="px-2.5 py-0.5 rounded-full bg-error-container text-on-error-container font-label-sm text-xs font-bold animate-pulse">
                {pendingCount} Pending
              </span>
            )}
          </div>
          <p className="font-body-md text-sm text-on-surface-variant mt-1">
            Institutional clearance queue for student club events, venue allocations, and budget approvals.
          </p>
        </div>
      </div>

      {alert && (
        <AlertBanner
          variant={alert.type}
          message={alert.message}
          onDismiss={() => setAlert(null)}
        />
      )}

      {/* Filter Tabs & Search Bar */}
      <div className="bg-surface-container-lowest p-space-md rounded-xl shadow-xs border border-slate-200/80 flex flex-col md:flex-row md:items-center justify-between gap-space-md">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {STATUS_TABS.map((tab) => {
            const isActive = selectedStatusTab === tab.value;
            const count =
              tab.value === 'all'
                ? events.length
                : events.filter((e) => e.status === tab.value).length;

            return (
              <button
                key={tab.value}
                type="button"
                onClick={() => setSelectedStatusTab(tab.value)}
                className={`px-3.5 py-1.5 rounded-lg font-label-sm text-xs font-semibold whitespace-nowrap transition-colors flex items-center gap-1.5 cursor-pointer ${
                  isActive
                    ? 'bg-primary-container text-on-primary shadow-xs'
                    : 'bg-surface-container-low text-on-surface hover:bg-surface-container'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                    isActive ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-700'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <div className="relative flex-1 md:w-64">
            <Search className="w-4 h-4 text-outline absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search proposal or club..."
              className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 bg-surface-container-low focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
            />
          </div>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3 py-1.5 text-xs rounded-lg border border-slate-200 bg-surface-container-low text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
          >
            <option value="all">All Categories</option>
            {EVENT_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Main Proposals Content */}
      {loading ? (
        <Loader label="Loading clearance queue..." />
      ) : filteredEvents.length === 0 ? (
        <EmptyState
          icon={ShieldCheck}
          title="No Proposals Match Criteria"
          description="Try broadening your status tabs, search query, or category filters."
        />
      ) : (
        <div className="bg-surface-container-lowest rounded-xl shadow-xs border border-slate-200/80 overflow-hidden">
          <div className="overflow-x-auto w-full">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-surface-container-low text-outline font-label-sm text-xs uppercase tracking-wider">
                  <th className="py-3 px-space-md pl-space-lg font-semibold">Event Proposal</th>
                  <th className="py-3 px-space-md font-semibold">Organizer / Society</th>
                  <th className="py-3 px-space-md font-semibold">Schedule &amp; Venue</th>
                  <th className="py-3 px-space-md font-semibold">Capacity &amp; Fee</th>
                  <th className="py-3 px-space-md font-semibold">Status</th>
                  <th className="py-3 px-space-md pr-space-lg text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-body-sm text-sm">
                {filteredEvents.map((event) => (
                  <tr key={event._id} className="hover:bg-surface-container-low/50 transition-colors">
                    <td className="py-3.5 px-space-md pl-space-lg">
                      <div className="min-w-0">
                        <div className="font-label-md text-sm font-semibold text-on-surface">
                          {event.title}
                        </div>
                        <span className="inline-block mt-0.5 px-2 py-0.5 rounded text-[10px] font-semibold bg-surface-container-high text-primary">
                          {event.category}
                        </span>
                      </div>
                    </td>

                    <td className="py-3.5 px-space-md whitespace-nowrap">
                      <div className="font-medium text-xs text-on-surface">
                        {event.organizer?.organizationName || 'Campus Society'}
                      </div>
                      <div className="text-[11px] text-outline">
                        {event.organizer?.name} • {event.organizer?.email}
                      </div>
                    </td>

                    <td className="py-3.5 px-space-md whitespace-nowrap">
                      <div className="font-medium text-xs text-on-surface flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-primary" />
                        {new Date(event.date).toLocaleDateString('en-IN', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })}
                      </div>
                      <div className="text-[11px] text-outline flex items-center gap-1 mt-0.5">
                        <MapPin className="w-3 h-3 text-outline" />
                        <span className="truncate max-w-[150px]">{event.venue}</span>
                      </div>
                    </td>

                    <td className="py-3.5 px-space-md whitespace-nowrap">
                      <div className="font-medium text-xs text-on-surface">
                        {event.capacity} Students
                      </div>
                      <div className="text-[11px] text-on-surface-variant">
                        {event.fee > 0 ? `₹${event.fee} per pass` : 'Free Event'}
                      </div>
                    </td>

                    <td className="py-3.5 px-space-md whitespace-nowrap">
                      <StatusBadge status={event.status} />
                      {event.status === EVENT_STATUS.REJECTED && event.rejectionReason && (
                        <div className="text-[10px] text-error mt-1 truncate max-w-[140px]" title={event.rejectionReason}>
                          Reason: {event.rejectionReason}
                        </div>
                      )}
                    </td>

                    <td className="py-3.5 px-space-md pr-space-lg text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5 justify-end">
                        <button
                          type="button"
                          onClick={() => setSelectedEvent(event)}
                          className="px-2.5 py-1.5 rounded-lg bg-surface-container-low text-on-surface hover:bg-surface-container font-label-sm text-xs font-medium transition-colors cursor-pointer"
                        >
                          Details
                        </button>

                        {event.status === EVENT_STATUS.PENDING && (
                          <>
                            <button
                              type="button"
                              onClick={() => setEventToApprove(event)}
                              className="px-2.5 py-1.5 rounded-lg bg-primary-container text-on-primary hover:bg-primary font-label-sm text-xs font-semibold shadow-xs transition-colors cursor-pointer"
                            >
                              Approve
                            </button>
                            <button
                              type="button"
                              onClick={() => setEventToReject(event)}
                              className="p-1.5 rounded-lg hover:bg-rose-50 text-error transition-colors cursor-pointer"
                              title="Reject Proposal"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Review Modal */}
      {selectedEvent && (
        <Modal
          isOpen={Boolean(selectedEvent)}
          onClose={() => setSelectedEvent(null)}
          title="Institutional Proposal Dossier"
          maxWidthClass="max-w-2xl"
        >
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-4 pb-3 border-b border-slate-100">
              <div>
                <span className="inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold bg-surface-container-high text-primary mb-1">
                  {selectedEvent.category}
                </span>
                <h3 className="font-headline-sm text-lg font-bold text-on-surface">
                  {selectedEvent.title}
                </h3>
                <p className="text-xs text-on-surface-variant mt-0.5">
                  Organized by: <strong>{selectedEvent.organizer?.organizationName || selectedEvent.organizer?.name}</strong>
                </p>
              </div>
              <StatusBadge status={selectedEvent.status} />
            </div>

            <p className="text-sm text-on-surface leading-relaxed">{selectedEvent.description}</p>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3 bg-surface-container-low rounded-xl text-xs">
              <div>
                <span className="text-outline block">Event Schedule</span>
                <strong className="text-on-surface">
                  {new Date(selectedEvent.date).toLocaleDateString('en-IN', {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  })}
                </strong>
                <span className="text-[11px] text-on-surface-variant block">
                  {selectedEvent.startTime || '09:00 AM'} - {selectedEvent.endTime || '05:00 PM'}
                </span>
              </div>
              <div>
                <span className="text-outline block">Allocated Venue</span>
                <strong className="text-on-surface truncate block">{selectedEvent.venue}</strong>
              </div>
              <div>
                <span className="text-outline block">Approved Capacity</span>
                <strong className="text-on-surface">{selectedEvent.capacity} Students</strong>
              </div>
              <div>
                <span className="text-outline block">Student Pricing</span>
                <strong className="text-on-surface">
                  {selectedEvent.fee > 0 ? `₹${selectedEvent.fee}` : 'Free RSVP'}
                </strong>
              </div>
            </div>

            {selectedEvent.status === EVENT_STATUS.REJECTED && selectedEvent.rejectionReason && (
              <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs">
                <span className="font-bold text-error block mb-0.5">Dean Rejection Feedback:</span>
                <p className="text-rose-900">{selectedEvent.rejectionReason}</p>
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
              {selectedEvent.status === EVENT_STATUS.PENDING ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setEventToReject(selectedEvent);
                      setSelectedEvent(null);
                    }}
                    className="px-4 py-2 rounded-lg border border-rose-200 text-error hover:bg-rose-50 text-xs font-semibold transition-colors cursor-pointer"
                  >
                    Reject Proposal
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEventToApprove(selectedEvent);
                      setSelectedEvent(null);
                    }}
                    className="px-4 py-2 rounded-lg bg-primary-container text-on-primary hover:bg-primary text-xs font-semibold shadow-xs transition-colors cursor-pointer"
                  >
                    Approve &amp; Publish
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => setSelectedEvent(null)}
                  className="px-4 py-2 rounded-lg bg-surface-container-low text-on-surface hover:bg-surface-container text-xs font-medium cursor-pointer"
                >
                  Close Dossier
                </button>
              )}
            </div>
          </div>
        </Modal>
      )}

      {/* Confirm Approve Dialog */}
      <ConfirmDialog
        isOpen={Boolean(eventToApprove)}
        title="Approve Event Proposal"
        message={`Are you sure you want to approve "${eventToApprove?.title}"? It will immediately be published and visible to all students for registration.`}
        confirmLabel="Approve & Publish"
        variant="primary"
        loading={isApproving}
        onConfirm={handleConfirmApprove}
        onClose={() => setEventToApprove(null)}
      />

      {/* Reject Reason Modal */}
      {eventToReject && (
        <Modal
          isOpen={Boolean(eventToReject)}
          onClose={() => {
            setEventToReject(null);
            setRejectionReason('');
          }}
          title="Reject Event Proposal"
          maxWidthClass="max-w-md"
        >
          <div className="space-y-4">
            <p className="text-sm text-on-surface-variant">
              Provide feedback or compliance reasons for declining{' '}
              <strong>&ldquo;{eventToReject.title}&rdquo;</strong>. The organizer will be notified immediately.
            </p>
            <div>
              <label
                htmlFor="approvals-rejection-reason"
                className="block font-label-md text-xs font-semibold text-on-surface mb-1.5"
              >
                Rejection Reason / Guidance <span className="text-error">*</span>
              </label>
              <textarea
                id="approvals-rejection-reason"
                rows={4}
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="e.g., Venue conflict with Semester Exams, or missing safety clearance..."
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-surface-container-lowest focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              />
            </div>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  setEventToReject(null);
                  setRejectionReason('');
                }}
                className="px-4 py-2 rounded-lg border border-slate-200 text-on-surface hover:bg-surface-container-low text-xs font-medium cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!rejectionReason.trim() || isRejecting}
                onClick={handleConfirmReject}
                className="px-4 py-2 rounded-lg bg-error text-on-error hover:bg-error/90 disabled:opacity-50 text-xs font-semibold shadow-xs cursor-pointer"
              >
                {isRejecting ? 'Rejecting...' : 'Confirm Rejection'}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
