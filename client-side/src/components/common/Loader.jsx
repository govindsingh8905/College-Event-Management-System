import { Loader2 } from 'lucide-react';

/**
 * Reusable spinner loader with optional full-screen overlay.
 */
export default function Loader({
  fullScreen = false,
  label = 'Loading...',
  size = 'md',
}) {
  const sizeClass =
    size === 'sm' ? 'w-5 h-5' : size === 'lg' ? 'w-9 h-9' : 'w-7 h-7';

  const spinner = (
    <div className="flex flex-col items-center justify-center gap-space-sm text-on-surface-variant">
      <Loader2 className={`${sizeClass} text-primary-container animate-spin`} aria-hidden="true" />
      {label && <span className="font-label-md text-label-md">{label}</span>}
    </div>
  );

  if (fullScreen) {
    return (
      <div className="min-h-screen w-full bg-surface flex items-center justify-center p-space-lg">
        {spinner}
      </div>
    );
  }

  return <div className="w-full py-space-xl flex items-center justify-center">{spinner}</div>;
}

/**
 * Skeleton placeholder for EventCard grids.
 */
export function CardSkeleton({ count = 4 }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-space-lg">
      {Array.from({ length: count }).map((_, index) => (
        <div
          key={index}
          className="rounded-2xl bg-surface-container-lowest border border-slate-200 overflow-hidden animate-pulse"
        >
          <div className="h-44 bg-surface-container" />
          <div className="p-5 space-y-3">
            <div className="h-5 bg-surface-container-high rounded w-3/4" />
            <div className="h-3.5 bg-surface-container-low rounded w-full" />
            <div className="h-3.5 bg-surface-container-low rounded w-2/3" />
            <div className="pt-3 flex justify-between items-center">
              <div className="h-4 bg-surface-container rounded w-20" />
              <div className="h-9 bg-surface-container-high rounded-lg w-24" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

/**
 * Skeleton placeholder for tabular data views.
 */
export function TableSkeleton({ rows = 5, columns = 5 }) {
  return (
    <div className="rounded-xl bg-surface-container-lowest border border-slate-200 overflow-hidden animate-pulse">
      <div className="h-12 bg-slate-50 border-b border-slate-200 px-space-md flex items-center gap-space-md">
        {Array.from({ length: columns }).map((_, idx) => (
          <div key={idx} className="h-3 bg-surface-container-high rounded flex-1" />
        ))}
      </div>
      <div className="divide-y divide-slate-100">
        {Array.from({ length: rows }).map((_, rowIdx) => (
          <div key={rowIdx} className="h-14 px-space-md flex items-center gap-space-md">
            {Array.from({ length: columns }).map((__, colIdx) => (
              <div key={colIdx} className="h-3.5 bg-surface-container-low rounded flex-1" />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
