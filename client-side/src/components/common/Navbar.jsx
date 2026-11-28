import { useEffect, useRef, useState } from 'react';
import {
  Bell,
  ChevronDown,
  LayoutDashboard,
  LogOut,
  Menu,
  Search,
  ShieldCheck,
  User as UserIcon,
  X,
} from 'lucide-react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/useAuth';
import { getDashboardPathByRole, ROUTES, USER_ROLES } from '../../utils/constants';
import { getInitials } from '../../utils/formatters';
import BrandLogo from './BrandLogo';

const ROLE_BADGES = {
  [USER_ROLES.STUDENT]: 'Student View',
  [USER_ROLES.ORGANIZER]: 'Organizer Suite',
  [USER_ROLES.ADMIN]: 'Campus Admin',
};

/**
 * Shared top navigation bar supporting both Public and Authenticated Dashboard shells.
 */
export default function Navbar({
  variant = 'public',
  onMenuToggle,
  unreadNotifications = 0,
}) {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const dropdownRef = useRef(null);
  const searchInputRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setProfileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (variant !== 'dashboard') return undefined;
    const handleShortcut = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleShortcut);
    return () => window.removeEventListener('keydown', handleShortcut);
  }, [variant]);

  const handleSearchSubmit = (event) => {
    event.preventDefault();
    const trimmed = searchQuery.trim();
    navigate(
      trimmed
        ? `${ROUTES.EXPLORE}?search=${encodeURIComponent(trimmed)}`
        : ROUTES.EXPLORE
    );
  };

  const handleLogout = async () => {
    setProfileMenuOpen(false);
    setMobileMenuOpen(false);
    await logout();
    navigate(ROUTES.HOME);
  };

  const dashboardHome = getDashboardPathByRole(user?.role);

  if (variant === 'dashboard') {
    return (
      <header className="fixed top-0 left-0 right-0 h-16 bg-surface-container-lowest/90 backdrop-blur-md z-40 flex items-center justify-between px-margin-mobile sm:px-space-lg shadow-[0_1px_8px_rgba(0,0,0,0.04)] border-b border-slate-200/70">
        <div className="flex items-center gap-space-sm sm:gap-space-md min-w-0">
          <button
            type="button"
            onClick={onMenuToggle}
            aria-label="Toggle navigation sidebar"
            className="lg:hidden p-2 rounded-lg text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface transition-colors"
          >
            <Menu className="w-5 h-5" />
          </button>

          <BrandLogo to={dashboardHome} size="md" />

          <div className="h-5 w-px bg-outline-variant/60 mx-space-xs hidden sm:block" />

          <div className="hidden sm:inline-flex items-center gap-1.5 bg-surface-container-low px-3 py-1 rounded-full">
            <ShieldCheck className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
            <span className="font-label-sm text-label-sm text-on-surface font-semibold">
              {ROLE_BADGES[user?.role] || 'Campus Portal'}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-space-sm sm:gap-space-md">
          <form
            onSubmit={handleSearchSubmit}
            className="hidden md:flex items-center bg-surface-container-low px-space-sm py-1.5 rounded-lg w-64 lg:w-72 text-on-surface-variant border border-transparent focus-within:border-primary-container/40 focus-within:bg-surface-container-lowest transition-colors"
          >
            <Search className="w-4 h-4 mr-2 text-outline shrink-0" aria-hidden="true" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Search campus events and venues"
              placeholder="Search events, venues, clubs..."
              className="bg-transparent font-body-sm text-body-sm text-on-surface placeholder:text-outline focus:outline-none w-full"
            />
            <kbd className="font-label-sm text-[10px] bg-surface-container-highest px-1.5 py-0.5 rounded text-on-surface-variant font-medium">
              ⌘K
            </kbd>
          </form>

          <Link
            to={
              user?.role === USER_ROLES.STUDENT
                ? ROUTES.STUDENT_NOTIFICATIONS
                : dashboardHome
            }
            aria-label="Notifications"
            className="relative p-2 rounded-lg text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface transition-colors"
          >
            <Bell className="w-5 h-5" />
            {unreadNotifications > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-error rounded-full ring-2 ring-surface-container-lowest" />
            )}
          </Link>

          <div className="h-5 w-px bg-outline-variant/60 hidden sm:block" />

          <div className="relative" ref={dropdownRef}>
            <button
              type="button"
              onClick={() => setProfileMenuOpen((prev) => !prev)}
              className="flex items-center gap-space-sm pl-1 pr-2 py-1 rounded-lg hover:bg-surface-container-low transition-colors"
              aria-expanded={profileMenuOpen}
            >
              <div className="relative w-8 h-8 rounded-full bg-primary-fixed text-primary font-label-sm font-bold flex items-center justify-center shrink-0">
                {getInitials(user?.name)}
                <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-emerald-500 rounded-full ring-2 ring-surface-container-lowest" />
              </div>
              <div className="hidden sm:flex flex-col text-left">
                <span className="font-label-sm text-label-sm text-on-surface leading-none truncate max-w-[120px]">
                  {user?.name || 'Campus User'}
                </span>
                <span className="font-body-sm text-[11px] text-on-surface-variant leading-tight capitalize">
                  {user?.role || 'Member'}
                </span>
              </div>
              <ChevronDown className="w-4 h-4 text-outline hidden sm:block" />
            </button>

            {profileMenuOpen && (
              <div className="absolute right-0 mt-2 w-56 rounded-xl bg-surface-container-lowest border border-slate-200 shadow-level-3 py-1.5 z-50">
                <div className="px-4 py-2 border-b border-slate-100">
                  <p className="font-label-md text-label-md text-on-surface font-semibold truncate">
                    {user?.name || 'Campus User'}
                  </p>
                  <p className="font-body-sm text-body-sm text-on-surface-variant truncate">
                    {user?.email || 'user@campus.edu'}
                  </p>
                </div>
                <Link
                  to={dashboardHome}
                  onClick={() => setProfileMenuOpen(false)}
                  className="flex items-center gap-2.5 px-4 py-2 font-body-md text-body-md text-on-surface hover:bg-surface-container-low transition-colors"
                >
                  <LayoutDashboard className="w-4 h-4 text-on-surface-variant" />
                  <span>Dashboard</span>
                </Link>
                {user?.role === USER_ROLES.STUDENT && (
                  <Link
                    to={ROUTES.STUDENT_PROFILE}
                    onClick={() => setProfileMenuOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2 font-body-md text-body-md text-on-surface hover:bg-surface-container-low transition-colors"
                  >
                    <UserIcon className="w-4 h-4 text-on-surface-variant" />
                    <span>My Profile</span>
                  </Link>
                )}
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full flex items-center gap-2.5 px-4 py-2 font-body-md text-body-md text-error hover:bg-rose-50 transition-colors text-left"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Sign Out</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </header>
    );
  }

  const publicLinkClass = ({ isActive }) =>
    `font-label-md text-label-md transition-colors ${
      isActive
        ? 'text-primary font-semibold'
        : 'text-on-surface-variant hover:text-on-surface'
    }`;

  return (
    <header className="fixed top-0 left-0 right-0 h-16 bg-surface-container-lowest/90 backdrop-blur-md z-40 shadow-[0_1px_8px_rgba(0,0,0,0.04)] border-b border-slate-200/70">
      <div className="max-w-7xl mx-auto h-full px-margin-mobile sm:px-space-lg flex items-center justify-between gap-space-md">
        <BrandLogo to={ROUTES.HOME} />

        <nav className="hidden md:flex items-center gap-space-xl">
          <NavLink to={ROUTES.HOME} end className={publicLinkClass}>
            Home
          </NavLink>
          <NavLink to={ROUTES.EXPLORE} className={publicLinkClass}>
            Explore Events
          </NavLink>
          <NavLink to={ROUTES.INSTITUTIONAL_LOGIN} className={publicLinkClass}>
            Organizer &amp; Admin
          </NavLink>
        </nav>

        <div className="hidden md:flex items-center gap-space-sm">
          {isAuthenticated ? (
            <Link
              to={dashboardHome}
              className="inline-flex items-center gap-space-xs h-10 px-space-md rounded-lg bg-primary-container hover:bg-primary text-on-primary font-label-md text-label-md shadow-sm transition-colors"
            >
              <LayoutDashboard className="w-4 h-4" />
              <span>Go to Dashboard</span>
            </Link>
          ) : (
            <>
              <Link
                to={ROUTES.STUDENT_LOGIN}
                className="inline-flex items-center justify-center h-10 px-space-md rounded-lg border border-slate-200 bg-surface-container-lowest hover:bg-surface-container-low text-on-surface font-label-md text-label-md transition-colors"
              >
                Student Login
              </Link>
              <Link
                to={ROUTES.STUDENT_SIGNUP}
                className="inline-flex items-center justify-center h-10 px-space-md rounded-lg bg-primary-container hover:bg-primary text-on-primary font-label-md text-label-md shadow-sm transition-colors"
              >
                Get Started
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          aria-label="Toggle navigation menu"
          className="md:hidden p-2 rounded-lg text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface transition-colors"
        >
          {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {mobileMenuOpen && (
        <div className="md:hidden bg-surface-container-lowest border-b border-slate-200 px-margin-mobile py-space-md shadow-level-3">
          <nav className="flex flex-col gap-space-sm">
            <NavLink
              to={ROUTES.HOME}
              end
              onClick={() => setMobileMenuOpen(false)}
              className="px-3 py-2 rounded-lg font-label-md text-on-surface hover:bg-surface-container-low"
            >
              Home
            </NavLink>
            <NavLink
              to={ROUTES.EXPLORE}
              onClick={() => setMobileMenuOpen(false)}
              className="px-3 py-2 rounded-lg font-label-md text-on-surface hover:bg-surface-container-low"
            >
              Explore Events
            </NavLink>
            <NavLink
              to={ROUTES.INSTITUTIONAL_LOGIN}
              onClick={() => setMobileMenuOpen(false)}
              className="px-3 py-2 rounded-lg font-label-md text-on-surface hover:bg-surface-container-low"
            >
              Organizer &amp; Admin Login
            </NavLink>
            <div className="pt-2 border-t border-slate-100 flex flex-col gap-space-xs">
              {isAuthenticated ? (
                <Link
                  to={dashboardHome}
                  onClick={() => setMobileMenuOpen(false)}
                  className="h-10 rounded-lg bg-primary-container text-on-primary font-label-md flex items-center justify-center"
                >
                  Go to Dashboard
                </Link>
              ) : (
                <>
                  <Link
                    to={ROUTES.STUDENT_LOGIN}
                    onClick={() => setMobileMenuOpen(false)}
                    className="h-10 rounded-lg border border-slate-200 text-on-surface font-label-md flex items-center justify-center"
                  >
                    Student Login
                  </Link>
                  <Link
                    to={ROUTES.STUDENT_SIGNUP}
                    onClick={() => setMobileMenuOpen(false)}
                    className="h-10 rounded-lg bg-primary-container text-on-primary font-label-md flex items-center justify-center"
                  >
                    Create Student Account
                  </Link>
                </>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
