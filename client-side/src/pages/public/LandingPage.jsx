import { useEffect, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Bell,
  Compass,
  CreditCard,
  GraduationCap,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Users,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import EventCard from '../../components/events/EventCard';
import { FALLBACK_EVENT_IMAGE, SAMPLE_EVENTS } from '../../data/mockEvents';
import eventService from '../../services/eventService';
import { EVENT_CATEGORIES, ROUTES } from '../../utils/constants';
import { formatDate } from '../../utils/formatters';

function formatCountdown(secondsLeft) {
  const days = Math.floor(secondsLeft / 86400);
  const hours = Math.floor((secondsLeft % 86400) / 3600);
  const minutes = Math.floor((secondsLeft % 3600) / 60);
  const seconds = secondsLeft % 60;
  return `${days}d ${hours}h ${minutes}m ${seconds}s`;
}

/**
 * Public Landing Page faithful to Stitch campusconnect_landing_page design.
 */
export default function LandingPage() {
  const [featuredEvents, setFeaturedEvents] = useState(SAMPLE_EVENTS.slice(0, 4));
  const [secondsLeft, setSecondsLeft] = useState(2 * 86400 + 14 * 3600 + 32 * 60 + 10);

  useEffect(() => {
    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    let isMounted = true;
    async function loadFeatured() {
      try {
        const response = await eventService.getEvents({ limit: 4 });
        const list = response?.events || response?.data;
        if (isMounted && Array.isArray(list) && list.length > 0) {
          setFeaturedEvents(list.slice(0, 4));
        }
      } catch {
        // Keep curated preview events when backend is offline
      }
    }
    loadFeatured();
    return () => {
      isMounted = false;
    };
  }, []);

  const flagshipEvent = featuredEvents[0] || SAMPLE_EVENTS[0];
  const flagshipPercentage = Math.min(
    100,
    Math.round(
      ((Number(flagshipEvent?.registeredCount) || 0) /
        Math.max(1, Number(flagshipEvent?.capacity) || 1)) *
        100
    )
  );

  return (
    <div className="max-w-7xl mx-auto px-margin-mobile sm:px-space-lg">
      {/* Hero Section */}
      <section className="relative pt-10 pb-16 sm:pb-20 overflow-hidden">
        <div className="absolute -top-24 -left-20 w-96 h-96 bg-primary-fixed rounded-full blur-3xl opacity-60 pointer-events-none" />
        <div className="absolute top-1/3 -right-24 w-80 h-80 bg-secondary-fixed rounded-full blur-3xl opacity-50 pointer-events-none" />

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-space-xl items-center">
          <div className="lg:col-span-7 flex flex-col items-start gap-space-lg">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-surface-container-high text-primary font-label-sm text-label-sm">
              <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
              <span>Centralized Campus Event Hub</span>
              <span className="text-outline-variant">•</span>
              <span className="text-on-surface-variant font-medium">
                Verified Activities
              </span>
            </div>

            <h1 className="font-display-hero-mobile sm:font-display-hero text-display-hero-mobile sm:text-display-hero text-on-surface tracking-tight">
              Your Campus.
              <br />
              <span className="bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
                Your Events.
              </span>
              <br />
              Your Experience.
            </h1>

            <p className="font-body-lg text-body-lg text-on-surface-variant max-w-xl">
              Discover campus events, register in one place, complete secure Razorpay
              payments, and track your attendance—all inside one verified university
              platform.
            </p>

            <div className="flex flex-wrap items-center gap-space-md pt-1">
              <Link
                to={ROUTES.EXPLORE}
                className="inline-flex items-center gap-space-sm px-6 h-12 rounded-lg bg-primary text-on-primary font-label-md text-label-md shadow-md hover:bg-on-primary-fixed-variant transition-all active:scale-95 group"
              >
                <span>Explore Events</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </Link>
              <Link
                to={ROUTES.STUDENT_SIGNUP}
                className="inline-flex items-center justify-center px-6 h-12 rounded-lg bg-surface-container-lowest border border-slate-200 text-on-surface font-label-md text-label-md shadow-sm hover:bg-surface-container-low transition-all"
              >
                Get Started
              </Link>
            </div>

            <div className="pt-4 grid grid-cols-3 gap-4 sm:gap-6 w-full max-w-lg">
              <div>
                <p className="font-stat-counter text-headline-md sm:text-stat-counter text-on-surface tabular-nums">
                  14.8k+
                </p>
                <p className="font-body-sm text-body-sm text-on-surface-variant">
                  Active Students
                </p>
              </div>
              <div>
                <p className="font-stat-counter text-headline-md sm:text-stat-counter text-primary tabular-nums">
                  120+
                </p>
                <p className="font-body-sm text-body-sm text-on-surface-variant">
                  Registered Clubs
                </p>
              </div>
              <div>
                <p className="font-stat-counter text-headline-md sm:text-stat-counter text-secondary tabular-nums">
                  100%
                </p>
                <p className="font-body-sm text-body-sm text-on-surface-variant">
                  Verified Access
                </p>
              </div>
            </div>
          </div>

          {/* Interactive Flagship Preview Card */}
          <div className="lg:col-span-5 relative">
            <div className="relative rounded-2xl bg-surface-container-lowest border border-slate-200 p-6 shadow-level-4 transition-transform hover:-translate-y-1">
              <div className="flex items-center justify-between pb-4">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 font-label-sm text-label-sm">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                  Registration Open
                </span>
                <span className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider font-semibold">
                  Featured Event
                </span>
              </div>

              <div className="relative w-full h-44 rounded-xl overflow-hidden mb-5 bg-surface-container">
                <img
                  src={flagshipEvent.image || FALLBACK_EVENT_IMAGE}
                  alt={flagshipEvent.title}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-inverse-surface/85 via-transparent to-transparent flex items-end p-4">
                  <div>
                    <span className="px-2 py-0.5 rounded text-xs font-semibold bg-primary text-on-primary">
                      {flagshipEvent.category}
                    </span>
                    <h2 className="font-headline-sm text-headline-sm text-on-primary mt-1 line-clamp-1">
                      {flagshipEvent.title}
                    </h2>
                  </div>
                </div>
              </div>

              <div className="bg-surface-container p-4 rounded-xl mb-4 flex items-center justify-between gap-2">
                <div className="flex flex-col">
                  <span className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider">
                    Starts In
                  </span>
                  <span className="font-headline-sm sm:font-headline-md text-headline-sm sm:text-headline-md text-primary font-bold tracking-tight tabular-nums">
                    {formatCountdown(secondsLeft)}
                  </span>
                </div>
                <div className="text-right">
                  <span className="font-label-sm text-label-sm text-on-surface-variant">
                    Capacity Track
                  </span>
                  <p className="font-label-md text-label-md text-on-surface font-semibold tabular-nums">
                    {flagshipEvent.registeredCount} / {flagshipEvent.capacity} Claimed
                  </p>
                </div>
              </div>

              <div className="w-full h-2 rounded-full bg-surface-container-high overflow-hidden mb-5">
                <div
                  className="h-full bg-primary rounded-full transition-all duration-300"
                  style={{ width: `${flagshipPercentage}%` }}
                />
              </div>

              <div className="flex items-center justify-between gap-space-sm">
                <span className="font-body-sm text-body-sm text-on-surface-variant tabular-nums">
                  {formatDate(flagshipEvent.date)} • {flagshipEvent.venue}
                </span>
                <Link
                  to={`/events/${flagshipEvent._id}`}
                  className="px-4 py-2 rounded-lg bg-primary text-on-primary font-label-md text-label-md shadow-sm hover:bg-on-primary-fixed-variant transition-colors shrink-0"
                >
                  View Event
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Categories Rail */}
      <section className="py-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
          <div>
            <p className="font-label-sm text-label-sm text-primary uppercase font-bold tracking-widest">
              Browse by Interest
            </p>
            <h2 className="font-headline-lg text-headline-lg text-on-surface mt-1">
              Explore Campus Categories
            </h2>
          </div>
          <p className="font-body-md text-body-md text-on-surface-variant max-w-md">
            Filter across approved university clubs, societies, workshops, and academic
            departments.
          </p>
        </div>

        <div className="flex items-center gap-3 overflow-x-auto pb-3 pt-1 no-scrollbar">
          <Link
            to={ROUTES.EXPLORE}
            className="flex-shrink-0 inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-primary text-on-primary shadow-sm font-label-md text-label-md"
          >
            <span>All Tracks</span>
          </Link>
          {EVENT_CATEGORIES.map((category) => (
            <Link
              key={category}
              to={`${ROUTES.EXPLORE}?category=${encodeURIComponent(category)}`}
              className="flex-shrink-0 inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-surface-container-lowest border border-slate-200 text-on-surface hover:bg-surface-container-high transition-colors font-label-md text-label-md shadow-level-1"
            >
              <span>{category}</span>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured Events Grid */}
      <section className="py-12" id="events-catalogue">
        <div className="flex items-center justify-between mb-8 gap-4">
          <div>
            <p className="font-label-sm text-label-sm text-secondary uppercase font-bold tracking-widest">
              Handpicked for You
            </p>
            <h2 className="font-headline-lg text-headline-lg text-on-surface mt-1">
              Featured &amp; Upcoming Campus Events
            </h2>
          </div>
          <Link
            to={ROUTES.EXPLORE}
            className="hidden md:inline-flex items-center gap-1 font-label-md text-label-md text-primary hover:text-on-primary-fixed-variant font-semibold shrink-0"
          >
            <span>Explore All Events</span>
            <ArrowUpRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-space-lg">
          {featuredEvents.map((event) => (
            <EventCard key={event._id} event={event} />
          ))}
        </div>
      </section>

      {/* Why CampusConnect */}
      <section className="py-14">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <span className="px-3 py-1 rounded-full bg-primary-fixed text-on-primary-fixed-variant font-label-sm text-label-sm font-semibold">
            Engineered For Higher Education
          </span>
          <h2 className="font-headline-lg text-headline-lg text-on-surface mt-3">
            Why CampusConnect Powers Modern Universities
          </h2>
          <p className="font-body-lg text-body-lg text-on-surface-variant mt-2">
            Replace scattered WhatsApp groups, disconnected forms, and manual spreadsheets
            with one unified platform.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="p-6 rounded-2xl bg-surface-container-lowest border border-slate-200 shadow-level-1 hover:shadow-level-2 transition-shadow flex flex-col">
            <div className="w-12 h-12 rounded-xl bg-primary-fixed flex items-center justify-center text-primary mb-5">
              <Compass className="w-6 h-6" />
            </div>
            <h3 className="font-headline-sm text-headline-sm text-on-surface mb-2">
              Discover Events Easily
            </h3>
            <p className="font-body-md text-body-md text-on-surface-variant leading-relaxed">
              Centralized listing with instant search, category filters, and date views across
              all college societies.
            </p>
          </div>

          <div className="p-6 rounded-2xl bg-surface-container-lowest border border-slate-200 shadow-level-1 hover:shadow-level-2 transition-shadow flex flex-col">
            <div className="w-12 h-12 rounded-xl bg-secondary-fixed flex items-center justify-center text-secondary mb-5">
              <CreditCard className="w-6 h-6" />
            </div>
            <h3 className="font-headline-sm text-headline-sm text-on-surface mb-2">
              Register &amp; Pay Securely
            </h3>
            <p className="font-body-md text-body-md text-on-surface-variant leading-relaxed">
              Seamless free event RSVPs and Razorpay-powered paid registrations with
              server-verified transactions.
            </p>
          </div>

          <div className="p-6 rounded-2xl bg-surface-container-lowest border border-slate-200 shadow-level-1 hover:shadow-level-2 transition-shadow flex flex-col">
            <div className="w-12 h-12 rounded-xl bg-tertiary-fixed flex items-center justify-center text-tertiary mb-5">
              <Bell className="w-6 h-6" />
            </div>
            <h3 className="font-headline-sm text-headline-sm text-on-surface mb-2">
              Stay Updated In-App
            </h3>
            <p className="font-body-md text-body-md text-on-surface-variant leading-relaxed">
              Receive instant in-app confirmations, schedule updates, approval notices, and
              cancellation alerts.
            </p>
          </div>

          <div className="p-6 rounded-2xl bg-surface-container-lowest border border-slate-200 shadow-level-1 hover:shadow-level-2 transition-shadow flex flex-col">
            <div className="w-12 h-12 rounded-xl bg-surface-container-high flex items-center justify-center text-primary mb-5">
              <UserCheck className="w-6 h-6" />
            </div>
            <h3 className="font-headline-sm text-headline-sm text-on-surface mb-2">
              Attendance &amp; Reports
            </h3>
            <p className="font-body-md text-body-md text-on-surface-variant leading-relaxed">
              Empower organizers with participant rosters, live attendance marking, and clear
              event summaries.
            </p>
          </div>
        </div>
      </section>

      {/* Tailored Role Portals */}
      <section className="py-10" id="roles">
        <div className="rounded-3xl bg-surface-container-low p-8 md:p-12 shadow-level-1">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-8">
            <div>
              <span className="font-label-sm text-label-sm text-primary uppercase font-bold tracking-widest">
                Tailored Workspaces
              </span>
              <h2 className="font-headline-lg text-headline-lg text-on-surface mt-1">
                Built For Every Member of Campus
              </h2>
            </div>
            <p className="font-body-md text-body-md text-on-surface-variant max-w-md">
              Role-based dashboards ensure secure access, smooth coordination, and full
              administrative visibility.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-surface-container-lowest rounded-2xl border border-slate-200 p-6 shadow-level-1 flex flex-col justify-between hover:-translate-y-0.5 transition-transform">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <span className="px-2.5 py-1 rounded-md bg-primary-fixed text-primary font-label-sm text-label-sm font-semibold">
                    Student Portal
                  </span>
                  <GraduationCap className="w-5 h-5 text-primary" />
                </div>
                <h3 className="font-headline-sm text-headline-sm text-on-surface">
                  Students &amp; Participants
                </h3>
                <p className="font-body-sm text-body-sm text-on-surface-variant mt-2 leading-relaxed">
                  Explore approved events, register for free or paid sessions, track your My
                  Events history, and receive alerts.
                </p>
              </div>
              <Link
                to={ROUTES.STUDENT_LOGIN}
                className="mt-6 inline-flex items-center gap-1 font-label-md text-label-md text-primary font-semibold hover:gap-2 transition-all"
              >
                <span>Enter Student Portal</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="bg-surface-container-lowest rounded-2xl border border-slate-200 p-6 shadow-level-1 flex flex-col justify-between hover:-translate-y-0.5 transition-transform">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <span className="px-2.5 py-1 rounded-md bg-secondary-fixed text-secondary font-label-sm text-label-sm font-semibold">
                    Club Management
                  </span>
                  <Users className="w-5 h-5 text-secondary" />
                </div>
                <h3 className="font-headline-sm text-headline-sm text-on-surface">
                  Club &amp; Event Organizers
                </h3>
                <p className="font-body-sm text-body-sm text-on-surface-variant mt-2 leading-relaxed">
                  Create events, submit proposals for approval, view registered students, mark
                  attendance, and generate reports.
                </p>
              </div>
              <Link
                to={ROUTES.INSTITUTIONAL_LOGIN}
                className="mt-6 inline-flex items-center gap-1 font-label-md text-label-md text-secondary font-semibold hover:gap-2 transition-all"
              >
                <span>Organizer Console</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="bg-surface-container-lowest rounded-2xl border border-slate-200 p-6 shadow-level-1 flex flex-col justify-between hover:-translate-y-0.5 transition-transform">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <span className="px-2.5 py-1 rounded-md bg-tertiary-fixed text-tertiary font-label-sm text-label-sm font-semibold">
                    Institution Level
                  </span>
                  <ShieldCheck className="w-5 h-5 text-tertiary" />
                </div>
                <h3 className="font-headline-sm text-headline-sm text-on-surface">
                  Campus Administrators
                </h3>
                <p className="font-body-sm text-body-sm text-on-surface-variant mt-2 leading-relaxed">
                  Review and approve pending events, manage student &amp; organizer accounts,
                  and audit payment transaction records.
                </p>
              </div>
              <Link
                to={ROUTES.INSTITUTIONAL_LOGIN}
                className="mt-6 inline-flex items-center gap-1 font-label-md text-label-md text-tertiary font-semibold hover:gap-2 transition-all"
              >
                <span>Admin Suite</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Bottom CTA Banner */}
      <section className="py-10 mb-4">
        <div className="relative rounded-3xl bg-gradient-to-r from-primary via-primary to-secondary p-8 md:p-14 overflow-hidden text-on-primary flex flex-col md:flex-row items-center justify-between gap-8 shadow-xl">
          <div className="relative z-10 max-w-xl">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-on-primary/15 text-on-primary font-label-sm text-label-sm font-semibold">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Join CampusConnect</span>
            </span>
            <h2 className="font-headline-lg text-headline-lg text-on-primary mt-3">
              Ready to discover your next campus milestone?
            </h2>
            <p className="font-body-md text-body-md text-on-primary/85 mt-2">
              Create your verified student account in seconds or explore published events
              happening across campus.
            </p>
          </div>
          <div className="relative z-10 flex flex-col sm:flex-row items-center gap-4 w-full md:w-auto">
            <Link
              to={ROUTES.STUDENT_SIGNUP}
              className="w-full sm:w-auto px-6 h-12 rounded-lg bg-surface-container-lowest text-primary font-label-md text-label-md font-semibold shadow hover:bg-surface-container-low transition-colors flex items-center justify-center whitespace-nowrap"
            >
              Create Student Account
            </Link>
            <Link
              to={ROUTES.EXPLORE}
              className="w-full sm:w-auto px-6 h-12 rounded-lg bg-on-primary/15 text-on-primary hover:bg-on-primary/25 transition-colors font-label-md text-label-md font-semibold flex items-center justify-center whitespace-nowrap"
            >
              Browse Events
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
