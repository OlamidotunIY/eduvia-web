import { useEffect, useRef } from 'react';
import { APP_ROUTES } from '@/shared/constant/routes.constants';
import { AuthSession } from '@/shared/domain';
import { authStore } from '@/shared/store';
import {
  refreshCurrentUser,
  resolvePostAuthDestination,
} from '../../application';
import {
  startGoogleOneTap,
  stopGoogleOneTap,
} from '../../application/services/google-one-tap.service';
import { authApi } from '../../infrastructure/rest/auth.api';

export function GoogleOneTapPrompt() {
  const isHydrated = authStore((state) => state.isHydrated);
  const isAuthenticated = authStore((state) => state.isAuthenticated());
  const hasRefreshSession = authStore((state) =>
    Boolean(state.sessionId && state.refreshToken),
  );
  const handlingRef = useRef(false);

  const isCallbackRoute =
    typeof window !== 'undefined' &&
    window.location.pathname.startsWith(APP_ROUTES.AUTH_CALLBACK);

  useEffect(() => {
    if (!isHydrated || isAuthenticated || hasRefreshSession || isCallbackRoute) {
      stopGoogleOneTap();
      return;
    }

    let cancelled = false;

    void startGoogleOneTap(async (idToken) => {
      if (cancelled || handlingRef.current) return;
      handlingRef.current = true;
      try {
        const result = (await authApi.authenticateGoogleNative(idToken)) as Record<
          string,
          unknown
        >;

        if (
          result &&
          result.registrationStatus === 'pending' &&
          typeof result.registrationRequestId === 'string' &&
          typeof result.registrationContinuation === 'string'
        ) {
          const search = new URLSearchParams({
            registrationRequestId: result.registrationRequestId,
            registrationContinuation: result.registrationContinuation,
            registrationStatus: 'pending',
          });
          window.location.assign(`${APP_ROUTES.AUTH_CALLBACK}?${search.toString()}`);
          return;
        }

        const session = AuthSession.fromApi(result);
        authStore.getState().setSession({
          accessToken: session.props.accessToken,
          refreshToken: session.props.refreshToken,
          expiresAt: session.props.accessTokenExpiresAt,
          refreshExpiresAt: session.props.refreshTokenExpiresAt,
          sessionId: session.props.sessionId,
        });
        const currentUser = await refreshCurrentUser().catch(() => null);
        window.location.replace(resolvePostAuthDestination(currentUser));
      } catch (error) {
        const message =
          error instanceof Error
            ? error.message
            : 'We could not complete Google sign-in. Please try again.';
        const search = new URLSearchParams({ oauthError: message });
        window.location.assign(`${APP_ROUTES.AUTH_CALLBACK}?${search.toString()}`);
      } finally {
        handlingRef.current = false;
      }
    });

    return () => {
      cancelled = true;
      stopGoogleOneTap();
    };
  }, [hasRefreshSession, isAuthenticated, isCallbackRoute, isHydrated]);

  return null;
}
