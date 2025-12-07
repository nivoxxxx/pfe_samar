/**
 * Private Route Component
 * Protects routes that require authentication
 * TODO: Enhance with role-based access control
 */

import { Navigate, useLocation } from 'react-router';
import { TOKEN_NAME_IN_STORAGE } from '@/constants/api.constant';
import appConfig from '@/configs/app.config';

interface PrivateRouteProps {
  children: React.ReactNode;
}

export default function PrivateRoute({ children }: PrivateRouteProps) {
  const location = useLocation();
  const token = localStorage.getItem(TOKEN_NAME_IN_STORAGE) || sessionStorage.getItem(TOKEN_NAME_IN_STORAGE);

  if (!token) {
    // Redirect to login with return path
    return <Navigate to={appConfig.unAuthenticatedEntryPath} state={{ from: location }} replace />;
  }

  // TODO: Verify token is still valid
  // TODO: Check user roles for role-based access

  return <>{children}</>;
}

