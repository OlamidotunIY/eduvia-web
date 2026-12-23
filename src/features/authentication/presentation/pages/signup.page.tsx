import { ArrowRight } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { APP_ROUTES } from "@/shared/constant/routes.constants";
import { FieldSeparator } from "@/shared/ui/field";
import { Logo } from "@/shared/ui/logo";
import {
  consumePreferredOnboardingRole,
  saveAuthFlowMode,
  saveAuthReturnTo,
  savePreferredOnboardingRole,
} from "../../application";
import { GoogleAuthSection } from "../components/google-auth-section";
import {
  PendingInviteBanner,
  type ResolvedInviteContext,
} from "../components/pending-invite-banner";
import { SignupBenefitsPanel } from "../components/signup-benefits-panel";
import { SignupForm } from "../components/signup-form";

export function SignupPage() {
  const [searchParams] = useSearchParams();
  const [inviteContext, setInviteContext] =
    useState<ResolvedInviteContext | null>(null);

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
    } else {
      consumePreferredOnboardingRole();
    }
  }, [searchParams]);

  return (
    <div className="grid min-h-svh w-full lg:grid-cols-2">
      <SignupBenefitsPanel />

      <div className="flex flex-col bg-background px-6 py-6 sm:px-10 lg:px-14">
        <div className="flex items-center justify-between gap-4">
          <div className="lg:hidden">
            <Logo size="md" />
          </div>
          <p className="ml-auto text-sm text-muted-foreground">
            Already have an account?{" "}
            <Link
              to={
                searchParams.get("returnTo")
                  ? `${APP_ROUTES.LOGIN}?returnTo=${encodeURIComponent(searchParams.get("returnTo")!)}`
                  : APP_ROUTES.LOGIN
              }
              className="inline-flex items-center gap-1 font-medium text-foreground underline underline-offset-4 hover:text-primary"
            >
              <span>Sign in</span>
              <ArrowRight className="size-3.5" />
            </Link>
          </p>
        </div>

        <div className="mx-auto my-auto w-full max-w-[440px] py-8">
          <h1 className="font-heading text-2xl font-semibold tracking-tight text-foreground">
            Sign up for Eduvia
          </h1>

          <div className="mt-4">
            <PendingInviteBanner
              explicitReturnTo={searchParams.get("returnTo")}
              onResolved={setInviteContext}
            />
          </div>

          <div className="mt-4">
            <GoogleAuthSection intent="signup" />
          </div>

          <FieldSeparator className="my-5">or</FieldSeparator>

          <SignupForm inviteContext={inviteContext} />
        </div>
      </div>
    </div>
  );
}
