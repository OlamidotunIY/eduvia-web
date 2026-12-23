import { useEffect, useMemo, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { authStore, globalLoadingStore } from '@/shared/store';
import {
  refreshCurrentUser,
  resolvePostAuthDestination,
  useGoogleExchangeMutation,
  useRegistrationStatusQuery,
} from '../../application';
import { AuthErrorBanner } from '../components';

export function AuthCallbackPage() {
  const [search] = useSearchParams();
  const navigate = useNavigate();
  const exchange = useGoogleExchangeMutation();
  const started = useRef(false);
  const oauthCode = search.get('oauthCode');
  const oauthError = search.get('oauthError');
  const registrationRequestId = search.get('registrationRequestId');
  const registrationContinuation = search.get('registrationContinuation');
  const registration = useRegistrationStatusQuery(
    registrationRequestId,
    registrationContinuation,
  );

  const error = useMemo(
    () =>
      oauthError
        ? new Error(oauthError)
        : !oauthCode && !registrationRequestId
          ? new Error('This sign-in link is invalid or has expired.')
          : registration.data?.nextAction === 'sign_in'
            ? new Error(
                'This Google sign-up link has already been used. Please sign in instead.',
              )
            : (exchange.error ?? registration.error),
    [
      exchange.error,
      oauthCode,
      oauthError,
      registration.data?.nextAction,
      registration.error,
      registrationRequestId,
    ],
  );

  useEffect(() => {
    if (error) {
      globalLoadingStore.getState().hide();
      return;
    }

    if (registrationRequestId && registrationContinuation) {
      globalLoadingStore.getState().show({
        title: registration.isAwaitingCompletion
          ? 'Creating your Eduvia account'
          : 'Finalizing your session',
        subtitle: registration.isAwaitingCompletion
          ? 'Waiting for real-time confirmation from the registration service…'
          : 'Your account is ready. Signing you in now…',
        steps: [
          { label: 'Verified Google account', status: 'done' },
          {
            label: 'Provisioning Eduvia account',
            status: registration.isAwaitingCompletion ? 'active' : 'done',
          },
          {
            label: 'Starting your workspace session',
            status: registration.isAwaitingCompletion ? 'pending' : 'active',
          },
        ],
      });
      return;
    }

    if (oauthCode) {
      globalLoadingStore.getState().show({
        title: 'Completing Google sign-in',
        subtitle: 'Exchanging your one-time authorization code for an Eduvia session…',
        steps: [
          { label: 'Verified Google account', status: 'done' },
          { label: 'Starting your workspace session', status: 'active' },
        ],
      });
    }
  }, [
    error,
    oauthCode,
    registration.isAwaitingCompletion,
    registrationContinuation,
    registrationRequestId,
  ]);

  useEffect(() => {
    return () => {
      globalLoadingStore.getState().hide();
    };
  }, []);

  useEffect(() => {
    if (
      started.current ||
      (registrationRequestId && registrationContinuation) ||
      !oauthCode
    )
      return;
    started.current = true;
    exchange.mutate(oauthCode, {
      onSuccess: async (session) => {
        authStore.getState().setSession({
          accessToken: session.props.accessToken,
          refreshToken: session.props.refreshToken,
          expiresAt: session.props.accessTokenExpiresAt,
          refreshExpiresAt: session.props.refreshTokenExpiresAt,
          sessionId: session.props.sessionId,
        });
        const currentUser = await refreshCurrentUser().catch(() => null);
        globalLoadingStore.getState().hide();
        navigate(resolvePostAuthDestination(currentUser), { replace: true });
      },
    });
  }, [
    exchange,
    navigate,
    oauthCode,
    registrationContinuation,
    registrationRequestId,
  ]);

  useEffect(() => {
    const session = registration.data?.session;
    if (!session || started.current) return;
    started.current = true;
    authStore.getState().setSession({
      accessToken: session.props.accessToken,
      refreshToken: session.props.refreshToken,
      expiresAt: session.props.accessTokenExpiresAt,
      refreshExpiresAt: session.props.refreshTokenExpiresAt,
      sessionId: session.props.sessionId,
    });
    void (async () => {
      const currentUser = await refreshCurrentUser().catch(() => null);
      globalLoadingStore.getState().hide();
      navigate(resolvePostAuthDestination(currentUser), { replace: true });
    })();
  }, [navigate, registration.data?.session]);

  return (
    <section className="flex min-h-svh w-full flex-col items-center justify-center px-4 py-12 text-center">
      <div className="w-full max-w-md space-y-3 bg-transparent">
        <div className="space-y-1.5">
          <h1 className="font-serif text-2xl font-semibold tracking-tight">
            {error ? 'Could not complete sign-in' : 'Completing sign in'}
          </h1>
          <p className="text-sm text-muted-foreground">
            {error
              ? 'Please review the message below and try again.'
              : 'Securely connecting your Google account to Eduvia.'}
          </p>
        </div>
        {error && <AuthErrorBanner error={error} />}
      </div>
    </section>
  );
}
