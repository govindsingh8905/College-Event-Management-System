import { Inbox } from 'lucide-react';

/**
 * Graceful zero-data placeholder panel.
 */
export default function EmptyState({
  icon: Icon = Inbox,
  title = 'No records found',
  description = 'There is nothing to display right now.',
  actionLabel,
  onAction,
  actionElement,
}) {
  return (
    <div className="w-full rounded-2xl bg-surface-container-lowest border border-slate-200 p-space-xl text-center flex flex-col items-center justify-center shadow-level-1">
      <div className="w-12 h-12 rounded-2xl bg-surface-container-low text-primary flex items-center justify-center mb-space-md">
        <Icon className="w-6 h-6" aria-hidden="true" />
      </div>
      <h3 className="font-headline-sm text-headline-sm text-on-surface mb-space-xs">
        {title}
      </h3>
      <p className="font-body-md text-body-md text-on-surface-variant max-w-md mb-space-lg">
        {description}
      </p>
      {actionElement ||
        (actionLabel && onAction && (
          <button
            type="button"
            onClick={onAction}
            className="inline-flex items-center justify-center h-10 px-space-md rounded-lg bg-primary-container hover:bg-primary text-on-primary font-label-md text-label-md shadow-sm transition-colors"
          >
            {actionLabel}
          </button>
        ))}
    </div>
  );
}
