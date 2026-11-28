import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BadgeCheck,
  Calendar,
  CheckCircle2,
  Clock,
  Image as ImageIcon,
  Info,
  MapPin,
  Ticket,
} from 'lucide-react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import AlertBanner from '../../components/common/AlertBanner';
import Loader from '../../components/common/Loader';
import EventCard from '../../components/events/EventCard';
import { useAuth } from '../../context/useAuth';
import { FALLBACK_EVENT_IMAGE, SAMPLE_EVENTS } from '../../data/mockEvents';
import eventService from '../../services/eventService';
import { EVENT_CATEGORIES, ROUTES } from '../../utils/constants';

function toInputDate(dateVal) {
  if (!dateVal) return '';
  const d = new Date(dateVal);
  if (Number.isNaN(d.getTime())) return '';
  return d.toISOString().split('T')[0];
}

/**
 * Organizer Create / Edit Event page faithful to Stitch create_new_event_campusconnect & PRD Section 6.8.
 */
export default function CreateEventPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const editEventId = searchParams.get('edit');
  const isEditing = Boolean(editEventId);

  const [formData, setFormData] = useState({
    title: '',
    category: EVENT_CATEGORIES[0],
    description: '',
    image: '',
    date: '',
    startTime: '09:00 AM',
    endTime: '05:00 PM',
    venue: '',
    registrationDeadline: '',
    accessType: 'free',
    fee: '0',
    capacity: '100',
  });

  const [loadingExisting, setLoadingExisting] = useState(isEditing);
  const [defaultDateIso] = useState(() => new Date().toISOString());
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  useEffect(() => {
    if (!editEventId) return undefined;
    let isMounted = true;

    async function loadExistingEvent() {
      try {
        const res = await eventService.getEventById(editEventId);
        const ev = res?.event || res;
        if (isMounted && ev) {
          setFormData({
            title: ev.title || '',
            category: ev.category || EVENT_CATEGORIES[0],
            description: ev.description || '',
            image: ev.image || '',
            date: toInputDate(ev.date),
            startTime: ev.startTime || '09:00 AM',
            endTime: ev.endTime || '05:00 PM',
            venue: ev.venue || '',
            registrationDeadline: toInputDate(ev.registrationDeadline),
            accessType: Number(ev.fee) > 0 ? 'paid' : 'free',
            fee: String(ev.fee || 0),
            capacity: String(ev.capacity || 100),
          });
        }
      } catch {
        const sample = SAMPLE_EVENTS.find((item) => item._id === editEventId);
        if (isMounted && sample) {
          setFormData({
            title: sample.title,
            category: sample.category,
            description: sample.description,
            image: sample.image,
            date: toInputDate(sample.date),
            startTime: sample.startTime,
            endTime: sample.endTime,
            venue: sample.venue,
            registrationDeadline: toInputDate(sample.registrationDeadline),
            accessType: sample.fee > 0 ? 'paid' : 'free',
            fee: String(sample.fee),
            capacity: String(sample.capacity),
          });
        }
      } finally {
        if (isMounted) setLoadingExisting(false);
      }
    }

    loadExistingEvent();
    return () => {
      isMounted = false;
    };
  }, [editEventId]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => {
      const next = { ...prev, [name]: value };
      if (name === 'accessType' && value === 'free') {
        next.fee = '0';
      }
      return next;
    });
    if (errorMessage) setErrorMessage('');
  };

  const previewEvent = useMemo(
    () => ({
      _id: editEventId || 'preview',
      title: formData.title || 'Event Title Preview',
      description: formData.description || 'Event details will appear here...',
      category: formData.category,
      image: formData.image || FALLBACK_EVENT_IMAGE,
      date: formData.date || defaultDateIso,
      startTime: formData.startTime || '09:00 AM',
      venue: formData.venue || 'Campus Venue',
      fee: formData.accessType === 'free' ? 0 : Number(formData.fee) || 0,
      capacity: Math.max(1, Number(formData.capacity) || 100),
      registeredCount: 0,
      organizer: {
        organizationName: user?.organizationName || user?.name || 'Your Organization',
      },
    }),
    [formData, editEventId, user, defaultDateIso]
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    if (!formData.title.trim()) {
      setErrorMessage('Event title is required.');
      return;
    }
    if (!formData.description.trim()) {
      setErrorMessage('Event description is required.');
      return;
    }
    if (!formData.date || !formData.registrationDeadline) {
      setErrorMessage('Both event date and registration deadline are required.');
      return;
    }
    if (new Date(formData.registrationDeadline) > new Date(formData.date)) {
      setErrorMessage('Registration deadline cannot be after the event date.');
      return;
    }
    if (!formData.venue.trim()) {
      setErrorMessage('Event venue is required.');
      return;
    }
    const capacityNum = Number(formData.capacity);
    if (!Number.isFinite(capacityNum) || capacityNum < 1) {
      setErrorMessage('Maximum capacity must be at least 1 participant.');
      return;
    }
    const feeNum = formData.accessType === 'free' ? 0 : Number(formData.fee);
    if (formData.accessType === 'paid' && (!Number.isFinite(feeNum) || feeNum <= 0)) {
      setErrorMessage('Paid events must specify a registration fee greater than ₹0.');
      return;
    }

    const payload = {
      title: formData.title.trim(),
      category: formData.category,
      description: formData.description.trim(),
      image: formData.image.trim() || FALLBACK_EVENT_IMAGE,
      date: formData.date,
      startTime: formData.startTime.trim(),
      endTime: formData.endTime.trim(),
      venue: formData.venue.trim(),
      registrationDeadline: formData.registrationDeadline,
      fee: feeNum,
      capacity: capacityNum,
    };

    setSubmitting(true);
    try {
      if (isEditing) {
        await eventService.updateEvent(editEventId, payload);
        setSuccessMessage('Event details updated successfully.');
      } else {
        await eventService.createEvent(payload);
        setSuccessMessage(
          'Event submitted for Admin approval! Status is set to Pending by default.'
        );
      }
      setTimeout(() => {
        navigate(ROUTES.ORGANIZER_MANAGE_EVENTS);
      }, 1200);
    } catch (err) {
      setErrorMessage(
        err?.message || 'Unable to save event. Verify backend server connectivity.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingExisting) {
    return <Loader label="Loading event editor..." />;
  }

  return (
    <div className="flex flex-col gap-space-lg pb-space-xl">
      {/* Banner Header */}
      <div className="rounded-2xl bg-surface-container-low p-space-lg border border-slate-200/70 flex flex-col lg:flex-row lg:items-center justify-between gap-space-md">
        <div className="space-y-1">
          <span className="font-label-sm text-label-sm text-primary uppercase tracking-wider font-semibold">
            Organizer Suite • Event Proposal
          </span>
          <h1 className="font-headline-lg text-headline-lg text-on-surface">
            {isEditing ? 'Edit Campus Event' : 'Create New Campus Event'}
          </h1>
          <p className="font-body-md text-body-md text-on-surface-variant max-w-2xl">
            Complete the event details below. New submissions enter Pending review and are
            published once approved by an administrator.
          </p>
        </div>

        <Link
          to={ROUTES.ORGANIZER_MANAGE_EVENTS}
          className="h-10 px-space-md rounded-lg bg-surface-container-lowest border border-slate-200 text-on-surface hover:bg-surface-container font-label-md text-label-md inline-flex items-center justify-center self-start lg:self-auto"
        >
          Back to My Events
        </Link>
      </div>

      {errorMessage && (
        <AlertBanner
          variant="error"
          message={errorMessage}
          onDismiss={() => setErrorMessage('')}
        />
      )}
      {successMessage && <AlertBanner variant="success" message={successMessage} />}

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-space-lg items-start">
        {/* Main Form Fields */}
        <div className="lg:col-span-8 flex flex-col gap-space-lg">
          {/* 1. Identity & Basic Info */}
          <section className="bg-surface-container-lowest rounded-2xl border border-slate-200 p-space-lg shadow-level-1 space-y-space-md">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <BadgeCheck className="w-5 h-5 text-primary" />
                <h2 className="font-headline-sm text-headline-sm text-on-surface">
                  1. Event Identity &amp; Basic Info
                </h2>
              </div>
              <span className="font-label-sm text-label-sm bg-primary-fixed/60 text-primary px-2.5 py-0.5 rounded-full font-semibold">
                Required
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-space-md">
              <div className="md:col-span-2 flex flex-col gap-1.5">
                <label htmlFor="event-title" className="font-label-md text-label-md text-on-surface font-semibold">
                  Event Title <span className="text-error">*</span>
                </label>
                <input
                  id="event-title"
                  name="title"
                  type="text"
                  maxLength={100}
                  value={formData.title}
                  onChange={handleChange}
                  placeholder="e.g., HackNova 2025: 36-Hour National Hackathon"
                  required
                  className="w-full h-10 px-3.5 bg-surface-container-low rounded-lg text-on-surface font-body-md placeholder:text-outline border border-transparent focus:outline-none focus:bg-surface-container-lowest focus:border-primary-container focus:ring-2 focus:ring-primary-container/15"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="event-category" className="font-label-md text-label-md text-on-surface font-semibold">
                  Event Category <span className="text-error">*</span>
                </label>
                <select
                  id="event-category"
                  name="category"
                  value={formData.category}
                  onChange={handleChange}
                  className="w-full h-10 px-3.5 bg-surface-container-low rounded-lg text-on-surface font-body-md border border-transparent focus:outline-none focus:bg-surface-container-lowest focus:border-primary-container"
                >
                  {EVENT_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="event-image" className="font-label-md text-label-md text-on-surface font-semibold">
                  Banner Image URL
                </label>
                <div className="relative flex items-center">
                  <ImageIcon className="w-4 h-4 text-outline absolute left-3 pointer-events-none" />
                  <input
                    id="event-image"
                    name="image"
                    type="url"
                    value={formData.image}
                    onChange={handleChange}
                    placeholder="https://example.com/banner.jpg"
                    className="w-full h-10 pl-9 pr-3 bg-surface-container-low rounded-lg text-on-surface font-body-md placeholder:text-outline border border-transparent focus:outline-none focus:bg-surface-container-lowest focus:border-primary-container"
                  />
                </div>
              </div>

              <div className="md:col-span-2 flex flex-col gap-1.5">
                <label htmlFor="event-desc" className="font-label-md text-label-md text-on-surface font-semibold">
                  Event Description <span className="text-error">*</span>
                </label>
                <textarea
                  id="event-desc"
                  name="description"
                  rows={5}
                  value={formData.description}
                  onChange={handleChange}
                  placeholder="Describe the agenda, eligibility, rules, and highlights..."
                  required
                  className="w-full p-3.5 bg-surface-container-low rounded-lg text-on-surface font-body-md placeholder:text-outline border border-transparent focus:outline-none focus:bg-surface-container-lowest focus:border-primary-container focus:ring-2 focus:ring-primary-container/15 resize-y"
                />
              </div>
            </div>
          </section>

          {/* 2. Date, Schedule & Venue */}
          <section className="bg-surface-container-lowest rounded-2xl border border-slate-200 p-space-lg shadow-level-1 space-y-space-md">
            <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
              <Clock className="w-5 h-5 text-secondary" />
              <h2 className="font-headline-sm text-headline-sm text-on-surface">
                2. Schedule &amp; Venue
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-space-md">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="event-date" className="font-label-md text-label-md text-on-surface font-semibold">
                  Event Date <span className="text-error">*</span>
                </label>
                <div className="relative flex items-center">
                  <Calendar className="w-4 h-4 text-outline absolute left-3 pointer-events-none" />
                  <input
                    id="event-date"
                    name="date"
                    type="date"
                    value={formData.date}
                    onChange={handleChange}
                    required
                    className="w-full h-10 pl-9 pr-3 bg-surface-container-low rounded-lg text-on-surface font-body-md border border-transparent focus:outline-none focus:bg-surface-container-lowest focus:border-primary-container"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="reg-deadline" className="font-label-md text-label-md text-on-surface font-semibold">
                  Registration Deadline <span className="text-error">*</span>
                </label>
                <input
                  id="reg-deadline"
                  name="registrationDeadline"
                  type="date"
                  value={formData.registrationDeadline}
                  onChange={handleChange}
                  required
                  className="w-full h-10 px-3.5 bg-surface-container-low rounded-lg text-on-surface font-body-md border border-transparent focus:outline-none focus:bg-surface-container-lowest focus:border-primary-container"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="start-time" className="font-label-md text-label-md text-on-surface font-semibold">
                  Start Time <span className="text-error">*</span>
                </label>
                <input
                  id="start-time"
                  name="startTime"
                  type="text"
                  value={formData.startTime}
                  onChange={handleChange}
                  placeholder="09:00 AM"
                  required
                  className="w-full h-10 px-3.5 bg-surface-container-low rounded-lg text-on-surface font-body-md border border-transparent focus:outline-none focus:bg-surface-container-lowest focus:border-primary-container"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="end-time" className="font-label-md text-label-md text-on-surface font-semibold">
                  End Time <span className="text-error">*</span>
                </label>
                <input
                  id="end-time"
                  name="endTime"
                  type="text"
                  value={formData.endTime}
                  onChange={handleChange}
                  placeholder="05:00 PM"
                  required
                  className="w-full h-10 px-3.5 bg-surface-container-low rounded-lg text-on-surface font-body-md border border-transparent focus:outline-none focus:bg-surface-container-lowest focus:border-primary-container"
                />
              </div>

              <div className="md:col-span-2 flex flex-col gap-1.5">
                <label htmlFor="event-venue" className="font-label-md text-label-md text-on-surface font-semibold">
                  Campus Venue <span className="text-error">*</span>
                </label>
                <div className="relative flex items-center">
                  <MapPin className="w-4 h-4 text-outline absolute left-3 pointer-events-none" />
                  <input
                    id="event-venue"
                    name="venue"
                    type="text"
                    value={formData.venue}
                    onChange={handleChange}
                    placeholder="e.g., Main Tech Auditorium"
                    required
                    className="w-full h-10 pl-9 pr-3 bg-surface-container-low rounded-lg text-on-surface font-body-md border border-transparent focus:outline-none focus:bg-surface-container-lowest focus:border-primary-container"
                  />
                </div>
              </div>
            </div>
          </section>

          {/* 3. Pricing & Capacity */}
          <section className="bg-surface-container-lowest rounded-2xl border border-slate-200 p-space-lg shadow-level-1 space-y-space-md">
            <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
              <Ticket className="w-5 h-5 text-tertiary" />
              <h2 className="font-headline-sm text-headline-sm text-on-surface">
                3. Registration Fee &amp; Capacity
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-space-sm">
              <label
                className={`flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer transition-colors ${
                  formData.accessType === 'free'
                    ? 'bg-primary-fixed/30 border-primary-container'
                    : 'bg-surface-container-low border-transparent'
                }`}
              >
                <input
                  type="radio"
                  name="accessType"
                  value="free"
                  checked={formData.accessType === 'free'}
                  onChange={handleChange}
                  className="mt-1 text-primary"
                />
                <div>
                  <span className="font-label-md text-label-md font-semibold text-on-surface block">
                    Free Event
                  </span>
                  <span className="font-body-sm text-body-sm text-on-surface-variant">
                    Zero registration fee for students.
                  </span>
                </div>
              </label>

              <label
                className={`flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer transition-colors ${
                  formData.accessType === 'paid'
                    ? 'bg-primary-fixed/30 border-primary-container'
                    : 'bg-surface-container-low border-transparent'
                }`}
              >
                <input
                  type="radio"
                  name="accessType"
                  value="paid"
                  checked={formData.accessType === 'paid'}
                  onChange={handleChange}
                  className="mt-1 text-primary"
                />
                <div>
                  <span className="font-label-md text-label-md font-semibold text-on-surface block">
                    Paid Event (Razorpay)
                  </span>
                  <span className="font-body-sm text-body-sm text-on-surface-variant">
                    Verified online payment via Razorpay.
                  </span>
                </div>
              </label>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-space-md pt-1">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="event-fee" className="font-label-md text-label-md text-on-surface font-semibold">
                  Registration Fee (₹ INR)
                </label>
                <input
                  id="event-fee"
                  name="fee"
                  type="number"
                  min={0}
                  disabled={formData.accessType === 'free'}
                  value={formData.fee}
                  onChange={handleChange}
                  className="w-full h-10 px-3.5 bg-surface-container-low rounded-lg text-on-surface font-body-md tabular-nums disabled:opacity-50 border border-transparent focus:outline-none focus:bg-surface-container-lowest focus:border-primary-container"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="event-capacity" className="font-label-md text-label-md text-on-surface font-semibold">
                  Maximum Participant Capacity <span className="text-error">*</span>
                </label>
                <input
                  id="event-capacity"
                  name="capacity"
                  type="number"
                  min={1}
                  value={formData.capacity}
                  onChange={handleChange}
                  required
                  className="w-full h-10 px-3.5 bg-surface-container-low rounded-lg text-on-surface font-body-md tabular-nums border border-transparent focus:outline-none focus:bg-surface-container-lowest focus:border-primary-container"
                />
              </div>
            </div>

            <div className="pt-space-sm flex items-center justify-end gap-space-sm">
              <Link
                to={ROUTES.ORGANIZER_MANAGE_EVENTS}
                className="h-10 px-space-md rounded-lg border border-slate-200 bg-surface-container-lowest text-on-surface font-label-md flex items-center"
              >
                Cancel
              </Link>
              <button
                type="submit"
                disabled={submitting}
                className="h-10 px-space-lg rounded-lg bg-primary-container hover:bg-primary text-on-primary font-label-md font-semibold shadow-sm inline-flex items-center gap-2 disabled:opacity-60"
              >
                <span>
                  {submitting
                    ? 'Saving...'
                    : isEditing
                      ? 'Save Event Changes'
                      : 'Submit for Admin Approval'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </section>
        </div>

        {/* Right Live Preview Column */}
        <aside className="lg:col-span-4 lg:sticky lg:top-20 flex flex-col gap-space-md">
          <div className="p-space-md bg-surface-container-lowest rounded-2xl border border-slate-200 shadow-level-1 space-y-space-sm">
            <div className="flex items-center justify-between">
              <span className="font-label-sm text-label-sm uppercase text-outline font-semibold">
                Live Card Preview
              </span>
              <span className="font-label-sm text-xs bg-surface-container-low px-2 py-0.5 rounded-full text-primary">
                Student View
              </span>
            </div>
            <EventCard event={previewEvent} />
          </div>

          <div className="p-space-md bg-surface-container-low rounded-2xl space-y-2">
            <div className="flex items-center gap-2 text-primary font-label-md font-semibold">
              <Info className="w-4 h-4 shrink-0" />
              <span>Approval Workflow</span>
            </div>
            <ul className="space-y-1.5 font-body-sm text-body-sm text-on-surface-variant">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>New events default to Pending status.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>Visible to students immediately upon Admin approval.</span>
              </li>
            </ul>
          </div>
        </aside>
      </form>
    </div>
  );
}
