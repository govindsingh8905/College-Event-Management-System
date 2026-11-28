/**
 * Dashboard KPI MetricCard matching Stitch Student, Organizer, and Admin dashboards.
 */
export default function MetricCard({
  label,
  value,
  icon: Icon,
  badge,
  subtitle,
  progress,
  variant = 'default',
  iconBgClass = 'bg-primary-fixed text-primary',
}) {
  const isUrgent = variant === 'urgent';

  return (
    <div
      className={`relative overflow-hidden rounded-xl p-space-md sm:p-space-lg border transition-shadow duration-200 flex flex-col justify-between shadow-level-1 hover:shadow-level-2 ${
        isUrgent
          ? 'bg-gradient-to-br from-surface-container-lowest via-surface-container-lowest to-error-container/30 border-error/25'
          : 'bg-surface-container-lowest border-slate-200'
      }`}
    >
      <div className="flex items-start justify-between gap-space-sm">
        <span
          className={`font-label-sm text-label-sm uppercase tracking-wider ${
            isUrgent ? 'text-error font-bold' : 'text-outline'
          }`}
        >
          {label}
        </span>

        {Icon && (
          <div
            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
              isUrgent ? 'bg-error-container text-error' : iconBgClass
            }`}
          >
            <Icon className="w-5 h-5" aria-hidden="true" />
          </div>
        )}
      </div>

      <div className="mt-space-md flex items-baseline gap-space-sm flex-wrap">
        <span
          className={`font-stat-counter text-stat-counter tabular-nums ${
            isUrgent ? 'text-error' : 'text-on-surface'
          }`}
        >
          {value}
        </span>
        {badge && <div>{badge}</div>}
      </div>

      {subtitle && (
        <div className="mt-space-sm font-body-sm text-body-sm text-on-surface-variant">
          {subtitle}
        </div>
      )}

      {typeof progress === 'number' && (
        <div className="absolute bottom-0 left-0 right-0 h-1 bg-surface-container">
          <div
            className={`h-full transition-all duration-300 ${
              isUrgent ? 'bg-error' : 'bg-primary-container'
            }`}
            style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
          />
        </div>
      )}
    </div>
  );
}
