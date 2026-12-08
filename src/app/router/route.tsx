import { createBrowserRouter, Navigate, Outlet } from 'react-router-dom';
import { authRoutes } from './routes/auth.routes';
import { marketplaceRoutes } from './routes/marketplace.routes';
import { onboardingRoutes } from './routes/onboarding.routes';
import { workspaceRoutes } from './routes/workspace.routes';
import { ParentInviteAcceptPage } from '@/features/parent-invitations';
import { APP_ROUTES } from '@/shared/constant/routes.constants';

export const router = createBrowserRouter([
  {
    element: <Outlet />,
    children: [
      { path: APP_ROUTES.PARENT_INVITE, element: <ParentInviteAcceptPage /> },
      ...marketplaceRoutes,
      ...authRoutes,
      ...onboardingRoutes,
      ...workspaceRoutes,
      { path: '*', element: <Navigate to={APP_ROUTES.HOME} replace /> },
    ],
  },
]);
