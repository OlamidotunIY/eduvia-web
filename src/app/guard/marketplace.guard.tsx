import { useEffect } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useMeQuery } from "@/features/authentication";
import { SplashScreen } from "@/shared/composites";
import { APP_ROUTES } from "@/shared/constant/routes.constants";
import { isOnboardingComplete } from "@/shared/domain";
import { authStore, sessionStore } from "@/shared/store";

/**
 * Protects Marketplace Mode boundaries:
 * - Unauthenticated guests browse public Landing & Marketplace freely.
 * - Authenticated users mid-onboarding finish RoleSelection first.
 * - Students & platform admins are strictly routed to Dashboard Mode (never Marketplace).
 * - Parents & teachers (with or without an org) stay in Marketplace Mode as default.
 */
export function MarketplaceGuard({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const isAuthHydrated = authStore((state) => state.isHydrated);
  const isSessionHydrated = sessionStore((state) => state.isHydrated);
  const isHydrated = isAuthHydrated && isSessionHydrated;

  const isAuthenticated = authStore((state) => state.isAuthenticated());
  const hasRefreshSession = authStore((state) =>
    Boolean(state.sessionId && state.refreshToken),
  );
  const currentUser = sessionStore((state) => state.currentUser);
  const isRestoringSession =
    isHydrated && !isAuthenticated && hasRefreshSession;
  const shouldFetchMe = Boolean(
    isHydrated && isAuthenticated && !isRestoringSession && !currentUser,
  );
  const me = useMeQuery(shouldFetchMe);

  useEffect(() => {
    if (me.data) {
      sessionStore.getState().setCurrentUser(me.data);
    }
  }, [me.data]);

  // Wait until persisted auth + session state finish hydrating before evaluating routes
  if (!isHydrated) {
    return <SplashScreen />;
  }

  // Wait for silent token refresh if access token expired on reload
  if (isRestoringSession) {
    return <SplashScreen />;
  }

  if (isAuthenticated && !currentUser && me.isPending && shouldFetchMe) {
    return <SplashScreen />;
  }

  if (isAuthenticated && currentUser) {
    if (!isOnboardingComplete(currentUser)) {
      return <Navigate to={APP_ROUTES.ONBOARDING} replace />;
    }
    const role = currentUser.user.userType;
    if (role === "student" || role === "admin") {
      return <Navigate to={APP_ROUTES.DASHBOARD} replace />;
    }
    if (
      (role === "parent" || role === "teacher") &&
      location.pathname === APP_ROUTES.HOME
    ) {
      return <Navigate to={APP_ROUTES.MARKETPLACE_SUBJECTS} replace />;
    }
  }

  return <>{children}</>;
}
