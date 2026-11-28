import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Clock,
  CreditCard,
  Download,
  FileText,
  Filter,
  GraduationCap,
  History,
  Radio,
  ShieldCheck,
  TrendingUp,
  UserPlus,
  Users,
  X,
  Zap,
} from 'lucide-react';
import AlertBanner from '../../components/common/AlertBanner';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import Loader from '../../components/common/Loader';
import Modal from '../../components/common/Modal';
import StatusBadge from '../../components/common/StatusBadge';
import { adminService } from '../../services/adminService';
import { ROUTES } from '../../utils/constants';

export default function AdminDashboardPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [metrics, setMetrics] = useState(null);
  const [recentApprovals, setRecentApprovals] = useState([]);
  const [recentPayments, setRecentPayments] = useState([]);
  const [alert, setAlert] = useState(null);

  // Review & Approval state
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [isApproving, setIsApproving] = useState(false);
  const [eventToApprove, setEventToApprove] = useState(null);

  // Rejection state
  const [eventToReject, setEventToReject] = useState(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [isRejecting, setIsRejecting] = useState(false);

  useEffect(() => {
    let isMounted = true;

    async function loadData() {
      try {
        const res = await adminService.getDashboardMetrics();
        if (isMounted && res.success) {
          setMetrics(res.metrics);
          setRecentApprovals(res.recentApprovals || []);
          setRecentPayments(res.recentPayments || []);
        }
      } catch (err) {
        if (isMounted) {
          setAlert({
            type: 'error',
            message:
              err?.message ||
              'Could not fetch live telemetry. Displaying cached institutional status.',
          });
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    loadData();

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
          message: `"${eventToApprove.title}" approved and published across campus.`,
        });
        setRecentApprovals((prev) => prev.filter((e) => e._id !== eventToApprove._id));
        setMetrics((prev) =>
          prev
            ? {
                ...prev,
                pendingApprovals: Math.max(0, (prev.pendingApprovals ?? 0) - 1),
              }
            : prev
        );
        setEventToApprove(null);
        setSelectedEvent(null);
      }
    } catch (err) {
      setAlert({ type: 'error', message: err?.message || 'Failed to approve event proposal.' });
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
          message: `Event proposal rejected. Reason dispatched to ${eventToReject.organizer?.name || 'organizer'}.`,
        });
        setRecentApprovals((prev) => prev.filter((e) => e._id !== eventToReject._id));
        setMetrics((prev) =>
          prev
            ? {
                ...prev,
                pendingApprovals: Math.max(0, (prev.pendingApprovals ?? 0) - 1),
              }
            : prev
        );
        setEventToReject(null);
        setRejectionReason('');
        setSelectedEvent(null);
      }
    } catch (err) {
      setAlert({ type: 'error', message: err?.message || 'Failed to reject event.' });
    } finally {
      setIsRejecting(false);
    }
  };

  if (loading) {
    return <Loader label="Connecting to institutional operations center..." />;
  }

  return (
    <div className="flex flex-col gap-space-lg">
      {/* Institutional Top Banner */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-space-md pb-space-xs">
        <div className="flex flex-col gap-1 min-w-0">
          <div className="flex items-center gap-space-sm flex-wrap">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface-container-high text-primary font-label-sm text-label-sm font-semibold tracking-wide">
              <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
              Academic Year 2026-27 • University Oversight Tier
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-surface-container-low text-on-surface-variant font-label-sm text-label-sm">
              <ShieldCheck className="w-3.5 h-3.5 text-tertiary" />
              Central Administration Hub
            </span>
          </div>
          <h1 className="font-headline-lg text-headline-lg text-on-surface tracking-tight mt-1">
            Institutional Operations Console
          </h1>
          <p className="font-body-md text-body-md text-on-surface-variant max-w-3xl">
            Real-time telemetry, club compliance clearance queues, audited student registrations, and
            automated Razorpay gateway reconciliation for campus events.
          </p>
        </div>

        {/* Quick Tool Ribbon */}
        <div className="flex items-center gap-space-sm self-start lg:self-center shrink-0">
          <Link
            to={ROUTES.ADMIN_APPROVALS}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-surface-container-lowest text-on-surface shadow-xs hover:bg-surface-container-low transition-all font-label-md text-label-md border border-slate-200"
          >
            <Filter className="w-4 h-4 text-on-surface-variant" />
            Approvals Desk
          </Link>
          <Link
            to={ROUTES.ADMIN_PAYMENTS}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary-container text-on-primary shadow-xs hover:bg-primary transition-all font-label-md text-label-md font-semibold"
          >
            <Download className="w-4 h-4" />
            Export Full Ledger
          </Link>
        </div>
      </div>

      {alert && (
        <AlertBanner
          variant={alert.type}
          message={alert.message}
          onDismiss={() => setAlert(null)}
        />
      )}

      {/* 6 Critical KPI Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-space-md">
        {/* 1. Total Students */}
        <div className="bg-surface-container-lowest p-space-md rounded-xl shadow-xs border border-slate-100 flex flex-col justify-between hover:shadow-md transition-shadow relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="font-label-sm text-[11px] uppercase tracking-wider text-outline font-semibold">
              Total Students
            </span>
            <div className="w-8 h-8 rounded-lg bg-surface-container-low flex items-center justify-center text-primary">
              <GraduationCap className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="font-stat-counter text-2xl font-bold text-on-surface tracking-tight">
              {(metrics?.totalStudents ?? 0).toLocaleString('en-IN')}
            </div>
            <div className="flex items-center gap-1.5 mt-1 font-label-sm text-xs text-emerald-600 font-semibold">
              <TrendingUp className="w-3.5 h-3.5" />
              Verified Accounts
            </div>
          </div>
          <div className="absolute bottom-0 left-0 right-0 h-1 bg-surface-container">
            <div className="h-full bg-primary-container w-[78%]" />
          </div>
        </div>

        {/* 2. Registered Student Orgs */}
        <div className="bg-surface-container-lowest p-space-md rounded-xl shadow-xs border border-slate-100 flex flex-col justify-between hover:shadow-md transition-shadow relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="font-label-sm text-[11px] uppercase tracking-wider text-outline font-semibold">
              Student Orgs
            </span>
            <div className="w-8 h-8 rounded-lg bg-surface-container-low flex items-center justify-center text-primary">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="font-stat-counter text-2xl font-bold text-on-surface tracking-tight">
              {metrics?.activeOrganizers ?? 0}
            </div>
            <div className="flex items-center gap-1.5 mt-1 font-label-sm text-xs text-on-surface-variant font-medium">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              Active Chartered Clubs
            </div>
          </div>
          <div className="absolute bottom-0 left-0 right-0 h-1 bg-surface-container">
            <div className="h-full bg-secondary-container w-[92%]" />
          </div>
        </div>

        {/* 3. Total Platform Events */}
        <div className="bg-surface-container-lowest p-space-md rounded-xl shadow-xs border border-slate-100 flex flex-col justify-between hover:shadow-md transition-shadow relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="font-label-sm text-[11px] uppercase tracking-wider text-outline font-semibold">
              Platform Events
            </span>
            <div className="w-8 h-8 rounded-lg bg-surface-container-low flex items-center justify-center text-primary">
              <Zap className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="font-stat-counter text-2xl font-bold text-on-surface tracking-tight">
              {metrics?.platformEvents ?? 0}
            </div>
            <div className="flex items-center gap-1 mt-1 font-label-sm text-xs text-primary font-semibold">
              <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
              {metrics?.publishedEvents ?? 0} Published
            </div>
          </div>
          <div className="absolute bottom-0 left-0 right-0 h-1 bg-surface-container">
            <div className="h-full bg-primary-container w-[65%]" />
          </div>
        </div>

        {/* 4. Approvals Queue (Urgent) */}
        <div className="bg-surface-container-lowest p-space-md rounded-xl shadow-xs border border-rose-100 flex flex-col justify-between hover:shadow-md transition-shadow relative overflow-hidden bg-gradient-to-br from-surface-container-lowest via-surface-container-lowest to-rose-50">
          <div className="flex items-center justify-between">
            <span className="font-label-sm text-[11px] uppercase tracking-wider text-error font-bold">
              Approvals Queue
            </span>
            <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-error text-on-error font-label-sm text-[10px] font-bold shadow-xs">
              {metrics?.pendingApprovals ?? 0}
            </span>
          </div>
          <div className="mt-3">
            <div className="font-stat-counter text-2xl font-bold text-error tracking-tight">
              {metrics?.pendingApprovals ?? 0}
            </div>
            <div className="flex items-center gap-1 mt-1 font-label-sm text-xs text-error font-semibold">
              <AlertCircle className="w-3.5 h-3.5" />
              Action Required
            </div>
          </div>
          <div className="absolute bottom-0 left-0 right-0 h-1 bg-error-container">
            <div className="h-full bg-error w-full" />
          </div>
        </div>

        {/* 5. Total Registrations */}
        <div className="bg-surface-container-lowest p-space-md rounded-xl shadow-xs border border-slate-100 flex flex-col justify-between hover:shadow-md transition-shadow relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="font-label-sm text-[11px] uppercase tracking-wider text-outline font-semibold">
              Registrations
            </span>
            <div className="w-8 h-8 rounded-lg bg-surface-container-low flex items-center justify-center text-primary">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="font-stat-counter text-2xl font-bold text-on-surface tracking-tight">
              {(metrics?.totalRegistrations ?? 0).toLocaleString('en-IN')}
            </div>
            <div className="flex items-center gap-1 mt-1 font-label-sm text-xs text-on-surface-variant">
              Confirmed Bookings
            </div>
          </div>
          <div className="absolute bottom-0 left-0 right-0 h-1 bg-surface-container">
            <div className="h-full bg-tertiary-container w-[84%]" />
          </div>
        </div>

        {/* 6. Razorpay Volume */}
        <div className="bg-surface-container-lowest p-space-md rounded-xl shadow-xs border border-slate-100 flex flex-col justify-between hover:shadow-md transition-shadow relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="font-label-sm text-[11px] uppercase tracking-wider text-outline font-semibold">
              Razorpay Volume
            </span>
            <div className="w-8 h-8 rounded-lg bg-surface-container-low flex items-center justify-center text-primary">
              <CreditCard className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="font-stat-counter text-2xl font-bold text-on-surface tracking-tight">
              ₹{(metrics?.razorpayVolume ?? 0).toLocaleString('en-IN')}
            </div>
            <div className="flex items-center gap-1 mt-1 font-label-sm text-xs text-emerald-600 font-semibold">
              <Check className="w-3.5 h-3.5" />
              Verified Settlements
            </div>
          </div>
          <div className="absolute bottom-0 left-0 right-0 h-1 bg-surface-container">
            <div className="h-full bg-emerald-500 w-[99%]" />
          </div>
        </div>
      </div>

      {/* Main Administrative Operations Layout (2-Column Asymmetric) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-space-lg items-start">
        {/* Left Column (Wide, 8 Cols): Urgent Queues & Health & Audit */}
        <div className="xl:col-span-8 flex flex-col gap-space-lg min-w-0">
          {/* Urgent Clearance Queue Table Card */}
          <div className="bg-surface-container-lowest rounded-xl shadow-xs border border-slate-200/80 overflow-hidden">
            <div className="p-space-lg flex flex-col sm:flex-row sm:items-center justify-between gap-space-sm bg-surface-container-lowest border-b border-slate-100">
              <div className="flex items-center gap-space-sm">
                <div className="w-10 h-10 rounded-xl bg-error-container/40 flex items-center justify-center text-error">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="font-headline-sm text-lg font-bold text-on-surface">
                      Dean Clearance &amp; Event Approvals
                    </h2>
                    <span className="px-2 py-0.5 rounded-full bg-error-container text-on-error-container font-label-sm text-[11px] font-bold">
                      {recentApprovals.length} Awaiting Action
                    </span>
                  </div>
                  <p className="font-body-sm text-xs text-on-surface-variant">
                    Proposals require institutional safety, venue availability, and finance authorization.
                  </p>
                </div>
              </div>
              <Link
                to={ROUTES.ADMIN_APPROVALS}
                className="text-primary hover:underline font-label-sm text-xs font-semibold self-start sm:self-auto"
              >
                View Full Queue →
              </Link>
            </div>

            {recentApprovals.length === 0 ? (
              <div className="p-space-xl text-center text-on-surface-variant">
                <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto mb-2" />
                <p className="font-semibold text-on-surface">All Proposals Reviewed</p>
                <p className="text-xs mt-1">No pending event submissions requiring administrative clearance.</p>
              </div>
            ) : (
              <div className="overflow-x-auto w-full">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-surface-container-low text-outline font-label-sm text-xs uppercase tracking-wider">
                      <th className="py-3 px-space-md pl-space-lg font-semibold">Event &amp; Organizer</th>
                      <th className="py-3 px-space-md font-semibold">Schedule &amp; Venue</th>
                      <th className="py-3 px-space-md font-semibold">Scale &amp; Fee</th>
                      <th className="py-3 px-space-md font-semibold">Status</th>
                      <th className="py-3 px-space-md pr-space-lg text-right font-semibold">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-body-sm text-sm">
                    {recentApprovals.map((event) => (
                      <tr key={event._id} className="hover:bg-surface-container-low/50 transition-colors">
                        <td className="py-3.5 px-space-md pl-space-lg">
                          <div className="min-w-0">
                            <div className="font-label-md text-sm font-semibold text-on-surface truncate max-w-xs">
                              {event.title}
                            </div>
                            <div className="text-xs text-on-surface-variant mt-0.5">
                              {event.organizer?.organizationName || event.organizer?.name || 'Student Club'}
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-space-md whitespace-nowrap">
                          <div className="font-medium text-xs text-on-surface">
                            {new Date(event.date).toLocaleDateString('en-IN', {
                              month: 'short',
                              day: 'numeric',
                              year: 'numeric',
                            })}
                          </div>
                          <div className="text-[11px] text-outline truncate max-w-[140px]">
                            {event.venue}
                          </div>
                        </td>
                        <td className="py-3.5 px-space-md whitespace-nowrap">
                          <div className="font-medium text-xs text-on-surface">
                            {event.capacity} Capacity
                          </div>
                          <div className="text-[11px] text-on-surface-variant">
                            {event.fee > 0 ? `₹${event.fee} per seat` : 'Free RSVP'}
                          </div>
                        </td>
                        <td className="py-3.5 px-space-md whitespace-nowrap">
                          <StatusBadge status={event.status} />
                        </td>
                        <td className="py-3.5 px-space-md pr-space-lg text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5 justify-end">
                            <button
                              type="button"
                              onClick={() => setSelectedEvent(event)}
                              className="px-2.5 py-1.5 rounded-lg bg-surface-container-low text-on-surface hover:bg-surface-container font-label-sm text-xs font-medium transition-colors cursor-pointer"
                            >
                              Review
                            </button>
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
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="p-space-sm px-space-lg bg-surface-container-low flex items-center justify-between font-label-sm text-xs border-t border-slate-100">
              <span className="text-on-surface-variant">
                Showing {recentApprovals.length} pending clearance proposals
              </span>
              <Link
                to={ROUTES.ADMIN_APPROVALS}
                className="text-primary hover:underline font-semibold inline-flex items-center gap-1"
              >
                Access Full Clearances Desk →
              </Link>
            </div>
          </div>

          {/* Infrastructure Health & Telemetry Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-space-md">
            <div className="bg-surface-container-lowest p-space-md rounded-xl shadow-xs border border-slate-200/80 flex flex-col justify-between">
              <div className="flex items-center justify-between mb-2">
                <span className="font-label-md text-xs font-semibold text-on-surface">
                  Razorpay Gateway
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-label-sm text-[10px] font-bold">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping" />
                  ACTIVE
                </span>
              </div>
              <div className="flex items-baseline justify-between mt-1">
                <div className="font-headline-sm text-xl font-bold text-on-surface">HMAC-SHA256</div>
                <div className="text-[11px] text-outline">Verified</div>
              </div>
              <div className="w-full bg-surface-container rounded-full h-1.5 mt-3 overflow-hidden">
                <div className="bg-emerald-500 h-1.5 rounded-full w-full" />
              </div>
              <div className="mt-2 text-[11px] text-on-surface-variant flex justify-between">
                <span>Server Verification</span>
                <span className="text-emerald-600 font-semibold">Enabled</span>
              </div>
            </div>

            <div className="bg-surface-container-lowest p-space-md rounded-xl shadow-xs border border-slate-200/80 flex flex-col justify-between">
              <div className="flex items-center justify-between mb-2">
                <span className="font-label-md text-xs font-semibold text-on-surface">
                  Database Storage
                </span>
                <span className="text-xs text-outline font-medium">MongoDB Atlas</span>
              </div>
              <div className="flex items-baseline justify-between mt-1">
                <div className="font-headline-sm text-xl font-bold text-on-surface">5 Collections</div>
                <div className="text-[11px] text-outline">Indexed</div>
              </div>
              <div className="w-full bg-surface-container rounded-full h-1.5 mt-3 overflow-hidden">
                <div className="bg-primary-container h-1.5 rounded-full w-[85%]" />
              </div>
              <div className="mt-2 text-[11px] text-on-surface-variant flex justify-between">
                <span>Atomic Reservations</span>
                <span className="text-primary font-semibold">Healthy</span>
              </div>
            </div>

            <div className="bg-surface-container-lowest p-space-md rounded-xl shadow-xs border border-slate-200/80 flex flex-col justify-between">
              <div className="flex items-center justify-between mb-2">
                <span className="font-label-md text-xs font-semibold text-on-surface">
                  In-App Alerts
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 font-label-sm text-[10px] font-bold">
                  REALTIME
                </span>
              </div>
              <div className="flex items-baseline justify-between mt-1">
                <div className="font-headline-sm text-xl font-bold text-on-surface">Active</div>
                <div className="text-[11px] text-outline">Notifications API</div>
              </div>
              <div className="w-full bg-surface-container rounded-full h-1.5 mt-3 overflow-hidden">
                <div className="bg-tertiary-container h-1.5 rounded-full w-full" />
              </div>
              <div className="mt-2 text-[11px] text-on-surface-variant flex justify-between">
                <span>Event Triggers</span>
                <span className="text-emerald-600 font-semibold">Operational</span>
              </div>
            </div>
          </div>

          {/* Institutional Audit Log */}
          <div className="bg-surface-container-lowest rounded-xl shadow-xs border border-slate-200/80 p-space-lg">
            <div className="flex items-center justify-between pb-space-sm mb-space-md border-b border-slate-100">
              <div className="flex items-center gap-space-sm">
                <div className="w-8 h-8 rounded-lg bg-surface-container-low flex items-center justify-center text-primary">
                  <History className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="font-headline-sm text-base font-bold text-on-surface">
                    Institutional Security Controls
                  </h2>
                  <p className="font-body-sm text-xs text-on-surface-variant">
                    Role-based access boundaries and oversight checkpoints.
                  </p>
                </div>
              </div>
              <span className="font-label-sm text-xs text-outline font-medium flex items-center gap-1">
                <Radio className="w-3.5 h-3.5 text-emerald-500 animate-pulse" />
                Protected
              </span>
            </div>

            <div className="space-y-3">
              <div className="flex items-start gap-space-md p-space-sm rounded-lg bg-surface-container-low/40">
                <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0 mt-0.5">
                  <CreditCard className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-label-md text-sm font-semibold text-on-surface">
                    Server-Side Payment Signature Verification
                  </p>
                  <p className="text-xs text-on-surface-variant mt-0.5">
                    Registrations for paid events require HMAC-SHA256 verification before seat confirmation.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-space-md p-space-sm rounded-lg bg-surface-container-low/40">
                <div className="w-8 h-8 rounded-full bg-indigo-100 text-primary flex items-center justify-center shrink-0 mt-0.5">
                  <UserPlus className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-label-md text-sm font-semibold text-on-surface">
                    Admin-Provisioned Organizer Governance
                  </p>
                  <p className="text-xs text-on-surface-variant mt-0.5">
                    Public signups are restricted to student role; organizer accounts are provisioned exclusively via Administration.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-space-md p-space-sm rounded-lg bg-surface-container-low/40">
                <div className="w-8 h-8 rounded-full bg-amber-100 text-amber-800 flex items-center justify-center shrink-0 mt-0.5">
                  <Clock className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-label-md text-sm font-semibold text-on-surface">
                    Approval Gate Before Public Visibility
                  </p>
                  <p className="text-xs text-on-surface-variant mt-0.5">
                    Organizer event submissions default to pending and only enter student discovery after Admin approval.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column (4 Cols): Actions Matrix, Payments Stream, Advisory */}
        <div className="xl:col-span-4 flex flex-col gap-space-lg min-w-0">
          {/* Quick Admin Actions Matrix */}
          <div className="bg-surface-container-lowest rounded-xl shadow-xs border border-slate-200/80 p-space-lg">
            <h3 className="font-headline-sm text-base font-bold text-on-surface mb-1">
              Administrative Actions
            </h3>
            <p className="font-body-sm text-xs text-on-surface-variant mb-space-md">
              Rapid operational shortcuts for university controllers.
            </p>
            <div className="grid grid-cols-2 gap-space-sm">
              <button
                type="button"
                onClick={() => navigate(`${ROUTES.ADMIN_USERS}?tab=organizers&action=new`)}
                className="flex flex-col items-center justify-center p-space-md rounded-xl bg-surface-container-low hover:bg-primary hover:text-on-primary text-on-surface transition-all group text-center cursor-pointer shadow-xs border border-slate-100"
              >
                <UserPlus className="w-6 h-6 text-primary group-hover:text-on-primary mb-1.5 transition-colors" />
                <span className="font-label-sm text-xs font-semibold leading-tight">
                  Create Organizer
                </span>
              </button>
              <button
                type="button"
                onClick={() => navigate(ROUTES.ADMIN_APPROVALS)}
                className="flex flex-col items-center justify-center p-space-md rounded-xl bg-surface-container-low hover:bg-primary hover:text-on-primary text-on-surface transition-all group text-center cursor-pointer shadow-xs border border-slate-100"
              >
                <ShieldCheck className="w-6 h-6 text-primary group-hover:text-on-primary mb-1.5 transition-colors" />
                <span className="font-label-sm text-xs font-semibold leading-tight">
                  Approvals Desk
                </span>
              </button>
              <button
                type="button"
                onClick={() => navigate(ROUTES.ADMIN_PAYMENTS)}
                className="flex flex-col items-center justify-center p-space-md rounded-xl bg-surface-container-low hover:bg-primary hover:text-on-primary text-on-surface transition-all group text-center cursor-pointer shadow-xs border border-slate-100"
              >
                <CreditCard className="w-6 h-6 text-primary group-hover:text-on-primary mb-1.5 transition-colors" />
                <span className="font-label-sm text-xs font-semibold leading-tight">
                  Payment Ledger
                </span>
              </button>
              <button
                type="button"
                onClick={() => navigate(ROUTES.ADMIN_REPORTS)}
                className="flex flex-col items-center justify-center p-space-md rounded-xl bg-surface-container-low hover:bg-primary hover:text-on-primary text-on-surface transition-all group text-center cursor-pointer shadow-xs border border-slate-100"
              >
                <FileText className="w-6 h-6 text-primary group-hover:text-on-primary mb-1.5 transition-colors" />
                <span className="font-label-sm text-xs font-semibold leading-tight">
                  Campus Analytics
                </span>
              </button>
            </div>
          </div>

          {/* Recent Razorpay Payment Stream */}
          <div className="bg-surface-container-lowest rounded-xl shadow-xs border border-slate-200/80 p-space-lg flex flex-col">
            <div className="flex items-center justify-between pb-space-sm mb-space-md border-b border-slate-100">
              <div>
                <h3 className="font-headline-sm text-base font-bold text-on-surface">Payment Stream</h3>
                <p className="font-body-sm text-xs text-on-surface-variant">Recent Razorpay settlement events</p>
              </div>
              <Radio className="w-4 h-4 text-emerald-600 animate-pulse" />
            </div>

            {recentPayments.length === 0 ? (
              <p className="text-xs text-on-surface-variant py-4 text-center">
                No payment transactions recorded yet.
              </p>
            ) : (
              <div className="space-y-space-sm">
                {recentPayments.map((tx) => (
                  <div
                    key={tx._id}
                    className="p-space-sm rounded-lg bg-surface-container-low/50 hover:bg-surface-container-low transition-colors border border-slate-100"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <span className="font-label-md text-xs font-semibold text-on-surface block">
                          {tx.student?.name || 'Student'}
                        </span>
                        <span className="font-mono text-[10px] text-outline">
                          {tx.student?.enrollmentNumber || 'EN# Verified'}
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="font-label-md text-xs font-bold text-on-surface block">
                          ₹{Number(tx.amount || 0).toFixed(2)}
                        </span>
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-bold bg-emerald-50 text-emerald-700">
                          {(tx.status || 'pending').toUpperCase()}
                        </span>
                      </div>
                    </div>
                    <div className="mt-2 pt-1.5 border-t border-slate-200/60 flex items-center justify-between text-[11px] text-on-surface-variant">
                      <span className="truncate max-w-[160px] font-medium">{tx.event?.title || 'Event'}</span>
                      <span className="font-mono text-[10px] text-outline">
                        {tx.razorpayPaymentId || tx.razorpayOrderId}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <Link
              to={ROUTES.ADMIN_PAYMENTS}
              className="mt-space-md text-center font-label-sm text-xs text-primary hover:underline font-semibold"
            >
              Reconcile Full Ledger →
            </Link>
          </div>

          {/* Campus System Announcements Widget */}
          <div className="bg-gradient-to-br from-primary to-indigo-900 text-on-primary rounded-xl shadow-md p-space-lg relative overflow-hidden">
            <div className="relative z-10 flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/20 text-white font-label-sm text-[10px] font-bold">
                  <ShieldCheck className="w-3 h-3" />
                  Dean Advisory
                </span>
                <span className="text-[11px] text-white/80">Compliance Review</span>
              </div>
              <h4 className="font-headline-sm text-base text-white font-bold mt-1">
                Mandatory Venue &amp; Safety Checks
              </h4>
              <p className="text-xs text-white/90 leading-relaxed">
                Verify capacity limits, registration deadlines, and venue schedules before approving student club events.
              </p>
              <div className="mt-3 flex items-center gap-space-sm">
                <Link
                  to={ROUTES.ADMIN_APPROVALS}
                  className="px-3 py-1.5 rounded-lg bg-white text-primary font-label-sm text-xs font-bold hover:bg-slate-100 transition-colors shadow-xs"
                >
                  Review Approvals
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Proposal Review Modal */}
      {selectedEvent && (
        <Modal
          isOpen={Boolean(selectedEvent)}
          onClose={() => setSelectedEvent(null)}
          title="Event Proposal Review"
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
                  Proposed by: <strong>{selectedEvent.organizer?.organizationName || selectedEvent.organizer?.name}</strong> ({selectedEvent.organizer?.email})
                </p>
              </div>
              <StatusBadge status={selectedEvent.status} />
            </div>

            <p className="text-sm text-on-surface leading-relaxed">{selectedEvent.description}</p>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3 bg-surface-container-low rounded-xl text-xs">
              <div>
                <span className="text-outline block">Date &amp; Time</span>
                <strong className="text-on-surface">
                  {new Date(selectedEvent.date).toLocaleDateString('en-IN', {
                    month: 'short',
                    day: 'numeric',
                  })}
                </strong>
                <span className="text-[11px] text-on-surface-variant block">{selectedEvent.startTime}</span>
              </div>
              <div>
                <span className="text-outline block">Venue</span>
                <strong className="text-on-surface truncate block">{selectedEvent.venue}</strong>
              </div>
              <div>
                <span className="text-outline block">Capacity</span>
                <strong className="text-on-surface">{selectedEvent.capacity} Students</strong>
              </div>
              <div>
                <span className="text-outline block">Registration Fee</span>
                <strong className="text-on-surface">
                  {selectedEvent.fee > 0 ? `₹${selectedEvent.fee}` : 'Free RSVP'}
                </strong>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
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
                htmlFor="admin-rejection-reason"
                className="block font-label-md text-xs font-semibold text-on-surface mb-1.5"
              >
                Rejection Reason / Guidance <span className="text-error">*</span>
              </label>
              <textarea
                id="admin-rejection-reason"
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
