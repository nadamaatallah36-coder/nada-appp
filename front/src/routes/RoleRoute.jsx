import { Navigate, Outlet } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { selectUser, selectIsAuthenticated } from '../store/slices/authSlice';

const HOME_BY_ROLE = {
  GESTIONNAIRE: '/dashboard/saisie',
  RESP_AUDIT:   '/dashboard/dossiers',
  ADMIN:        '/dashboard',
};

const RoleRoute = ({ allowedRoles = [] }) => {
  const isAuthenticated = useSelector(selectIsAuthenticated);
  const user            = useSelector(selectUser);

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (!allowedRoles.includes(user?.role)) {
    const fallback = HOME_BY_ROLE[user?.role] || '/dashboard/dossiers';
    return <Navigate to={fallback} replace />;
  }

  return <Outlet />;
};

export default RoleRoute;