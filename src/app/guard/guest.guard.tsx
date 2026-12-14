import { useEffect } from "react";
import { Navigate, useLocation, useSearchParams } from "react-router-dom";
import {
  resolvePostAuthDestination,
  useMeQuery,
} from "@/features/authentication";
import { SplashScreen } from "@/shared/composites";
import { APP_ROUTES } from "@/shared/constant/routes.constants";
import { authStore, sessionStore } from "@/shared/store";

export function GuestGuard({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const isInFlightAuthRoute =
    location.pathname === APP_ROUTES.VERIFY_EMAIL ||
    location.pathname === APP_ROUTES.AUTH_CALLBACK ||
    location.pathname === APP_ROUTES.CALLBACK;
  const isHydrated = authStore((state) => state.isHydrated);
  const isSessionHydrated = sessionStore((state) => state.isHydrated);
  const isAuthenticated = authStore((state) => state.isAuthenticated());
  const hasRefreshSession = authStore((state) =>
    Boolean(state.sessionId && state.refreshToken),
  );
  const currentUser = sessionStore((state) => state.currentUser);
  const shouldFetchMe = Boolean(
    isHydrated && isSessionHydrated && isAuthenticated && !currentUser,
  );
  const me = useMeQuery(shouldFetchMe);

  useEffect(() => {
    if (me.data) {
      sessionStore.getState().setCurrentUser(me.data);
    }
  }, [me.data]);

  if (!isHydrated || !isSessionHydrated || (!isAuthenticated && hasRefreshSession)) {
    return <SplashScreen />;
  }

  if (isAuthenticated && !isInFlightAuthRoute) {
    if (me.isError) {
      authStore.getState().clear();
      sessionStore.getState().clearCurrentUser();
      return <>{children}</>;
    }
    if (!currentUser) {
      return <SplashScreen />;
    }
    const target = resolvePostAuthDestination(
      currentUser,
      searchParams.get("returnTo"),
    );
    return <Navigate to={target} replace />;
  }

  return <>{children}</>;
}
