import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ROUTES } from '../../utils/constants';
import BrandLogo from '../common/BrandLogo';

/**
 * Clean atmospheric shell matching Stitch login and signup screens.
 */
export default function AuthShell({ children }) {
  return (
    <div className="min-h-screen bg-surface text-on-surface flex flex-col">
      <header className="fixed top-0 left-0 right-0 z-50 bg-surface/85 backdrop-blur-xl border-b border-slate-200/60">
        <div className="h-16 max-w-7xl mx-auto px-margin-mobile sm:px-margin flex items-center justify-between">
          <BrandLogo to={ROUTES.HOME} />
          <Link
            to={ROUTES.HOME}
            className="inline-flex items-center gap-space-xs font-label-md text-label-md text-on-surface-variant hover:text-on-surface transition-colors"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back to Home</span>
          </Link>
        </div>
      </header>

      <main className="relative flex-1 min-h-screen pt-16 flex items-center justify-center px-margin-mobile sm:px-margin overflow-hidden">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -top-24 -left-24 w-96 h-96 rounded-full bg-primary-fixed/45 blur-3xl" />
          <div className="absolute -bottom-24 -right-24 w-96 h-96 rounded-full bg-tertiary-fixed/35 blur-3xl" />
          <div className="hidden sm:block absolute top-1/4 right-12 w-24 h-24 rounded-xl bg-surface-container-high/60 rotate-12" />
          <div className="hidden sm:block absolute bottom-1/4 left-12 w-16 h-16 rounded-full bg-secondary-fixed/50" />
        </div>

        <div className="relative z-10 w-full flex items-center justify-center py-space-xl">
          {children}
        </div>
      </main>
    </div>
  );
}
