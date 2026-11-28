/**
 * Seat allocation & capacity progress bar matching Academic Kinetic spec.
 */
export default function CapacityMeter({
  registeredCount = 0,
  capacity = 0,
  showLabel = true,
  className = '',
}) {
  const safeCapacity = Math.max(1, Number(capacity) || 1);
  const safeRegistered = Math.max(0, Number(registeredCount) || 0);
  const percentage = Math.min(100, Math.round((safeRegistered / safeCapacity) * 100));
  const remaining = Math.max(0, safeCapacity - safeRegistered);

  let barColorClass = 'bg-primary-container';
  if (percentage >= 90) {
    barColorClass = 'bg-rose-500';
  } else if (percentage >= 75) {
    barColorClass = 'bg-amber-500';
  }

  return (
    <div className={`w-full ${className}`}>
      {showLabel && (
        <div className="flex items-center justify-between gap-space-sm mb-1.5 font-body-sm text-body-sm">
          <span className="text-on-surface font-medium tabular-nums">
            {safeRegistered} / {safeCapacity} seats filled
          </span>
          <span
            className={`tabular-nums font-semibold ${
              remaining === 0
                ? 'text-rose-700'
                : percentage >= 75
                  ? 'text-amber-700'
                  : 'text-on-surface-variant'
            }`}
          >
            {remaining === 0 ? 'Full' : `${remaining} left`}
          </span>
        </div>
      )}
      <div
        className="w-full h-1.5 rounded-full bg-slate-200 overflow-hidden"
        role="progressbar"
        aria-valuenow={percentage}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className={`h-full rounded-full transition-all duration-300 ${barColorClass}`}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
}
