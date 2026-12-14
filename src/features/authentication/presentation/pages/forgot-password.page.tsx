import { useForm } from "@tanstack/react-form";
import { CheckCircle2, Loader2 } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { APP_ROUTES } from "@/shared/constant/routes.constants";
import { extractErrorMessage } from "@/shared/lib/errors";
import { Button } from "@/shared/ui/button";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/shared/ui/field";
import { Input } from "@/shared/ui/input";
import { Logo } from "@/shared/ui/logo";
import {
  useChangePasswordMutation,
  useRequestPasswordResetMutation,
} from "../../application";
import { AuthErrorBanner } from "../components/auth-error-banner";
import {
  forgotPasswordSchema,
  resetPasswordSchema,
} from "../schemas/auth.schemas";

export function ForgotPasswordPage() {
  const requestReset = useRequestPasswordResetMutation();
  const changePassword = useChangePasswordMutation();
  const [step, setStep] = useState<"request" | "confirm" | "done">("request");
  const [targetEmail, setTargetEmail] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const requestForm = useForm({
    defaultValues: { email: "" },
    validators: { onSubmit: forgotPasswordSchema },
    onSubmit: async ({ value }) => {
      setErrorMessage(null);
      const email = value.email.trim();
      try {
        await requestReset.mutateAsync(email);
        setTargetEmail(email);
        setStep("confirm");
      } catch (error) {
        setErrorMessage(
          extractErrorMessage(
            error,
            "Unable to send reset code. Please try again.",
          ),
        );
      }
    },
  });

  const confirmForm = useForm({
    defaultValues: {
      email: targetEmail,
      code: "",
      newPassword: "",
    },
    validators: { onSubmit: resetPasswordSchema },
    onSubmit: async ({ value }) => {
      setErrorMessage(null);
      try {
        await changePassword.mutateAsync({
          email: (targetEmail || value.email).trim(),
          code: value.code.trim(),
          newPassword: value.newPassword,
        });
        setStep("done");
      } catch (error) {
        setErrorMessage(
          extractErrorMessage(
            error,
            "Unable to reset password. Check your code and try again.",
          ),
        );
      }
    },
  });

  return (
    <div className="flex min-h-svh w-full flex-col items-center justify-center bg-background px-4 py-10">
      <div className="flex w-full max-w-[380px] flex-col items-center">
        <Logo size="xl" />
        <h1 className="mt-4 text-center font-heading text-2xl font-semibold tracking-tight text-foreground">
          Reset your password
        </h1>

        <div className="mt-6 w-full rounded-xl border border-border bg-card p-6 shadow-xs">
          {step === "done" ? (
            <div className="space-y-4 text-center">
              <div className="mx-auto flex size-10 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600">
                <CheckCircle2 className="size-5" />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-semibold text-foreground">
                  Password updated
                </p>
                <p className="text-xs text-muted-foreground">
                  You can now sign in with your new password.
                </p>
              </div>
              <Button
                className="w-full"
                render={<Link to={APP_ROUTES.LOGIN}>Return to sign in</Link>}
              />
            </div>
          ) : step === "request" ? (
            <form
              onSubmit={(event) => {
                event.preventDefault();
                event.stopPropagation();
                void requestForm.handleSubmit();
              }}
              noValidate
            >
              <FieldGroup className="gap-4">
                <p className="text-xs leading-relaxed text-muted-foreground">
                  Enter the email address associated with your Eduvia account and
                  we will send a 6-digit password reset code.
                </p>
                <AuthErrorBanner error={errorMessage ? new Error(errorMessage) : null} />
                <requestForm.Field name="email">
                  {(field) => {
                    const isInvalid =
                      field.state.meta.isTouched &&
                      field.state.meta.errors.length > 0;
                    return (
                      <Field data-invalid={isInvalid}>
                        <FieldLabel htmlFor="reset-email">
                          Email address
                        </FieldLabel>
                        <Input
                          id="reset-email"
                          name={field.name}
                          type="email"
                          autoComplete="email"
                          placeholder="name@example.com"
                          value={field.state.value}
                          onBlur={field.handleBlur}
                          onChange={(event) =>
                            field.handleChange(event.target.value)
                          }
                          aria-invalid={isInvalid}
                        />
                        <FieldError errors={field.state.meta.errors} />
                      </Field>
                    );
                  }}
                </requestForm.Field>
                <Button
                  type="submit"
                  className="w-full font-semibold"
                  disabled={requestReset.isPending}
                >
                  {requestReset.isPending ? (
                    <>
                      <Loader2 className="size-4 animate-spin" />
                      Sending code...
                    </>
                  ) : (
                    "Send reset code"
                  )}
                </Button>
              </FieldGroup>
            </form>
          ) : (
            <form
              onSubmit={(event) => {
                event.preventDefault();
                event.stopPropagation();
                confirmForm.setFieldValue("email", targetEmail);
                void confirmForm.handleSubmit();
              }}
              noValidate
            >
              <FieldGroup className="gap-4">
                <p className="text-xs leading-relaxed text-muted-foreground">
                  Enter the 6-digit code sent to{" "}
                  <span className="font-medium text-foreground">
                    {targetEmail}
                  </span>{" "}
                  and choose a new password.
                </p>
                <AuthErrorBanner error={errorMessage ? new Error(errorMessage) : null} />
                <confirmForm.Field name="code">
                  {(field) => {
                    const isInvalid =
                      field.state.meta.isTouched &&
                      field.state.meta.errors.length > 0;
                    return (
                      <Field data-invalid={isInvalid}>
                        <FieldLabel htmlFor="reset-code">
                          Verification code
                        </FieldLabel>
                        <Input
                          id="reset-code"
                          name={field.name}
                          inputMode="numeric"
                          maxLength={6}
                          placeholder="123456"
                          value={field.state.value}
                          onBlur={field.handleBlur}
                          onChange={(event) =>
                            field.handleChange(event.target.value)
                          }
                          aria-invalid={isInvalid}
                        />
                        <FieldError errors={field.state.meta.errors} />
                      </Field>
                    );
                  }}
                </confirmForm.Field>
                <confirmForm.Field name="newPassword">
                  {(field) => {
                    const isInvalid =
                      field.state.meta.isTouched &&
                      field.state.meta.errors.length > 0;
                    return (
                      <Field data-invalid={isInvalid}>
                        <FieldLabel htmlFor="reset-new-password">
                          New password
                        </FieldLabel>
                        <Input
                          id="reset-new-password"
                          name={field.name}
                          type="password"
                          autoComplete="new-password"
                          placeholder="Minimum 8 characters"
                          value={field.state.value}
                          onBlur={field.handleBlur}
                          onChange={(event) =>
                            field.handleChange(event.target.value)
                          }
                          aria-invalid={isInvalid}
                        />
                        <FieldError errors={field.state.meta.errors} />
                      </Field>
                    );
                  }}
                </confirmForm.Field>
                <Button
                  type="submit"
                  className="w-full font-semibold"
                  disabled={changePassword.isPending}
                >
                  {changePassword.isPending ? (
                    <>
                      <Loader2 className="size-4 animate-spin" />
                      Updating password...
                    </>
                  ) : (
                    "Update password"
                  )}
                </Button>
              </FieldGroup>
            </form>
          )}
        </div>

        <p className="mt-4 text-center text-sm text-muted-foreground">
          <Link
            to={APP_ROUTES.LOGIN}
            className="font-medium text-primary hover:underline"
          >
            Back to sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
