import { Navigate, Outlet, useLocation } from 'react-router-dom';
import Loader from '../components/common/Loader';
import { useAuth } from '../context/useAuth';
import { getDashboardPathByRole, ROUTES } from './constants';

/**
 * Route guard ensuring user is authenticated and holds an authorized role.
 */
export function ProtectedRoute({ allowedRoles, children }) {
  const { isAuthenticated, user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <Loader fullScreen label="Verifying campus session..." />;
  }

  if (!isAuthenticated) {
    return <Navigate to={ROUTES.STUDENT_LOGIN} state={{ from: location }} replace />;
  }

  if (allowedRoles && allowedRoles.length > 0 && !allowedRoles.includes(user?.role)) {
    return <Navigate to={getDashboardPathByRole(user?.role)} replace />;
  }

  return children || <Outlet />;
}

/**
 * Route guard redirecting authenticated users away from login/signup screens.
 */
export function GuestOnlyRoute({ children }) {
  const { isAuthenticated, user, loading } = useAuth();

  if (loading) {
    return <Loader fullScreen label="Loading workspace..." />;
  }

  if (isAuthenticated) {
    return <Navigate to={getDashboardPathByRole(user?.role)} replace />;
  }

  return children || <Outlet />;
}
