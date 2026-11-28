import { useMemo, useState } from 'react';
import {
  ArrowRight,
  BadgeCheck,
  Eye,
  EyeOff,
  IdCard,
  Lock,
  Mail,
  RotateCcw,
  User,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import AlertBanner from '../../components/common/AlertBanner';
import BrandLogo from '../../components/common/BrandLogo';
import AuthShell from '../../components/layout/AuthShell';
import { useAuth } from '../../context/useAuth';
import { ROUTES } from '../../utils/constants';
import {
  isValidEmail,
  isValidEnrollmentNumber,
  validatePassword,
} from '../../utils/validators';

function getStrengthState(password) {
  if (!password) {
    return {
      width: '0%',
      barClass: 'bg-error',
      label: '',
      labelClass: 'text-on-surface-variant',
      helper: 'Use 8+ characters with a number & symbol',
    };
  }

  let score = 0;
  if (password.length >= 8) score += 1;
  if (/[A-Z]/.test(password)) score += 1;
  if (/[0-9]/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;

  if (score <= 1) {
    return {
      width: '25%',
      barClass: 'bg-error',
      label: 'Weak',
      labelClass: 'text-error',
      helper: 'Add uppercase, numbers & symbols',
    };
  }
  if (score === 2) {
    return {
      width: '50%',
      barClass: 'bg-amber-500',
      label: 'Fair',
      labelClass: 'text-amber-700',
      helper: 'Almost there—add a symbol or number',
    };
  }
  if (score === 3) {
    return {
      width: '75%',
      barClass: 'bg-secondary',
      label: 'Good',
      labelClass: 'text-secondary',
      helper: 'Strong password',
    };
  }
  return {
    width: '100%',
    barClass: 'bg-emerald-600',
    label: 'Strong',
    labelClass: 'text-emerald-700',
    helper: 'Excellent password strength',
  };
}

/**
 * Student Signup page faithful to Stitch student_signup_campusconnect design and PRD Section 6.1.
 */
export default function StudentSignupPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    enrollmentNumber: '',
    password: '',
    confirmPassword: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const strength = useMemo(
    () => getStrengthState(formData.password),
    [formData.password]
  );

  const passwordsMatch =
    Boolean(formData.confirmPassword) &&
    formData.confirmPassword === formData.password;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errorMessage) setErrorMessage('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');

    if (formData.name.trim().length < 2) {
      setErrorMessage('Please enter your full name.');
      return;
    }

    if (!isValidEmail(formData.email)) {
      setErrorMessage('Please provide a valid college email address.');
      return;
    }

    if (!isValidEnrollmentNumber(formData.enrollmentNumber)) {
      setErrorMessage(
        'Enrollment number must be 4–24 alphanumeric characters (e.g., 2024CS104).'
      );
      return;
    }

    const passwordCheck = validatePassword(formData.password);
    if (!passwordCheck.valid) {
      setErrorMessage(passwordCheck.message);
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setErrorMessage('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      await register({
        name: formData.name.trim(),
        email: formData.email.trim(),
        enrollmentNumber: formData.enrollmentNumber.trim(),
        password: formData.password,
        confirmPassword: formData.confirmPassword,
      });
      navigate(ROUTES.STUDENT_DASHBOARD, { replace: true });
    } catch (err) {
      setErrorMessage(
        err?.message || 'Unable to create account right now. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell>
      <div className="w-full max-w-md mx-auto bg-surface-container-lowest rounded-xl shadow-level-4 border border-slate-200/80 overflow-hidden">
        <div className="p-space-lg sm:p-space-xl">
          <div className="flex items-center justify-between gap-space-sm mb-space-lg">
            <BrandLogo to={null} />
            <span className="inline-flex items-center gap-1 px-space-sm py-1 rounded-full bg-primary-fixed text-on-primary-fixed font-label-sm text-label-sm">
              <BadgeCheck className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Student Portal</span>
            </span>
          </div>

          <div className="mb-space-lg">
            <h1 className="font-headline-md text-headline-md text-on-surface mb-space-xs">
              Create Student Account
            </h1>
            <p className="font-body-md text-body-md text-on-surface-variant">
              Join your campus community to discover events, register, and manage your passes.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-space-md" noValidate>
            <div className="flex flex-col gap-space-xs">
              <label htmlFor="full-name" className="font-label-sm text-label-sm text-on-surface">
                Full Name
              </label>
              <div className="relative flex items-center">
                <User
                  className="w-4 h-4 text-on-surface-variant absolute left-3 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="full-name"
                  name="name"
                  type="text"
                  autoComplete="name"
                  value={formData.name}
                  onChange={handleChange}
                  placeholder="Ananya Deshmukh"
                  required
                  className="w-full h-10 pl-10 pr-3 rounded-lg bg-surface-container-low text-on-surface placeholder:text-outline font-body-md text-body-md border border-transparent focus:outline-none focus:bg-surface-container-lowest focus:border-primary-container focus:ring-2 focus:ring-primary-container/15 transition-all"
                />
              </div>
            </div>

            <div className="flex flex-col gap-space-xs">
              <label
                htmlFor="college-email"
                className="font-label-sm text-label-sm text-on-surface"
              >
                College Email
              </label>
              <div className="relative flex items-center">
                <Mail
                  className="w-4 h-4 text-on-surface-variant absolute left-3 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="college-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="ananya.d@campus.edu"
                  required
                  className="w-full h-10 pl-10 pr-3 rounded-lg bg-surface-container-low text-on-surface placeholder:text-outline font-body-md text-body-md border border-transparent focus:outline-none focus:bg-surface-container-lowest focus:border-primary-container focus:ring-2 focus:ring-primary-container/15 transition-all"
                />
              </div>
            </div>

            <div className="flex flex-col gap-space-xs">
              <label
                htmlFor="enrollment-number"
                className="font-label-sm text-label-sm text-on-surface"
              >
                Enrollment Number
              </label>
              <div className="relative flex items-center">
                <IdCard
                  className="w-4 h-4 text-on-surface-variant absolute left-3 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="enrollment-number"
                  name="enrollmentNumber"
                  type="text"
                  value={formData.enrollmentNumber}
                  onChange={handleChange}
                  placeholder="2024CS104"
                  required
                  className="w-full h-10 pl-10 pr-3 rounded-lg bg-surface-container-low text-on-surface placeholder:text-outline font-body-md text-body-md border border-transparent focus:outline-none focus:bg-surface-container-lowest focus:border-primary-container focus:ring-2 focus:ring-primary-container/15 transition-all"
                />
              </div>
            </div>

            <div className="flex flex-col gap-space-xs">
              <label htmlFor="password" className="font-label-sm text-label-sm text-on-surface">
                Password
              </label>
              <div className="relative flex items-center">
                <Lock
                  className="w-4 h-4 text-on-surface-variant absolute left-3 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="Create a strong password"
                  required
                  className="w-full h-10 pl-10 pr-10 rounded-lg bg-surface-container-low text-on-surface placeholder:text-outline font-body-md text-body-md border border-transparent focus:outline-none focus:bg-surface-container-lowest focus:border-primary-container focus:ring-2 focus:ring-primary-container/15 transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 text-on-surface-variant hover:text-on-surface transition-colors flex items-center justify-center"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>

              <div className="flex flex-col gap-1 mt-1">
                <div className="w-full h-1.5 rounded-full bg-surface-container-high overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${strength.barClass}`}
                    style={{ width: strength.width }}
                  />
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-body-sm text-body-sm text-on-surface-variant">
                    {strength.helper}
                  </span>
                  {strength.label && (
                    <span className={`font-label-sm text-label-sm ${strength.labelClass}`}>
                      {strength.label}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-space-xs">
              <label
                htmlFor="confirm-password"
                className="font-label-sm text-label-sm text-on-surface"
              >
                Confirm Password
              </label>
              <div className="relative flex items-center">
                <RotateCcw
                  className="w-4 h-4 text-on-surface-variant absolute left-3 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="confirm-password"
                  name="confirmPassword"
                  type={showConfirmPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  placeholder="Re-enter your password"
                  required
                  className="w-full h-10 pl-10 pr-10 rounded-lg bg-surface-container-low text-on-surface placeholder:text-outline font-body-md text-body-md border border-transparent focus:outline-none focus:bg-surface-container-lowest focus:border-primary-container focus:ring-2 focus:ring-primary-container/15 transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                  className="absolute right-3 text-on-surface-variant hover:text-on-surface transition-colors flex items-center justify-center"
                >
                  {showConfirmPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
              {formData.confirmPassword && (
                <span
                  className={`font-body-sm text-body-sm ${
                    passwordsMatch ? 'text-emerald-700' : 'text-error'
                  }`}
                >
                  {passwordsMatch ? 'Passwords match' : 'Passwords do not match'}
                </span>
              )}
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
              className="w-full h-10 mt-space-xs rounded-lg bg-primary-container hover:bg-primary text-on-primary font-label-md text-label-md active:scale-[0.99] transition-all shadow-sm flex items-center justify-center gap-space-sm disabled:opacity-60"
            >
              <span>{submitting ? 'Creating Account...' : 'Create Account'}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </form>
        </div>

        <div className="px-space-xl py-space-md bg-surface-container-low text-center border-t border-slate-100">
          <p className="font-body-md text-body-md text-on-surface-variant">
            Already have an account?{' '}
            <Link
              to={ROUTES.STUDENT_LOGIN}
              className="font-label-md text-label-md text-primary hover:text-primary-container font-semibold ml-1 transition-colors"
            >
              Sign In
            </Link>
          </p>
        </div>
      </div>
    </AuthShell>
  );
}
