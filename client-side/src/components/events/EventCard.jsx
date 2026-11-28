import { Calendar, MapPin, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { FALLBACK_EVENT_IMAGE } from '../../data/mockEvents';
import { formatCurrency, formatDate } from '../../utils/formatters';
import CapacityMeter from '../common/CapacityMeter';

/**
 * Reusable event discovery card matching Stitch Explore & Landing Bento designs.
 */
export default function EventCard({ event, viewMode = 'grid' }) {
  const isFree = Number(event?.fee || 0) <= 0;
  const capacity = Number(event?.capacity || 0);
  const registeredCount = Number(event?.registeredCount || 0);
  const isSoldOut = capacity > 0 && registeredCount >= capacity;
  const organizerLabel =
    event?.organizer?.organizationName || event?.organizer?.name || 'Campus Organization';
  const detailsPath = `/events/${event._id}`;

  const handleImgError = (e) => {
    if (e.currentTarget.src !== FALLBACK_EVENT_IMAGE) {
      e.currentTarget.src = FALLBACK_EVENT_IMAGE;
    }
  };

  if (viewMode === 'list') {
    return (
      <article className="group bg-surface-container-lowest rounded-2xl border border-slate-200 shadow-level-1 hover:shadow-level-2 transition-all flex flex-col sm:flex-row overflow-hidden">
        <Link
          to={detailsPath}
          className="relative sm:w-64 h-44 sm:h-auto shrink-0 overflow-hidden bg-surface-container-high"
        >
          <img
            src={event.image || FALLBACK_EVENT_IMAGE}
            alt={event.title}
            onError={handleImgError}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
          <span className="absolute top-3 left-3 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-primary text-on-primary shadow-sm">
            {event.category}
          </span>
        </Link>

        <div className="p-space-md sm:p-space-lg flex-1 flex flex-col justify-between gap-space-md min-w-0">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-space-sm">
              <span className="inline-flex items-center gap-1.5 font-label-sm text-label-sm text-on-surface-variant truncate">
                <Users className="w-3.5 h-3.5 text-secondary shrink-0" />
                <span className="truncate">{organizerLabel}</span>
              </span>
              <span
                className={`px-2.5 py-0.5 rounded-full text-xs font-bold shrink-0 tabular-nums ${
                  isFree
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : 'bg-surface-container-low text-on-surface border border-slate-200'
                }`}
              >
                {formatCurrency(event.fee)}
              </span>
            </div>

            <Link to={detailsPath}>
              <h3 className="font-headline-sm text-headline-sm text-on-surface group-hover:text-primary transition-colors line-clamp-1">
                {event.title}
              </h3>
            </Link>
            <p className="font-body-sm text-body-sm text-on-surface-variant line-clamp-2">
              {event.description}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-space-md pt-2 border-t border-slate-100">
            <div className="space-y-2 flex-1 max-w-sm">
              <div className="flex flex-wrap items-center gap-x-space-md gap-y-1 font-body-sm text-body-sm text-on-surface-variant">
                <span className="inline-flex items-center gap-1.5 tabular-nums">
                  <Calendar className="w-3.5 h-3.5 text-primary shrink-0" />
                  <span>
                    {formatDate(event.date)} • {event.startTime}
                  </span>
                </span>
                <span className="inline-flex items-center gap-1.5 truncate">
                  <MapPin className="w-3.5 h-3.5 text-secondary shrink-0" />
                  <span className="truncate">{event.venue}</span>
                </span>
              </div>
              <CapacityMeter registeredCount={registeredCount} capacity={capacity} />
            </div>

            <Link
              to={detailsPath}
              className="inline-flex items-center justify-center h-10 px-space-md rounded-lg bg-primary-container hover:bg-primary text-on-primary font-label-md text-label-md font-semibold shadow-sm transition-colors shrink-0"
            >
              {isSoldOut ? 'View Details' : isFree ? 'View & Register' : 'Register Now'}
            </Link>
          </div>
        </div>
      </article>
    );
  }

  return (
    <article className="group bg-surface-container-lowest rounded-2xl border border-slate-200 shadow-level-1 hover:shadow-level-2 transition-all flex flex-col overflow-hidden">
      <Link
        to={detailsPath}
        className="relative h-44 w-full overflow-hidden bg-surface-container-high block"
      >
        <img
          src={event.image || FALLBACK_EVENT_IMAGE}
          alt={event.title}
          onError={handleImgError}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-inverse-surface/80 via-transparent to-black/15" />

        <div className="absolute top-3 left-3">
          <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-primary text-on-primary shadow-sm">
            {event.category}
          </span>
        </div>

        <div className="absolute top-3 right-3">
          <span
            className={`px-2.5 py-0.5 rounded-full text-xs font-bold shadow-sm tabular-nums ${
              isFree
                ? 'bg-emerald-50 text-emerald-800'
                : 'bg-surface-container-lowest text-on-surface'
            }`}
          >
            {isFree ? 'Free Entry' : formatCurrency(event.fee)}
          </span>
        </div>

        <div className="absolute bottom-3 left-3 right-3 flex items-center gap-1.5 text-on-primary text-xs font-medium drop-shadow-sm tabular-nums">
          <Calendar className="w-3.5 h-3.5 text-tertiary-fixed shrink-0" />
          <span className="truncate">
            {formatDate(event.date)} • {event.startTime}
          </span>
        </div>
      </Link>

      <div className="p-space-md flex flex-col flex-1 justify-between gap-space-md">
        <div>
          <div className="flex items-center gap-1.5 text-on-surface-variant font-label-sm text-label-sm mb-1">
            <Users className="w-3.5 h-3.5 text-secondary shrink-0" />
            <span className="truncate font-medium">{organizerLabel}</span>
          </div>

          <Link to={detailsPath}>
            <h3 className="font-headline-sm text-headline-sm text-on-surface group-hover:text-primary transition-colors leading-snug line-clamp-2">
              {event.title}
            </h3>
          </Link>

          <div className="flex items-center gap-1.5 text-on-surface-variant font-body-sm text-body-sm mt-2">
            <MapPin className="w-3.5 h-3.5 text-outline shrink-0" />
            <span className="truncate">{event.venue}</span>
          </div>
        </div>

        <div className="space-y-space-sm pt-1">
          <CapacityMeter registeredCount={registeredCount} capacity={capacity} />

          <Link
            to={detailsPath}
            className={`w-full h-10 px-3 rounded-lg font-label-md text-label-md font-semibold flex items-center justify-center transition-colors ${
              isSoldOut
                ? 'bg-surface-container-high text-on-surface hover:bg-surface-dim'
                : 'bg-primary-container hover:bg-primary text-on-primary shadow-sm'
            }`}
          >
            {isSoldOut ? 'View Details (Full)' : isFree ? 'Claim Free Pass' : 'Register Now'}
          </Link>
        </div>
      </div>
    </article>
  );
}
