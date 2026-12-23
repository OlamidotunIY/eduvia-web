import { createBrowserRouter, Navigate, Outlet } from 'react-router-dom';
import { authRoutes } from './routes/auth.routes';
import { marketplaceRoutes } from './routes/marketplace.routes';
import { onboardingRoutes } from './routes/onboarding.routes';
import { workspaceRoutes } from './routes/workspace.routes';
import { ParentInviteAcceptPage } from '@/features/parent-invitations';
import { OrganizationInviteAcceptPage } from '@/features/organization';
import { APP_ROUTES } from '@/shared/constant/routes.constants';

export const router = createBrowserRouter([
  {
    element: <Outlet />,
    children: [
      { path: APP_ROUTES.PARENT_INVITE, element: <ParentInviteAcceptPage /> },
      { path: APP_ROUTES.ORGANIZATION_INVITE, element: <OrganizationInviteAcceptPage /> },
      ...marketplaceRoutes,
      ...authRoutes,
      ...onboardingRoutes,
      ...workspaceRoutes,
      { path: '*', element: <Navigate to={APP_ROUTES.HOME} replace /> },
    ],
  },
]);
