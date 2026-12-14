import { Navigate, type RouteObject } from "react-router-dom";
import { AuthGuard, MarketplaceGuard } from "@/app/guard";
import { MarketplaceLayout } from "@/app/shell/marketplace";
import {
  AcademyDetailPage,
  MarketplaceBrowsePage,
  MyApplicationsPage,
  TeacherProfilePage,
} from "@/features/marketplace";
import { APP_ROUTES } from "@/shared/constant/routes.constants";

export const marketplaceRoutes: RouteObject[] = [
  {
    element: (
      <MarketplaceGuard>
        <MarketplaceLayout />
      </MarketplaceGuard>
    ),
    children: [
      { path: APP_ROUTES.MARKETPLACE_SUBJECTS, element: <MarketplaceBrowsePage /> },
      {
        path: `${APP_ROUTES.MARKETPLACE_SUBJECTS}/:categorySlug`,
        element: <MarketplaceBrowsePage />,
      },
      {
        path: `${APP_ROUTES.MARKETPLACE_SUBJECTS}/:categorySlug/:subjectSlug`,
        element: <MarketplaceBrowsePage />,
      },
      {
        path: `${APP_ROUTES.ACADEMY_DETAIL}/:slug`,
        element: <AcademyDetailPage />,
      },
      {
        path: `${APP_ROUTES.TEACHER_PROFILE}/:userId`,
        element: <TeacherProfilePage />,
      },
      {
        path: APP_ROUTES.MY_APPLICATIONS,
        element: (
          <AuthGuard>
            <MyApplicationsPage />
          </AuthGuard>
        ),
      },
      {
        path: APP_ROUTES.ONBOARDING_MARKETPLACE,
        element: <Navigate to={APP_ROUTES.MARKETPLACE_SUBJECTS} replace />,
      },
    ],
  },
];
