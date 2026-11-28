import { useState } from 'react';
import {
  ArrowRight,
  CalendarCheck,
  ExternalLink,
  Eye,
  EyeOff,
  Info,
  Lock,
  Mail,
  Shield,
  ShieldCheck,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import AlertBanner from '../../components/common/AlertBanner';
import AuthShell from '../../components/layout/AuthShell';
import { useAuth } from '../../context/useAuth';
import { getDashboardPathByRole, ROUTES, USER_ROLES } from '../../utils/constants';
import { isValidEmail } from '../../utils/validators';

/**
 * Organizer & Administrator portal login page matching Stitch organizer_admin_login_campusconnect.
 */
export default function InstitutionalLoginPage() {
  const { institutionalLogin } = useAuth();
  const navigate = useNavigate();

  const [portalTab, setPortalTab] = useState(USER_ROLES.ORGANIZER);
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errorMessage) setErrorMessage('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');

    if (!isValidEmail(formData.email)) {
      setErrorMessage('Please enter a valid institutional email address.');
      return;
    }

    if (!formData.password) {
      setErrorMessage('Please enter your password.');
      return;
    }

    setSubmitting(true);
    try {
      const response = await institutionalLogin({
        email: formData.email.trim(),
        password: formData.password,
      });
      const rolePath = getDashboardPathByRole(response?.user?.role);
      navigate(rolePath, { replace: true });
    } catch (err) {
      setErrorMessage(
        err?.message || 'Unable to authenticate. Confirm your official account credentials.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell>
      <div className="w-full max-w-md mx-auto">
        <div className="bg-surface-container-lowest rounded-xl shadow-level-4 border border-slate-200/80 p-space-lg sm:p-10">
          <div className="flex flex-col items-center text-center mb-space-lg">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary-fixed text-on-primary-fixed-variant font-label-sm text-label-sm uppercase tracking-wider mb-space-md">
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              <span>Institutional Portal</span>
            </div>
            <h1 className="font-headline-lg text-headline-lg text-on-surface mb-space-xs">
              Organizer &amp; Admin Sign In
            </h1>
            <p className="font-body-md text-body-md text-on-surface-variant">
              Authorized access for chartered club organizers and university administrators.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Institutional Account Role"
            className="bg-surface-container-low p-1 rounded-lg grid grid-cols-2 gap-1 mb-space-lg"
          >
            <button
              type="button"
              role="tab"
              aria-selected={portalTab === USER_ROLES.ORGANIZER}
              onClick={() => setPortalTab(USER_ROLES.ORGANIZER)}
              className={`py-2 px-3 rounded-md font-label-md text-label-md transition-all flex items-center justify-center gap-1.5 ${
                portalTab === USER_ROLES.ORGANIZER
                  ? 'bg-surface-container-lowest text-on-surface shadow-sm font-semibold'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              <CalendarCheck
                className={`w-4 h-4 ${
                  portalTab === USER_ROLES.ORGANIZER ? 'text-primary' : ''
                }`}
                aria-hidden="true"
              />
              <span>Event Organizer</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={portalTab === USER_ROLES.ADMIN}
              onClick={() => setPortalTab(USER_ROLES.ADMIN)}
              className={`py-2 px-3 rounded-md font-label-md text-label-md transition-all flex items-center justify-center gap-1.5 ${
                portalTab === USER_ROLES.ADMIN
                  ? 'bg-surface-container-lowest text-on-surface shadow-sm font-semibold'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              <Shield
                className={`w-4 h-4 ${
                  portalTab === USER_ROLES.ADMIN ? 'text-primary' : ''
                }`}
                aria-hidden="true"
              />
              <span>Administrator</span>
            </button>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-space-md" noValidate>
            <div className="flex flex-col gap-space-xs">
              <label
                htmlFor="official-email"
                className="font-label-md text-label-md text-on-surface"
              >
                Official Email
              </label>
              <div className="relative flex items-center">
                <Mail
                  className="w-4 h-4 text-outline absolute left-3 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="official-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder={
                    portalTab === USER_ROLES.ADMIN
                      ? 'admin@campusconnect.edu'
                      : 'organizer@campus.edu'
                  }
                  required
                  className="w-full h-11 pl-10 pr-4 rounded-lg bg-surface-container-low text-on-surface placeholder:text-outline font-body-md text-body-md border border-transparent focus:outline-none focus:bg-surface-container-lowest focus:border-primary-container focus:ring-2 focus:ring-primary-container/15 transition-all"
                />
              </div>
            </div>

            <div className="flex flex-col gap-space-xs">
              <label
                htmlFor="institutional-password"
                className="font-label-md text-label-md text-on-surface"
              >
                Password
              </label>
              <div className="relative flex items-center">
                <Lock
                  className="w-4 h-4 text-outline absolute left-3 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="institutional-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="Enter your password"
                  required
                  className="w-full h-11 pl-10 pr-11 rounded-lg bg-surface-container-low text-on-surface placeholder:text-outline font-body-md text-body-md border border-transparent focus:outline-none focus:bg-surface-container-lowest focus:border-primary-container focus:ring-2 focus:ring-primary-container/15 transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 text-outline hover:text-on-surface transition-colors flex items-center justify-center"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            {errorMessage && (
              <AlertBanner
                variant="error"
                message={errorMessage}
                onDismiss={() => setErrorMessage('')}
              />
            )}

            <button
              type="submit"
              disabled={submitting}
              className="mt-space-xs w-full h-11 rounded-lg bg-primary-container hover:bg-primary text-on-primary font-label-md text-label-md shadow-sm transition-all flex items-center justify-center gap-space-sm active:scale-[0.99] disabled:opacity-60"
            >
              <span>{submitting ? 'Authenticating...' : 'Sign In to Console'}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </form>

          <div className="mt-space-lg p-space-md rounded-lg bg-surface-container flex items-start gap-space-sm">
            <Info className="w-4 h-4 text-on-surface-variant shrink-0 mt-0.5" aria-hidden="true" />
            <p className="font-body-sm text-body-sm text-on-surface-variant">
              Organizer and Admin accounts are provisioned by University Administration. Public
              registration is disabled.
            </p>
          </div>

          <div className="mt-space-lg text-center">
            <Link
              to={ROUTES.STUDENT_LOGIN}
              className="inline-flex items-center gap-1.5 font-label-md text-label-md text-primary hover:text-primary-container font-semibold transition-colors"
            >
              <span>Student? Sign in here</span>
              <ExternalLink className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </AuthShell>
  );
}
