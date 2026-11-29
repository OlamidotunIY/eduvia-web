import { useEffect } from "react";
import { Navigate, useSearchParams } from "react-router-dom";
import {
  resolvePostAuthDestination,
  useMeQuery,
} from "@/features/authentication";
import { SplashScreen } from "@/shared/composites";
import { authStore, sessionStore } from "@/shared/store";

export function GuestGuard({ children }: { children: React.ReactNode }) {
  const [searchParams] = useSearchParams();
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

  if (isAuthenticated) {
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
