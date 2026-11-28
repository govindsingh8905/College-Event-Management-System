import { useState } from 'react';
import { ArrowRight, Check, Eye, EyeOff, Lock, Mail } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import AlertBanner from '../../components/common/AlertBanner';
import BrandLogo from '../../components/common/BrandLogo';
import AuthShell from '../../components/layout/AuthShell';
import { useAuth } from '../../context/useAuth';
import { getDashboardPathByRole, ROUTES } from '../../utils/constants';
import { isValidEmail } from '../../utils/validators';

/**
 * Student Login page faithful to Stitch student_login_campusconnect design.
 */
export default function StudentLoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [formData, setFormData] = useState({
    email: '',
    password: '',
    rememberMe: false,
  });
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
    if (errorMessage) setErrorMessage('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');

    if (!isValidEmail(formData.email)) {
      setErrorMessage('Please enter a valid college email address.');
      return;
    }

    if (!formData.password) {
      setErrorMessage('Please enter your password.');
      return;
    }

    setSubmitting(true);
    try {
      const response = await login({
        email: formData.email.trim(),
        password: formData.password,
      });
      const fallbackPath = getDashboardPathByRole(response?.user?.role);
      const redirectTo = location.state?.from?.pathname || fallbackPath;
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setErrorMessage(
        err?.message || 'Unable to sign in. Please verify your credentials or try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell>
      <div className="w-full max-w-md mx-auto">
        <div className="bg-surface-container-lowest rounded-xl shadow-level-4 border border-slate-200/80 overflow-hidden">
          <div className="p-space-lg sm:p-space-xl">
            <div className="flex items-center justify-between gap-space-sm mb-space-lg">
              <BrandLogo to={null} />
              <span className="px-2.5 py-1 rounded-full bg-primary-fixed text-on-primary-fixed font-label-sm text-label-sm uppercase">
                Student Portal
              </span>
            </div>

            <div className="mb-space-lg">
              <h1 className="font-headline-lg text-headline-lg text-on-surface mb-space-xs">
                Welcome back, Student
              </h1>
              <p className="font-body-md text-body-md text-on-surface-variant">
                Sign in with your college credentials to explore and register for campus events.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="flex flex-col gap-space-md" noValidate>
              <div className="flex flex-col gap-space-xs">
                <label
                  htmlFor="student-login-email"
                  className="font-label-md text-label-md text-on-surface"
                >
                  College Email
                </label>
                <div className="flex items-center gap-space-sm h-10 px-space-md rounded-lg bg-surface-container-low border border-transparent focus-within:bg-surface-container-lowest focus-within:border-primary-container focus-within:ring-2 focus-within:ring-primary-container/15 transition-all">
                  <Mail className="w-4 h-4 text-on-surface-variant shrink-0" aria-hidden="true" />
                  <input
                    id="student-login-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="ananya.d@campus.edu"
                    required
                    className="w-full bg-transparent font-body-md text-body-md text-on-surface placeholder:text-outline focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-space-xs">
                <label
                  htmlFor="student-login-password"
                  className="font-label-md text-label-md text-on-surface"
                >
                  Password
                </label>
                <div className="flex items-center gap-space-sm h-10 px-space-md rounded-lg bg-surface-container-low border border-transparent focus-within:bg-surface-container-lowest focus-within:border-primary-container focus-within:ring-2 focus-within:ring-primary-container/15 transition-all">
                  <Lock className="w-4 h-4 text-on-surface-variant shrink-0" aria-hidden="true" />
                  <input
                    id="student-login-password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={formData.password}
                    onChange={handleChange}
                    placeholder="Enter your password"
                    required
                    className="w-full bg-transparent font-body-md text-body-md text-on-surface placeholder:text-outline focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="text-on-surface-variant hover:text-on-surface transition-colors flex items-center justify-center"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between pt-space-xs">
                <label
                  htmlFor="remember-me"
                  className="inline-flex items-center gap-space-sm cursor-pointer select-none"
                >
                  <input
                    id="remember-me"
                    name="rememberMe"
                    type="checkbox"
                    checked={formData.rememberMe}
                    onChange={handleChange}
                    className="sr-only"
                  />
                  <span
                    className={`w-4 h-4 rounded flex items-center justify-center transition-colors ${
                      formData.rememberMe
                        ? 'bg-primary-container text-on-primary'
                        : 'bg-surface-container-high border border-slate-300'
                    }`}
                  >
                    {formData.rememberMe && <Check className="w-3 h-3" strokeWidth={3} />}
                  </span>
                  <span className="font-body-md text-body-md text-on-surface-variant">
                    Remember me
                  </span>
                </label>

                <span className="font-body-sm text-body-sm text-outline">
                  Use institutional email
                </span>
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
                className="mt-space-sm w-full h-10 px-space-md rounded-lg bg-primary-container hover:bg-primary text-on-primary font-label-md text-label-md flex items-center justify-center gap-space-sm shadow-sm transition-all active:scale-[0.99] disabled:opacity-60"
              >
                <span>{submitting ? 'Signing In...' : 'Sign In'}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </form>
          </div>

          <div className="px-space-xl py-space-lg bg-surface-container-low flex items-center justify-center gap-space-xs flex-wrap">
            <span className="font-body-md text-body-md text-on-surface-variant">
              Don&rsquo;t have an account?
            </span>
            <Link
              to={ROUTES.STUDENT_SIGNUP}
              className="font-label-md text-label-md text-primary hover:text-on-primary-fixed-variant font-semibold transition-colors"
            >
              Create Student Account
            </Link>
          </div>
        </div>

        <div className="mt-space-lg text-center">
          <p className="font-body-sm text-body-sm text-on-surface-variant">
            Are you an Event Organizer or Admin?{' '}
            <Link
              to={ROUTES.INSTITUTIONAL_LOGIN}
              className="font-label-sm text-label-sm text-primary hover:text-on-primary-fixed-variant font-semibold ml-1 transition-colors"
            >
              Sign in here
            </Link>
          </p>
        </div>
      </div>
    </AuthShell>
  );
}
