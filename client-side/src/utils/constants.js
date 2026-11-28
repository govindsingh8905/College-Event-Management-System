/**
 * Shared domain constants aligned with PRD.md and Mongoose schemas.
 */

export const STORAGE_KEYS = {
  TOKEN: 'campusconnect_token',
  USER: 'campusconnect_user',
};

export const USER_ROLES = {
  STUDENT: 'student',
  ORGANIZER: 'organizer',
  ADMIN: 'admin',
};

export const EVENT_CATEGORIES = [
  'Technical',
  'Cultural',
  'Sports',
  'Academic',
  'Workshop',
  'Seminar',
  'Other',
];

export const EVENT_STATUS = {
  PENDING: 'pending',
  PUBLISHED: 'published',
  REJECTED: 'rejected',
  CANCELLED: 'cancelled',
  COMPLETED: 'completed',
};

export const PAYMENT_STATUS = {
  FREE: 'free',
  PENDING: 'pending',
  SUCCESSFUL: 'successful',
  FAILED: 'failed',
};

export const ATTENDANCE_STATUS = {
  UNMARKED: 'unmarked',
  PRESENT: 'present',
  ABSENT: 'absent',
};

export const ROUTES = {
  HOME: '/',
  EXPLORE: '/events',
  EVENT_DETAILS: '/events/:id',
  STUDENT_LOGIN: '/login',
  STUDENT_SIGNUP: '/signup',
  INSTITUTIONAL_LOGIN: '/portal-login',

  STUDENT_DASHBOARD: '/student/dashboard',
  STUDENT_MY_EVENTS: '/student/my-events',
  STUDENT_NOTIFICATIONS: '/student/notifications',
  STUDENT_PROFILE: '/student/profile',

  ORGANIZER_DASHBOARD: '/organizer/dashboard',
  ORGANIZER_CREATE_EVENT: '/organizer/create-event',
  ORGANIZER_MANAGE_EVENTS: '/organizer/events',
  ORGANIZER_PARTICIPANTS: '/organizer/participants',
  ORGANIZER_REPORTS: '/organizer/reports',

  ADMIN_DASHBOARD: '/admin/dashboard',
  ADMIN_APPROVALS: '/admin/approvals',
  ADMIN_USERS: '/admin/users',
  ADMIN_PAYMENTS: '/admin/payments',
  ADMIN_REPORTS: '/admin/reports',
};

/**
 * Resolve default dashboard path for a user role.
 * @param {string} role
 * @returns {string}
 */
export function getDashboardPathByRole(role) {
  switch (role) {
    case USER_ROLES.ADMIN:
      return ROUTES.ADMIN_DASHBOARD;
    case USER_ROLES.ORGANIZER:
      return ROUTES.ORGANIZER_DASHBOARD;
    case USER_ROLES.STUDENT:
    default:
      return ROUTES.STUDENT_DASHBOARD;
  }
}
