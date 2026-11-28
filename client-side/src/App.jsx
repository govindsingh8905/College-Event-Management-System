import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import Loader from './components/common/Loader';
import DashboardLayout from './components/layout/DashboardLayout';
import PublicLayout from './components/layout/PublicLayout';
import { ROUTES, USER_ROLES } from './utils/constants';
import { GuestOnlyRoute, ProtectedRoute } from './utils/protectedRoute';

// Lazy-loaded Public Pages
const LandingPage = lazy(() => import('./pages/public/LandingPage'));
const ExploreEventsPage = lazy(() => import('./pages/public/ExploreEventsPage'));
const EventDetailsPage = lazy(() => import('./pages/public/EventDetailsPage'));
const StudentLoginPage = lazy(() => import('./pages/public/StudentLoginPage'));
const StudentSignupPage = lazy(() => import('./pages/public/StudentSignupPage'));
const InstitutionalLoginPage = lazy(() => import('./pages/public/InstitutionalLoginPage'));

// Lazy-loaded Student Pages
const StudentDashboardPage = lazy(() => import('./pages/student/StudentDashboardPage'));
const MyRegistrationsPage = lazy(() => import('./pages/student/MyRegistrationsPage'));
const NotificationsPage = lazy(() => import('./pages/student/NotificationsPage'));
const StudentProfilePage = lazy(() => import('./pages/student/StudentProfilePage'));

// Lazy-loaded Organizer Pages
const OrganizerDashboardPage = lazy(() => import('./pages/organizer/OrganizerDashboardPage'));
const CreateEventPage = lazy(() => import('./pages/organizer/CreateEventPage'));
const ManageEventsPage = lazy(() => import('./pages/organizer/ManageEventsPage'));
const ParticipantsAttendancePage = lazy(() => import('./pages/organizer/ParticipantsAttendancePage'));
const OrganizerReportsPage = lazy(() => import('./pages/organizer/OrganizerReportsPage'));

// Lazy-loaded Admin Pages
const AdminDashboardPage = lazy(() => import('./pages/admin/AdminDashboardPage'));
const EventApprovalsPage = lazy(() => import('./pages/admin/EventApprovalsPage'));
const UserManagementPage = lazy(() => import('./pages/admin/UserManagementPage'));
const PaymentRecordsPage = lazy(() => import('./pages/admin/PaymentRecordsPage'));
const AdminReportsPage = lazy(() => import('./pages/admin/AdminReportsPage'));

function PageSuspense({ children }) {
  return <Suspense fallback={<Loader label="Loading campus portal..." />}>{children}</Suspense>;
}

function App() {
  return (
    <BrowserRouter>
      <PageSuspense>
        <Routes>
          <Route element={<PublicLayout />}>
            <Route path={ROUTES.HOME} element={<LandingPage />} />
            <Route path={ROUTES.EXPLORE} element={<ExploreEventsPage />} />
            <Route path={ROUTES.EVENT_DETAILS} element={<EventDetailsPage />} />
          </Route>

          <Route element={<GuestOnlyRoute />}>
            <Route path={ROUTES.STUDENT_LOGIN} element={<StudentLoginPage />} />
            <Route path={ROUTES.STUDENT_SIGNUP} element={<StudentSignupPage />} />
            <Route path={ROUTES.INSTITUTIONAL_LOGIN} element={<InstitutionalLoginPage />} />
          </Route>

          <Route element={<ProtectedRoute allowedRoles={[USER_ROLES.STUDENT]} />}>
            <Route element={<DashboardLayout />}>
              <Route path={ROUTES.STUDENT_DASHBOARD} element={<StudentDashboardPage />} />
              <Route path={ROUTES.STUDENT_MY_EVENTS} element={<MyRegistrationsPage />} />
              <Route path={ROUTES.STUDENT_NOTIFICATIONS} element={<NotificationsPage />} />
              <Route path={ROUTES.STUDENT_PROFILE} element={<StudentProfilePage />} />
            </Route>
          </Route>

          <Route element={<ProtectedRoute allowedRoles={[USER_ROLES.ORGANIZER]} />}>
            <Route element={<DashboardLayout />}>
              <Route path={ROUTES.ORGANIZER_DASHBOARD} element={<OrganizerDashboardPage />} />
              <Route path={ROUTES.ORGANIZER_CREATE_EVENT} element={<CreateEventPage />} />
              <Route path={ROUTES.ORGANIZER_MANAGE_EVENTS} element={<ManageEventsPage />} />
              <Route
                path={ROUTES.ORGANIZER_PARTICIPANTS}
                element={<ParticipantsAttendancePage />}
              />
              <Route path={ROUTES.ORGANIZER_REPORTS} element={<OrganizerReportsPage />} />
            </Route>
          </Route>

          <Route element={<ProtectedRoute allowedRoles={[USER_ROLES.ADMIN]} />}>
            <Route element={<DashboardLayout />}>
              <Route path={ROUTES.ADMIN_DASHBOARD} element={<AdminDashboardPage />} />
              <Route path={ROUTES.ADMIN_APPROVALS} element={<EventApprovalsPage />} />
              <Route path={ROUTES.ADMIN_USERS} element={<UserManagementPage />} />
              <Route path={ROUTES.ADMIN_PAYMENTS} element={<PaymentRecordsPage />} />
              <Route path={ROUTES.ADMIN_REPORTS} element={<AdminReportsPage />} />
            </Route>
          </Route>

          <Route path="*" element={<Navigate to={ROUTES.HOME} replace />} />
        </Routes>
      </PageSuspense>
    </BrowserRouter>
  );
}

export default App;
