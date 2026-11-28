import { useEffect, useMemo, useState } from 'react';
import {
  BadgeCheck,
  Calendar,
  ChevronRight,
  Clock,
  Lock,
  Mail,
  MapPin,
  Share2,
  Ticket,
  Users,
} from 'lucide-react';
import { Link, useLocation, useParams } from 'react-router-dom';
import AlertBanner from '../../components/common/AlertBanner';
import CapacityMeter from '../../components/common/CapacityMeter';
import EmptyState from '../../components/common/EmptyState';
import Loader from '../../components/common/Loader';
import StatusBadge from '../../components/common/StatusBadge';
import RegistrationModal from '../../components/events/RegistrationModal';
import { useAuth } from '../../context/useAuth';
import { FALLBACK_EVENT_IMAGE, SAMPLE_EVENTS } from '../../data/mockEvents';
import eventService from '../../services/eventService';
import { EVENT_STATUS, ROUTES, USER_ROLES } from '../../utils/constants';
import { formatCurrency, formatDate } from '../../utils/formatters';

/**
 * Dedicated Event Details page matching Stitch event_details_hacknova_2025 & PRD Section 6.4.
 */
export default function EventDetailsPage() {
  const { id } = useParams();
  const location = useLocation();
  const { isAuthenticated, user } = useAuth();

  const [event, setEvent] = useState(null);
  const [isRegistered, setIsRegistered] = useState(false);
  const [settledId, setSettledId] = useState(null);
  const [nowTimestamp] = useState(() => Date.now());
  const [copiedToast, setCopiedToast] = useState(false);
  const [registrationModalOpen, setRegistrationModalOpen] = useState(false);

  const loading = settledId !== id;

  useEffect(() => {
    let isMounted = true;

    async function loadEvent() {
      try {
        const response = await eventService.getEventById(id);
        if (!isMounted) return;
        const resolved = response?.event || response;
        setEvent(resolved);
        setIsRegistered(Boolean(response?.isRegistered));
      } catch {
        if (!isMounted) return;
        const sampleMatch = SAMPLE_EVENTS.find((item) => item._id === id) || null;
        setEvent(sampleMatch);
        setIsRegistered(false);
      } finally {
        if (isMounted) {
          setSettledId(id);
        }
      }
    }

    loadEvent();
    return () => {
      isMounted = false;
    };
  }, [id]);

  const eligibility = useMemo(() => {
    if (!event) return { canRegister: false, reason: 'Unavailable' };

    const isFree = Number(event.fee || 0) <= 0;
    const isSoldOut =
      Number(event.capacity) > 0 &&
      Number(event.registeredCount || 0) >= Number(event.capacity);
    const deadlinePassed = event.registrationDeadline
      ? new Date(event.registrationDeadline).getTime() < nowTimestamp
      : false;
    const isCancelled = event.status === EVENT_STATUS.CANCELLED;
    const isPublished = event.status === EVENT_STATUS.PUBLISHED;

    if (!isPublished && !isCancelled) {
      return { canRegister: false, label: 'Event Not Published', status: 'pending' };
    }
    if (isCancelled) {
      return { canRegister: false, label: 'Event Cancelled', status: 'cancelled' };
    }
    if (isRegistered) {
      return { canRegister: false, label: 'Already Registered', status: 'confirmed' };
    }
    if (deadlinePassed) {
      return { canRegister: false, label: 'Registration Closed', status: 'rejected' };
    }
    if (isSoldOut) {
      return { canRegister: false, label: 'Sold Out', status: 'sold_out' };
    }

    return {
      canRegister: true,
      isFree,
      label: isFree ? 'Register Now — Free' : `Pay ${formatCurrency(event.fee)} & Register`,
      status: 'published',
    };
  }, [event, isRegistered, nowTimestamp]);

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedToast(true);
      setTimeout(() => setCopiedToast(false), 2500);
    } catch {
      setCopiedToast(false);
    }
  };

  if (loading) {
    return <Loader label="Loading event details..." />;
  }

  if (!event) {
    return (
      <div className="max-w-3xl mx-auto px-margin-mobile sm:px-space-lg py-space-xl">
        <EmptyState
          title="Event Not Found"
          description="The event you are looking for does not exist or is no longer available."
          actionElement={
            <Link
              to={ROUTES.EXPLORE}
              className="inline-flex items-center justify-center h-10 px-space-md rounded-lg bg-primary-container text-on-primary font-label-md text-label-md"
            >
              Back to Explore Events
            </Link>
          }
        />
      </div>
    );
  }

  const organizerName =
    event.organizer?.organizationName || event.organizer?.name || 'Campus Organization';
  const organizerEmail = event.organizer?.email || 'events@campusconnect.edu';
  const isFree = Number(event.fee || 0) <= 0;

  return (
    <div className="max-w-7xl mx-auto px-margin-mobile sm:px-space-lg py-space-lg flex flex-col gap-space-lg">
      {/* Sub-navigation Breadcrumb & Share Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-space-sm">
        <nav
          aria-label="Breadcrumb"
          className="flex items-center gap-1.5 text-on-surface-variant font-label-md text-label-md min-w-0"
        >
          <Link to={ROUTES.EXPLORE} className="hover:text-primary transition-colors shrink-0">
            Explore Events
          </Link>
          <ChevronRight className="w-4 h-4 text-outline shrink-0" />
          <Link
            to={`${ROUTES.EXPLORE}?category=${encodeURIComponent(event.category)}`}
            className="hover:text-primary transition-colors shrink-0"
          >
            {event.category}
          </Link>
          <ChevronRight className="w-4 h-4 text-outline shrink-0" />
          <span className="text-on-surface font-semibold truncate">{event.title}</span>
        </nav>

        <div className="flex items-center gap-space-sm shrink-0">
          {copiedToast && (
            <span className="font-label-sm text-label-sm text-emerald-700 font-semibold">
              Link copied!
            </span>
          )}
          <button
            type="button"
            onClick={handleShare}
            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg bg-surface-container-low hover:bg-surface-container text-on-surface font-label-sm text-label-sm shadow-sm transition-colors"
          >
            <Share2 className="w-4 h-4" />
            <span>Share</span>
          </button>
        </div>
      </div>

      {/* Hero Event Masthead */}
      <section className="relative w-full rounded-2xl overflow-hidden bg-surface-container shadow-level-2">
        <div className="relative h-72 sm:h-96 w-full">
          <img
            src={event.image || FALLBACK_EVENT_IMAGE}
            alt={event.title}
            onError={(e) => {
              if (e.currentTarget.src !== FALLBACK_EVENT_IMAGE) {
                e.currentTarget.src = FALLBACK_EVENT_IMAGE;
              }
            }}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-on-surface via-on-surface/65 to-transparent" />

          <div className="absolute bottom-0 left-0 right-0 p-space-lg sm:p-space-xl flex flex-col gap-space-sm">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-3 py-1 rounded-full bg-primary text-on-primary font-label-sm text-label-sm font-semibold shadow-sm">
                {event.category}
              </span>
              <StatusBadge status={event.status} pulse={event.status === 'published'} />
              <span className="px-3 py-1 rounded-full bg-surface-container-lowest/90 text-on-surface font-label-sm text-label-sm font-bold tabular-nums">
                {isFree ? 'Free Entry' : formatCurrency(event.fee)}
              </span>
            </div>

            <h1 className="font-headline-lg text-headline-lg-mobile sm:text-[2.25rem] sm:leading-[2.75rem] text-surface font-bold tracking-tight max-w-4xl">
              {event.title}
            </h1>

            <div className="flex flex-wrap items-center gap-y-1.5 gap-x-space-md text-surface-variant font-label-md text-label-md">
              <span className="inline-flex items-center gap-1.5">
                <BadgeCheck className="w-4 h-4 text-tertiary-fixed shrink-0" />
                <span>
                  Organized by <strong className="text-surface">{organizerName}</strong>
                </span>
              </span>
              <span className="hidden sm:inline text-outline-variant">•</span>
              <span className="inline-flex items-center gap-1.5 tabular-nums">
                <Calendar className="w-4 h-4 text-secondary-fixed shrink-0" />
                <span>{formatDate(event.date)}</span>
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Two-Column Core Details */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-xl items-start">
        <div className="lg:col-span-8 flex flex-col gap-space-lg min-w-0">
          {/* Quick Info Tiles */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-space-md">
            <div className="p-space-md rounded-xl bg-surface-container-lowest border border-slate-200 shadow-level-1">
              <span className="text-outline font-label-sm text-label-sm uppercase tracking-wider">
                Event Date
              </span>
              <p className="font-headline-sm text-headline-sm text-on-surface mt-1 tabular-nums">
                {formatDate(event.date)}
              </p>
            </div>

            <div className="p-space-md rounded-xl bg-surface-container-lowest border border-slate-200 shadow-level-1">
              <span className="text-outline font-label-sm text-label-sm uppercase tracking-wider">
                Time Window
              </span>
              <p className="font-headline-sm text-headline-sm text-on-surface mt-1 tabular-nums">
                {event.startTime}
              </p>
              <span className="font-body-sm text-body-sm text-on-surface-variant">
                Until {event.endTime}
              </span>
            </div>

            <div className="p-space-md rounded-xl bg-surface-container-lowest border border-slate-200 shadow-level-1">
              <span className="text-outline font-label-sm text-label-sm uppercase tracking-wider">
                Venue
              </span>
              <p className="font-label-md text-label-md text-on-surface font-semibold mt-1 line-clamp-2">
                {event.venue}
              </p>
            </div>

            <div className="p-space-md rounded-xl bg-surface-container-lowest border border-slate-200 shadow-level-1">
              <span className="text-outline font-label-sm text-label-sm uppercase tracking-wider">
                Capacity
              </span>
              <p className="font-headline-sm text-headline-sm text-primary mt-1 tabular-nums">
                {event.capacity} Seats
              </p>
              <span className="font-body-sm text-body-sm text-on-surface-variant tabular-nums">
                {event.registeredCount || 0} registered
              </span>
            </div>
          </div>

          {/* About Section */}
          <section className="p-space-lg bg-surface-container-lowest rounded-2xl border border-slate-200 shadow-level-1 space-y-space-md">
            <h2 className="font-headline-sm text-headline-sm text-on-surface">
              About This Event
            </h2>
            <p className="font-body-md text-body-md text-on-surface-variant leading-relaxed whitespace-pre-line">
              {event.description}
            </p>
          </section>

          {/* Venue & Schedule Breakdown */}
          <section className="p-space-lg bg-surface-container-lowest rounded-2xl border border-slate-200 shadow-level-1 space-y-space-md">
            <h2 className="font-headline-sm text-headline-sm text-on-surface">
              Schedule &amp; Venue Information
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-space-md">
              <div className="p-space-md rounded-xl bg-surface-container-low flex items-start gap-space-sm">
                <Clock className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                <div>
                  <p className="font-label-md text-label-md text-on-surface font-semibold">
                    Event Timing
                  </p>
                  <p className="font-body-sm text-body-sm text-on-surface-variant tabular-nums">
                    {formatDate(event.date)} • {event.startTime} – {event.endTime}
                  </p>
                </div>
              </div>

              <div className="p-space-md rounded-xl bg-surface-container-low flex items-start gap-space-sm">
                <MapPin className="w-5 h-5 text-secondary shrink-0 mt-0.5" />
                <div>
                  <p className="font-label-md text-label-md text-on-surface font-semibold">
                    Campus Location
                  </p>
                  <p className="font-body-sm text-body-sm text-on-surface-variant">
                    {event.venue}
                  </p>
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* Sticky Registration & Access Pass Sidebar */}
        <aside className="lg:col-span-4 lg:sticky lg:top-20 flex flex-col gap-space-lg">
          <div className="p-space-lg bg-surface-container-lowest rounded-2xl border border-slate-200 shadow-level-2 flex flex-col gap-space-md">
            <div className="flex items-start justify-between">
              <div>
                <span className="font-label-sm text-label-sm uppercase tracking-wider text-outline">
                  Registration Pass
                </span>
                <div className="flex items-baseline gap-2 mt-1">
                  <span className="font-headline-lg text-headline-lg text-on-surface font-bold tabular-nums">
                    {formatCurrency(event.fee)}
                  </span>
                  {!isFree && (
                    <span className="font-body-sm text-body-sm text-on-surface-variant">
                      per student
                    </span>
                  )}
                </div>
              </div>
              <StatusBadge status={eligibility.status} label={isFree ? 'Free' : 'Paid'} />
            </div>

            <CapacityMeter
              registeredCount={event.registeredCount || 0}
              capacity={event.capacity || 0}
            />

            <div className="p-space-sm rounded-lg bg-surface-container-low flex items-center justify-between text-body-sm">
              <span className="text-on-surface-variant font-medium">
                Registration Deadline
              </span>
              <span className="font-semibold text-on-surface tabular-nums">
                {formatDate(event.registrationDeadline)}
              </span>
            </div>

            {!eligibility.canRegister ? (
              <button
                type="button"
                disabled
                className="w-full h-11 rounded-xl bg-slate-100 text-slate-500 border border-slate-200 font-label-md text-label-md font-semibold cursor-not-allowed"
              >
                {eligibility.label}
              </button>
            ) : !isAuthenticated ? (
              <Link
                to={ROUTES.STUDENT_LOGIN}
                state={{ from: location }}
                className="w-full h-11 rounded-xl bg-primary-container hover:bg-primary text-on-primary font-label-md text-label-md font-semibold shadow-sm flex items-center justify-center gap-2 transition-colors"
              >
                <Ticket className="w-4 h-4" />
                <span>Sign In to Register</span>
              </Link>
            ) : user?.role !== USER_ROLES.STUDENT ? (
              <AlertBanner
                variant="info"
                message="Event registration is available exclusively to student accounts."
              />
            ) : (
              <button
                type="button"
                onClick={() => setRegistrationModalOpen(true)}
                className="w-full h-11 rounded-xl bg-primary-container hover:bg-primary text-on-primary font-label-md text-label-md font-semibold shadow-sm flex items-center justify-center gap-2 transition-colors"
              >
                <Ticket className="w-4 h-4" />
                <span>{eligibility.label}</span>
              </button>
            )}

            <div className="flex items-center justify-center gap-1.5 text-outline font-body-sm text-[11px]">
              <Lock className="w-3.5 h-3.5" aria-hidden="true" />
              <span>
                {isFree
                  ? 'Instant CampusConnect registration confirmation'
                  : 'Razorpay checkout with backend signature verification'}
              </span>
            </div>
          </div>

          {/* Organizer Card */}
          <div className="p-space-md bg-surface-container-lowest rounded-2xl border border-slate-200 shadow-level-1 space-y-2">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-primary" />
              <h3 className="font-label-md text-label-md font-bold text-on-surface">
                Organizer Information
              </h3>
            </div>
            <p className="font-body-sm text-body-sm text-on-surface-variant">
              Hosted by <strong className="text-on-surface">{organizerName}</strong>. Reach
              out directly for event queries.
            </p>
            <a
              href={`mailto:${organizerEmail}`}
              className="inline-flex items-center gap-1.5 text-primary hover:underline font-body-sm text-body-sm font-medium pt-1"
            >
              <Mail className="w-4 h-4" />
              <span>{organizerEmail}</span>
            </a>
          </div>
        </aside>
      </div>

      <RegistrationModal
        isOpen={registrationModalOpen}
        onClose={() => setRegistrationModalOpen(false)}
        event={event}
        onRegistrationSuccess={() => {
          setIsRegistered(true);
          setEvent((prev) =>
            prev
              ? { ...prev, registeredCount: (Number(prev.registeredCount) || 0) + 1 }
              : prev
          );
        }}
      />
    </div>
  );
}
