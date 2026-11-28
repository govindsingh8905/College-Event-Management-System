const STATUS_STYLES = {
  published: {
    bg: 'bg-emerald-50',
    border: 'border-emerald-200',
    text: 'text-emerald-800',
    dot: 'bg-emerald-500',
    label: 'Published',
  },
  confirmed: {
    bg: 'bg-emerald-50',
    border: 'border-emerald-200',
    text: 'text-emerald-800',
    dot: 'bg-emerald-500',
    label: 'Confirmed',
  },
  active: {
    bg: 'bg-emerald-50',
    border: 'border-emerald-200',
    text: 'text-emerald-800',
    dot: 'bg-emerald-500',
    label: 'Active',
  },
  successful: {
    bg: 'bg-emerald-50',
    border: 'border-emerald-200',
    text: 'text-emerald-800',
    dot: 'bg-emerald-500',
    label: 'Successful',
  },
  present: {
    bg: 'bg-emerald-50',
    border: 'border-emerald-200',
    text: 'text-emerald-800',
    dot: 'bg-emerald-500',
    label: 'Present',
  },
  free: {
    bg: 'bg-emerald-50',
    border: 'border-emerald-200',
    text: 'text-emerald-800',
    dot: null,
    label: 'Free Entry',
  },
  pending: {
    bg: 'bg-amber-50',
    border: 'border-amber-200',
    text: 'text-amber-800',
    dot: 'bg-amber-500',
    label: 'Pending',
  },
  waitlisted: {
    bg: 'bg-amber-50',
    border: 'border-amber-200',
    text: 'text-amber-800',
    dot: 'bg-amber-500',
    label: 'Waitlisted',
  },
  rejected: {
    bg: 'bg-rose-50',
    border: 'border-rose-200',
    text: 'text-rose-800',
    dot: null,
    label: 'Rejected',
  },
  cancelled: {
    bg: 'bg-rose-50',
    border: 'border-rose-200',
    text: 'text-rose-800',
    dot: null,
    label: 'Cancelled',
  },
  failed: {
    bg: 'bg-rose-50',
    border: 'border-rose-200',
    text: 'text-rose-800',
    dot: null,
    label: 'Failed',
  },
  absent: {
    bg: 'bg-rose-50',
    border: 'border-rose-200',
    text: 'text-rose-800',
    dot: null,
    label: 'Absent',
  },
  deactivated: {
    bg: 'bg-rose-50',
    border: 'border-rose-200',
    text: 'text-rose-800',
    dot: null,
    label: 'Deactivated',
  },
  sold_out: {
    bg: 'bg-rose-50',
    border: 'border-rose-200',
    text: 'text-rose-800',
    dot: null,
    label: 'Sold Out',
  },
  completed: {
    bg: 'bg-slate-100',
    border: 'border-slate-200',
    text: 'text-slate-700',
    dot: null,
    label: 'Completed',
  },
  unmarked: {
    bg: 'bg-slate-100',
    border: 'border-slate-200',
    text: 'text-slate-600',
    dot: null,
    label: 'Unmarked',
  },
  info: {
    bg: 'bg-sky-50',
    border: 'border-sky-200',
    text: 'text-sky-800',
    dot: null,
    label: 'Open',
  },
};

/**
 * Pill status badge following Academic Kinetic functional status tones.
 */
export default function StatusBadge({
  status = 'info',
  label,
  pulse = false,
  className = '',
}) {
  const key = String(status).toLowerCase().replace(/\s+/g, '_');
  const style = STATUS_STYLES[key] || STATUS_STYLES.info;
  const displayLabel = label || style.label || status;

  return (
    <span
      className={`inline-flex items-center gap-1.5 h-6 px-2.5 rounded-full border font-label-sm text-label-sm whitespace-nowrap ${style.bg} ${style.border} ${style.text} ${className}`}
    >
      {style.dot && (
        <span
          className={`w-1.5 h-1.5 rounded-full ${style.dot} ${pulse ? 'animate-pulse' : ''}`}
          aria-hidden="true"
        />
      )}
      <span>{displayLabel}</span>
    </span>
  );
}
