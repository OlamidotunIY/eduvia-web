import { Navigate } from 'react-router-dom';
import { APP_ROUTES } from '@/shared/constant/routes.constants';
import { sessionStore } from '@/shared/store';

export function CommandCenterGuard({ children }: { children: React.ReactNode }) {
  const userType = sessionStore((state) => state.currentUser?.user.userType);
  if (userType === 'parent') {
    return <Navigate to={APP_ROUTES.CHILDREN} replace />;
  }
  return <>{children}</>;
}
