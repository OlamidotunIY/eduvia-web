import { Navigate, useLocation } from "react-router-dom";
import { SplashScreen } from "@/shared/composites";
import { APP_ROUTES } from "@/shared/constant/routes.constants";
import { isOnboardingComplete } from "@/shared/domain";
import { sessionStore } from "@/shared/store";

const PARENT_ACCESSIBLE_IN_WORKSPACE = [
  APP_ROUTES.CHILDREN,
  APP_ROUTES.CHILDREN_PROGRESS,
  APP_ROUTES.CALENDAR,
  APP_ROUTES.BILLING,
  APP_ROUTES.MESSAGES,
  APP_ROUTES.NOTIFICATIONS,
];

export function RoleGuard({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const currentUser = sessionStore((state) => state.currentUser);
  if (!currentUser) return <SplashScreen />;

  if (!isOnboardingComplete(currentUser)) {
    return <Navigate to={APP_ROUTES.ONBOARDING} replace />;
  }

  const userType = currentUser.user.userType;

  // Unaffiliated teachers remain in Marketplace Mode (allowing notifications), never Dashboard Mode
  if (userType === "teacher" && !currentUser.activeOrganization) {
    if (location.pathname === APP_ROUTES.NOTIFICATIONS) {
      return <>{children}</>;
    }
    return <Navigate to={APP_ROUTES.MARKETPLACE_SUBJECTS} replace />;
  }

  // Parents belong exclusively to Marketplace Mode; redirect dashboard-only paths back to Marketplace
  if (userType === "parent") {
    const allowedParentPath = PARENT_ACCESSIBLE_IN_WORKSPACE.some(
      (prefix) =>
        location.pathname === prefix ||
        location.pathname.startsWith(`${prefix}/`),
    );
    if (!allowedParentPath) {
      return <Navigate to={APP_ROUTES.MARKETPLACE_SUBJECTS} replace />;
    }
  }

  return <>{children}</>;
}
