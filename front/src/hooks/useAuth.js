import { useSelector, useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import {
  selectAuth,
  selectUser,
  selectIsAuthenticated,
  loginThunk,
  logoutThunk,
  clearError,
} from '../store/slices/authSlice';
import { ROLE_PERMISSIONS, ROUTES } from '../constants';

export const useAuth = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const auth     = useSelector(selectAuth);
  const user     = useSelector(selectUser);
  const isAuth   = useSelector(selectIsAuthenticated);

  const login = async (credentials) => {
    const result = await dispatch(loginThunk(credentials));
    if (!result.error) {
      navigate(ROUTES.DASHBOARD);
    }
    return result;
  };

  const logout = async () => {
    await dispatch(logoutThunk());
    navigate(ROUTES.LOGIN);
  };

  const hasPermission = (page) => {
    const role = user?.role;
    return ROLE_PERMISSIONS[role]?.includes(page) ?? false;
  };

  return {
    user,
    isAuthenticated: isAuth,
    loading:  auth.loading,
    error:    auth.error,
    login,
    logout,
    hasPermission,
    clearError: () => dispatch(clearError()),
  };
};
