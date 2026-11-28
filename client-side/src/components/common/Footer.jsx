import { Link } from 'react-router-dom';
import { ROUTES } from '../../utils/constants';
import BrandLogo from './BrandLogo';

const CURRENT_YEAR = new Date().getFullYear();

/**
 * Institutional footer matching Stitch CampusConnect landing page.
 */
export default function Footer() {
  return (
    <footer className="bg-surface-container-lowest border-t border-slate-200 mt-space-xl">
      <div className="max-w-7xl mx-auto px-margin-mobile sm:px-space-lg py-space-xl">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-space-lg pb-space-xl">
          <div className="lg:col-span-2 space-y-3 pr-0 md:pr-8">
            <BrandLogo to={ROUTES.HOME} />
            <p className="font-body-sm text-body-sm text-on-surface-variant leading-relaxed max-w-md">
              The centralized college event management platform uniting students,
              clubs, organizers, and campus administrators in one verified ecosystem.
            </p>
            <div className="pt-1 flex items-center gap-space-sm">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 font-label-sm text-label-sm">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                Systems Operational
              </span>
              <span className="font-body-sm text-body-sm text-outline">v1.0 MVP</span>
            </div>
          </div>

          <div className="space-y-3">
            <p className="font-label-md text-label-md text-on-surface font-semibold">
              Platform Navigation
            </p>
            <ul className="space-y-2 font-body-sm text-body-sm text-on-surface-variant">
              <li>
                <Link to={ROUTES.HOME} className="hover:text-primary transition-colors">
                  Home
                </Link>
              </li>
              <li>
                <Link to={ROUTES.EXPLORE} className="hover:text-primary transition-colors">
                  Explore Events
                </Link>
              </li>
              <li>
                <Link
                  to={ROUTES.STUDENT_LOGIN}
                  className="hover:text-primary transition-colors"
                >
                  Student Login
                </Link>
              </li>
              <li>
                <Link
                  to={ROUTES.STUDENT_SIGNUP}
                  className="hover:text-primary transition-colors"
                >
                  Student Registration
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <p className="font-label-md text-label-md text-on-surface font-semibold">
              Institutional Access
            </p>
            <ul className="space-y-2 font-body-sm text-body-sm text-on-surface-variant">
              <li>
                <Link
                  to={ROUTES.INSTITUTIONAL_LOGIN}
                  className="hover:text-primary transition-colors"
                >
                  Organizer &amp; Admin Portal
                </Link>
              </li>
              <li>
                <span>Razorpay Verified Payments</span>
              </li>
              <li>
                <span>events@campusconnect.edu</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-space-lg border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-space-sm font-body-sm text-body-sm text-outline">
          <p>© {CURRENT_YEAR} CampusConnect University System. All rights reserved.</p>
          <div className="flex items-center gap-space-lg">
            <span>Student Privacy</span>
            <span>Security &amp; Compliance</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
