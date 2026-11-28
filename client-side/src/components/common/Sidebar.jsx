import {
  BarChart3,
  Bell,
  CalendarPlus,
  CheckSquare,
  Compass,
  CreditCard,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Ticket,
  UserCheck,
  UserCircle,
  Users,
  CalendarDays,
  X,
} from 'lucide-react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/useAuth';
import { ROUTES, USER_ROLES } from '../../utils/constants';

const NAV_BY_ROLE = {
  [USER_ROLES.STUDENT]: [
    {
      section: 'Student Hub',
      items: [
        { label: 'Dashboard', to: ROUTES.STUDENT_DASHBOARD, icon: LayoutDashboard },
        { label: 'Explore Events', to: ROUTES.EXPLORE, icon: Compass },
        { label: 'My Events', to: ROUTES.STUDENT_MY_EVENTS, icon: Ticket },
        { label: 'Notifications', to: ROUTES.STUDENT_NOTIFICATIONS, icon: Bell },
        { label: 'Profile', to: ROUTES.STUDENT_PROFILE, icon: UserCircle },
      ],
    },
  ],
  [USER_ROLES.ORGANIZER]: [
    {
      section: 'Organizer Suite',
      items: [
        { label: 'Dashboard', to: ROUTES.ORGANIZER_DASHBOARD, icon: LayoutDashboard },
        { label: 'My Events', to: ROUTES.ORGANIZER_MANAGE_EVENTS, icon: CalendarDays },
        { label: 'Create Event', to: ROUTES.ORGANIZER_CREATE_EVENT, icon: CalendarPlus },
        { label: 'Participants & Attendance', to: ROUTES.ORGANIZER_PARTICIPANTS, icon: UserCheck },
        { label: 'Reports', to: ROUTES.ORGANIZER_REPORTS, icon: BarChart3 },
      ],
    },
    {
      section: 'Campus Discovery',
      items: [{ label: 'Explore Public Events', to: ROUTES.EXPLORE, icon: Compass }],
    },
  ],
  [USER_ROLES.ADMIN]: [
    {
      section: 'Administration',
      items: [
        { label: 'Admin Dashboard', to: ROUTES.ADMIN_DASHBOARD, icon: LayoutDashboard },
        { label: 'Event Approvals', to: ROUTES.ADMIN_APPROVALS, icon: CheckSquare },
        { label: 'User Management', to: ROUTES.ADMIN_USERS, icon: Users },
        { label: 'Payment Records', to: ROUTES.ADMIN_PAYMENTS, icon: CreditCard },
        { label: 'Reports', to: ROUTES.ADMIN_REPORTS, icon: BarChart3 },
      ],
    },
    {
      section: 'Campus Discovery',
      items: [{ label: 'Explore Public Events', to: ROUTES.EXPLORE, icon: Compass }],
    },
  ],
};

/**
 * Role-aware administrative sidebar matching Stitch dashboards with responsive slide-over drawer.
 */
export default function Sidebar({ isOpen = false, onClose }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const sections = NAV_BY_ROLE[user?.role] || NAV_BY_ROLE[USER_ROLES.STUDENT];

  const handleSignOut = async () => {
    if (onClose) onClose();
    await logout();
    navigate(ROUTES.HOME);
  };

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/40 backdrop-blur-sm lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed left-0 top-16 bottom-0 w-64 bg-surface-container-lowest z-40 flex flex-col justify-between p-space-md overflow-y-auto shadow-[0_1px_8px_rgba(0,0,0,0.04)] border-r border-slate-200/70 transition-transform duration-200 lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex flex-col gap-space-lg">
          <div className="flex items-center justify-between lg:hidden pb-2 border-b border-slate-100">
            <span className="font-label-sm text-label-sm uppercase text-outline font-semibold">
              Navigation
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close sidebar"
              className="p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container-low"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {sections.map((group) => (
            <div key={group.section} className="flex flex-col gap-space-xs">
              <span className="font-label-sm text-label-sm uppercase text-outline px-space-sm font-semibold tracking-wider">
                {group.section}
              </span>
              <nav className="flex flex-col gap-1">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      onClick={onClose}
                      className={({ isActive }) =>
                        `flex items-center gap-space-sm px-space-sm py-2.5 rounded-lg font-label-md text-label-md transition-colors ${
                          isActive
                            ? 'bg-primary-container text-on-primary font-semibold shadow-sm'
                            : 'text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface'
                        }`
                      }
                    >
                      <Icon className="w-5 h-5 shrink-0" aria-hidden="true" />
                      <span className="truncate">{item.label}</span>
                    </NavLink>
                  );
                })}
              </nav>
            </div>
          ))}
        </div>

        <div className="flex flex-col gap-space-sm pt-space-md">
          <div className="bg-surface-container-low rounded-xl p-space-sm flex flex-col gap-space-xs">
            <div className="flex items-center gap-space-sm">
              <Megaphone className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
              <span className="font-label-md text-label-md text-on-surface font-semibold">
                Campus Events
              </span>
            </div>
            <p className="font-body-sm text-body-sm text-on-surface-variant leading-snug">
              Stay updated with verified event schedules and registrations.
            </p>
          </div>

          <button
            type="button"
            onClick={handleSignOut}
            className="flex items-center gap-space-sm px-space-sm py-2.5 rounded-lg font-label-md text-label-md text-error hover:bg-rose-50 transition-colors w-full text-left"
          >
            <LogOut className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span>Logout</span>
          </button>
        </div>
      </aside>
    </>
  );
}
