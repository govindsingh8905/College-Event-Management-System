import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

const VARIANTS = {
  error: {
    container: 'bg-error-container/70 border-error/25 text-on-error-container',
    icon: AlertCircle,
  },
  success: {
    container: 'bg-emerald-50 border-emerald-200 text-emerald-900',
    icon: CheckCircle2,
  },
  info: {
    container: 'bg-surface-container-low border-primary-fixed text-on-surface',
    icon: Info,
  },
};

/**
 * Inline alert banner for form validation, API errors, and status notices.
 */
export default function AlertBanner({
  variant = 'error',
  title,
  message,
  onDismiss,
  className = '',
}) {
  if (!message && !title) return null;

  const config = VARIANTS[variant] || VARIANTS.info;
  const Icon = config.icon;

  return (
    <div
      role="alert"
      className={`flex items-start gap-space-sm rounded-xl border px-space-md py-3 ${config.container} ${className}`}
    >
      <Icon className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
      <div className="flex-1 min-w-0">
        {title && (
          <p className="font-label-md text-label-md font-semibold">{title}</p>
        )}
        {message && (
          <p className="font-body-sm text-body-sm leading-relaxed">{message}</p>
        )}
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss message"
          className="p-1 rounded-lg hover:bg-black/5 transition-colors shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      )}
    </div>
  );
}
