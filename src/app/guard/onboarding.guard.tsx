import { Navigate, useLocation } from "react-router-dom";
import { resolvePostAuthDestination } from "@/features/authentication";
import { SplashScreen } from "@/shared/composites";
import { APP_ROUTES } from "@/shared/constant/routes.constants";
import { isOnboardingComplete } from "@/shared/domain";
import { sessionStore } from "@/shared/store";

export function OnboardingGuard({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const currentUser = sessionStore((state) => state.currentUser);
  if (!currentUser) return <SplashScreen />;

  const isCreateOrganizationRoute =
    location.pathname === APP_ROUTES.ONBOARDING_CREATE_ORGANIZATION;
  const isOrganizationRoute =
    location.pathname.startsWith(APP_ROUTES.ONBOARDING_ORGANIZATION) ||
    location.pathname === APP_ROUTES.ONBOARDING_MARKETPLACE;

  if (!isOnboardingComplete(currentUser)) {
    return location.pathname === APP_ROUTES.ONBOARDING ? (
      <>{children}</>
    ) : (
      <Navigate to={APP_ROUTES.ONBOARDING} replace />
    );
  }

  // Teachers (with or without an org) can intentionally enter Create Organization from Marketplace / Landing CTAs
  if (
    currentUser.user.userType === "teacher" &&
    (isCreateOrganizationRoute || (!currentUser.activeOrganization && isOrganizationRoute))
  ) {
    return <>{children}</>;
  }

  return <Navigate to={resolvePostAuthDestination(currentUser)} replace />;
}
