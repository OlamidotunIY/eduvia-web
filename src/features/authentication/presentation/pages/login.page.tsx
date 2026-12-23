import { useEffect } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { APP_ROUTES } from "@/shared/constant/routes.constants";
import { FieldSeparator } from "@/shared/ui/field";
import { Logo } from "@/shared/ui/logo";
import {
  saveAuthFlowMode,
  saveAuthReturnTo,
  savePreferredOnboardingRole,
} from "../../application";
import { GoogleAuthSection } from "../components/google-auth-section";
import { LoginForm } from "../components/login-form";
import { PendingInviteBanner } from "../components/pending-invite-banner";

export function LoginPage() {
  const [searchParams] = useSearchParams();

  useEffect(() => {
    const returnTo = searchParams.get("returnTo");
    const mode = searchParams.get("mode");
    const role = searchParams.get("role");

    if (returnTo) {
      saveAuthReturnTo(returnTo);
    }
    if (mode === "create_org") {
      saveAuthFlowMode("create_org");
    }
    if (role === "teacher" || role === "parent") {
      savePreferredOnboardingRole(role);
    }
  }, [searchParams]);

  return (
    <div className="flex min-h-svh w-full flex-col items-center justify-center bg-background px-4 py-10">
      <div className="flex w-full max-w-[440px] flex-col items-center">
        <Logo size="xl" />
        <h1 className="mt-4 text-center font-heading text-2xl font-semibold tracking-tight text-foreground">
          Sign in to Eduvia
        </h1>

        <div className="mt-6 w-full">
          <PendingInviteBanner explicitReturnTo={searchParams.get("returnTo")} />
          <LoginForm />

          <FieldSeparator className="my-5">or</FieldSeparator>

          <GoogleAuthSection intent="login" />
        </div>

        <p className="mt-6 text-center text-sm text-muted-foreground">
          New to Eduvia?{" "}
          <Link
            to={
              searchParams.get("returnTo")
                ? `${APP_ROUTES.SIGNUP}?returnTo=${encodeURIComponent(searchParams.get("returnTo")!)}`
                : APP_ROUTES.SIGNUP
            }
            className="font-medium text-primary hover:underline"
          >
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
