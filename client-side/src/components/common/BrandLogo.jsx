import { GraduationCap } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ROUTES } from '../../utils/constants';

/**
 * CampusConnect brand mark and wordmark matching Stitch header specifications.
 */
export default function BrandLogo({ to = ROUTES.HOME, size = 'md', showWordmark = true }) {
  const iconBoxClasses =
    size === 'sm' ? 'w-7 h-7 rounded-lg' : 'w-9 h-9 rounded-xl';
  const iconSizeClasses = size === 'sm' ? 'w-4 h-4' : 'w-5 h-5';
  const textClasses =
    size === 'sm'
      ? 'font-headline-sm text-base font-bold'
      : 'font-headline-sm text-headline-sm';

  const content = (
    <span className="inline-flex items-center gap-space-sm select-none">
      <span
        className={`${iconBoxClasses} bg-primary-container text-on-primary flex items-center justify-center shadow-sm shrink-0`}
      >
        <GraduationCap className={iconSizeClasses} aria-hidden="true" />
      </span>
      {showWordmark && (
        <span className={`${textClasses} text-on-surface tracking-tight`}>
          CampusConnect
        </span>
      )}
    </span>
  );

  if (!to) return content;

  return (
    <Link
      to={to}
      className="inline-flex items-center hover:opacity-90 transition-opacity focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-container rounded-lg"
    >
      {content}
    </Link>
  );
}
