import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Button } from "@/shared/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/shared/ui/card";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/shared/ui/field";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/shared/ui/input-otp";
import { Logo } from "@/shared/ui/logo";
import { refreshAuthSession } from "@/shared/api";
import { APP_ROUTES, parentInviteRoute } from "@/shared/constant/routes.constants";
import { isOnboardingComplete } from "@/shared/domain";
import { onboardingRepository } from "@/features/onboarding/infrastructure";
import { authStore, parentInviteStore } from "@/shared/store";
import {
  consumePreferredOnboardingRole,
  refreshCurrentUser,
  resolvePostAuthDestination,
  useRegistrationStatusQuery,
  useVerifyEmailMutation,
} from "../../application";
import { AuthErrorBanner } from "../components";
import { verifyEmailSchema } from "../schemas";

export function VerifyEmailPage() {
  const [search] = useSearchParams();
  const navigate = useNavigate();
  const request = search.get("request");
  const continuation = search.get("continuation");
  const email = search.get("email");
  const registration = useRegistrationStatusQuery(request, continuation);
  const verify = useVerifyEmailMutation();
  const form = useForm({
    resolver: zodResolver(verifyEmailSchema),
    defaultValues: { code: "" },
  });
  const isReady = registration.data?.nextAction === "verify_email";
  const hasContext = Boolean(request && continuation && email);

  return (
    <div className="flex min-h-svh w-full flex-col items-center justify-center bg-background px-4 py-10">
      <div className="mb-6">
        <Logo size="xl" />
      </div>
      <Card className="w-full max-w-md border-0 shadow-none sm:border sm:shadow-xs">
        <CardHeader>
        <CardTitle className="text-2xl">Verify your email</CardTitle>
        <CardDescription>
          {isReady
            ? `Enter the six-digit code sent to ${email}.`
            : "Creating your account securely."}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {!hasContext && (
          <AuthErrorBanner
            error={
              new Error("This verification link is invalid or has expired.")
            }
          />
        )}
        {hasContext && registration.isAwaitingCompletion && (
          <p className="rounded-md bg-muted px-4 py-3 text-sm text-muted-foreground">
            Creating your profile and preparing your verification code…
          </p>
        )}
        {registration.error && <AuthErrorBanner error={registration.error} />}
        {isReady && email && (
          <form
            className="mt-5"
            onSubmit={form.handleSubmit((input) =>
              verify.mutate(
                { email, code: input.code },
                {
                  onSuccess: async (session) => {
                    authStore
                      .getState()
                      .setSession({
                        accessToken: session.props.accessToken,
                        refreshToken: session.props.refreshToken,
                        expiresAt: session.props.accessTokenExpiresAt,
                        refreshExpiresAt: session.props.refreshTokenExpiresAt,
                        sessionId: session.props.sessionId,
                      });
                    const pendingToken = parentInviteStore.getState().pendingToken;
                    if (pendingToken) {
                      navigate(parentInviteRoute(pendingToken), {
                        replace: true,
                      });
                      return;
                    }

                    const preferredRole = consumePreferredOnboardingRole();
                    const currentUser = await refreshCurrentUser().catch(
                      () => null,
                    );

                    if (
                      currentUser &&
                      !isOnboardingComplete(currentUser) &&
                      (preferredRole === "teacher" || preferredRole === "parent")
                    ) {
                      try {
                        await onboardingRepository.complete({
                          userType: preferredRole,
                          firstName: currentUser.user.firstName,
                          lastName: currentUser.user.lastName,
                          timezone:
                            currentUser.user.timezone ||
                            Intl.DateTimeFormat().resolvedOptions().timeZone,
                        });
                        await refreshAuthSession();
                        const updatedUser = await refreshCurrentUser();
                        navigate(resolvePostAuthDestination(updatedUser), {
                          replace: true,
                        });
                        return;
                      } catch {
                        // Fall back to explicit role selection if automatic completion fails
                      }
                    }

                    navigate(
                      currentUser
                        ? resolvePostAuthDestination(currentUser)
                        : APP_ROUTES.ONBOARDING,
                      { replace: true },
                    );
                  },
                },
              ),
            )}
          >
            <FieldGroup>
              <Field data-invalid={Boolean(form.formState.errors.code)}>
                <FieldLabel>Verification code</FieldLabel>
                <Controller
                  control={form.control}
                  name="code"
                  render={({ field }) => (
                    <InputOTP
                      maxLength={6}
                      value={field.value}
                      onChange={field.onChange}
                      aria-invalid={Boolean(form.formState.errors.code)}
                    >
                      <InputOTPGroup>
                        {Array.from({ length: 6 }, (_, index) => (
                          <InputOTPSlot key={index} index={index} />
                        ))}
                      </InputOTPGroup>
                    </InputOTP>
                  )}
                />
                <FieldError errors={[form.formState.errors.code]} />
              </Field>
              <AuthErrorBanner error={verify.error} />
              <Button
                className="w-full"
                size="lg"
                type="submit"
                disabled={verify.isPending}
              >
                {verify.isPending ? "Verifying…" : "Verify email"}
              </Button>
            </FieldGroup>
          </form>
        )}
        <p className="mt-6 text-center text-sm text-muted-foreground">
          <Link
            className="font-medium text-primary hover:underline"
            to={APP_ROUTES.LOGIN}
          >
            Back to sign in
          </Link>
        </p>
      </CardContent>
      </Card>
    </div>
  );
}
