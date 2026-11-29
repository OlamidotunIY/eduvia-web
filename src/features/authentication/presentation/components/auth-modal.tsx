import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff, LockKeyhole, Mail, UserRound } from "lucide-react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { useLocation, useNavigate } from "react-router-dom";
import { APP_ROUTES } from "@/shared/constant/routes.constants";
import { authStore } from "@/shared/store";
import { Button } from "@/shared/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/shared/ui/field";
import { Input } from "@/shared/ui/input";
import { Separator } from "@/shared/ui/separator";
import {
  refreshCurrentUser,
  resolvePostAuthDestination,
  saveAuthFlowMode,
  saveAuthReturnTo,
  savePreferredOnboardingRole,
  useEmailRegistrationMutation,
  useLoginMutation,
  type AuthFlowMode,
  type PreferredOnboardingRole,
} from "../../application";
import { loginSchema, registrationSchema } from "../schemas";
import { AuthErrorBanner } from "./auth-error-banner";
import { GoogleAuthSection } from "./google-auth-section";

export interface AuthModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultTab?: "login" | "signup";
  title?: string;
  description?: string;
  returnTo?: string | null;
  preferredRole?: PreferredOnboardingRole | null;
  flowMode?: AuthFlowMode;
  onAuthenticated?: () => void;
}

export function AuthModal({
  open,
  onOpenChange,
  defaultTab = "login",
  title,
  description,
  returnTo,
  preferredRole = null,
  flowMode = "default",
  onAuthenticated,
}: AuthModalProps) {
  const [tab, setTab] = useState<"login" | "signup">(defaultTab);
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [showSignupPassword, setShowSignupPassword] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const login = useLoginMutation();
  const registration = useEmailRegistrationMutation();

  const effectiveReturnTo =
    returnTo ?? `${location.pathname}${location.search}`;

  const persistReturnContext = () => {
    saveAuthReturnTo(effectiveReturnTo);
    savePreferredOnboardingRole(preferredRole);
    saveAuthFlowMode(flowMode);
  };

  useEffect(() => {
    if (open) {
      setTab(defaultTab);
      saveAuthReturnTo(effectiveReturnTo);
      savePreferredOnboardingRole(preferredRole);
      saveAuthFlowMode(flowMode);
    }
  }, [open, defaultTab, effectiveReturnTo, preferredRole, flowMode]);

  const loginForm = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const signupForm = useForm({
    resolver: zodResolver(registrationSchema),
    defaultValues: { firstName: "", lastName: "", email: "", password: "" },
  });

  const handleOpenChange = (nextOpen: boolean) => {
    if (nextOpen) {
      setTab(defaultTab);
      persistReturnContext();
    } else {
      login.reset();
      registration.reset();
    }
    onOpenChange(nextOpen);
  };

  const headingTitle =
    title ??
    (tab === "login"
      ? "Sign in to continue"
      : "Create your Eduvia account");

  const headingDesc =
    description ??
    (tab === "login"
      ? "Sign in and we will bring you right back here to continue."
      : "Create an account in seconds and return straight to where you left off.");

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-[560px] w-full p-0 overflow-hidden gap-0">
        <DialogHeader className="p-6 pb-4 border-b border-border/60">
          <DialogTitle className="font-heading text-xl font-bold">
            {headingTitle}
          </DialogTitle>
          <DialogDescription className="text-xs leading-relaxed text-muted-foreground">
            {headingDesc}
          </DialogDescription>

          <div className="mt-3 grid grid-cols-2 rounded-lg bg-muted p-1">
            <button
              type="button"
              onClick={() => setTab("login")}
              className={`rounded-md py-1.5 text-xs font-semibold transition-all ${
                tab === "login"
                  ? "bg-background text-foreground shadow-2xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Sign in
            </button>
            <button
              type="button"
              onClick={() => setTab("signup")}
              className={`rounded-md py-1.5 text-xs font-semibold transition-all ${
                tab === "signup"
                  ? "bg-background text-foreground shadow-2xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Create account
            </button>
          </div>
        </DialogHeader>

        <div className="p-8 min-h-[460px] max-h-[88vh] overflow-y-auto">
          {tab === "login" ? (
            <form
              onSubmit={loginForm.handleSubmit((input) => {
                persistReturnContext();
                login.mutate(input, {
                  onSuccess: async (session) => {
                    authStore.getState().setSession({
                      accessToken: session.props.accessToken,
                      refreshToken: session.props.refreshToken,
                      expiresAt: session.props.accessTokenExpiresAt,
                      refreshExpiresAt: session.props.refreshTokenExpiresAt,
                      sessionId: session.props.sessionId,
                    });
                    const currentUser = await refreshCurrentUser().catch(
                      () => null,
                    );
                    onOpenChange(false);
                    if (onAuthenticated) {
                      onAuthenticated();
                    }
                    const dest = resolvePostAuthDestination(
                      currentUser,
                      effectiveReturnTo,
                    );
                    if (dest !== `${location.pathname}${location.search}`) {
                      navigate(dest, { replace: true });
                    }
                  },
                });
              })}
            >
              <FieldGroup className="gap-4">
                <Field data-invalid={Boolean(loginForm.formState.errors.email)}>
                  <FieldLabel
                    className="text-xs font-semibold uppercase"
                    htmlFor="modal-login-email"
                  >
                    Email address
                  </FieldLabel>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      id="modal-login-email"
                      type="email"
                      autoComplete="email"
                      className="h-10 rounded-lg bg-transparent pr-3 pl-10"
                      {...loginForm.register("email")}
                    />
                  </div>
                  <FieldError errors={[loginForm.formState.errors.email]} />
                </Field>

                <Field
                  data-invalid={Boolean(loginForm.formState.errors.password)}
                >
                  <FieldLabel
                    className="text-xs font-semibold uppercase"
                    htmlFor="modal-login-password"
                  >
                    Password
                  </FieldLabel>
                  <div className="relative">
                    <LockKeyhole className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      id="modal-login-password"
                      type={showLoginPassword ? "text" : "password"}
                      autoComplete="current-password"
                      className="h-10 rounded-lg bg-transparent pr-10 pl-10"
                      {...loginForm.register("password")}
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      className="absolute top-1/2 right-1 -translate-y-1/2 text-muted-foreground"
                      onClick={() => setShowLoginPassword((prev) => !prev)}
                      aria-label={
                        showLoginPassword ? "Hide password" : "Show password"
                      }
                    >
                      {showLoginPassword ? <EyeOff /> : <Eye />}
                    </Button>
                  </div>
                  <FieldError errors={[loginForm.formState.errors.password]} />
                </Field>

                <AuthErrorBanner error={login.error} />

                <Button
                  className="w-full"
                  size="lg"
                  type="submit"
                  disabled={login.isPending}
                >
                  {login.isPending ? "Signing in…" : "Sign in"}
                </Button>

                <div className="flex items-center gap-3 py-0.5">
                  <Separator className="w-auto flex-1" />
                  <span className="shrink-0 text-[11px] font-medium text-muted-foreground uppercase">
                    or
                  </span>
                  <Separator className="w-auto flex-1" />
                </div>

                <div onClickCapture={persistReturnContext}>
                  <GoogleAuthSection intent="login" />
                </div>
              </FieldGroup>
            </form>
          ) : (
            <form
              onSubmit={signupForm.handleSubmit((input) => {
                persistReturnContext();
                registration.mutate(
                  {
                    ...input,
                    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
                  },
                  {
                    onSuccess: (status) => {
                      const search = new URLSearchParams({
                        request: status.registrationRequestId,
                        continuation: status.registrationContinuation,
                        email: input.email,
                      });
                      onOpenChange(false);
                      navigate(
                        `${APP_ROUTES.VERIFY_EMAIL}?${search.toString()}`,
                      );
                    },
                  },
                );
              })}
            >
              <FieldGroup className="gap-4">
                <div className="grid grid-cols-2 gap-3">
                  <Field
                    data-invalid={Boolean(signupForm.formState.errors.firstName)}
                  >
                    <FieldLabel
                      className="text-xs font-semibold uppercase"
                      htmlFor="modal-signup-first"
                    >
                      First name
                    </FieldLabel>
                    <div className="relative">
                      <UserRound className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                      <Input
                        id="modal-signup-first"
                        autoComplete="given-name"
                        className="h-10 rounded-lg bg-transparent pr-3 pl-9"
                        {...signupForm.register("firstName")}
                      />
                    </div>
                    <FieldError
                      errors={[signupForm.formState.errors.firstName]}
                    />
                  </Field>
                  <Field
                    data-invalid={Boolean(signupForm.formState.errors.lastName)}
                  >
                    <FieldLabel
                      className="text-xs font-semibold uppercase"
                      htmlFor="modal-signup-last"
                    >
                      Last name
                    </FieldLabel>
                    <div className="relative">
                      <UserRound className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                      <Input
                        id="modal-signup-last"
                        autoComplete="family-name"
                        className="h-10 rounded-lg bg-transparent pr-3 pl-9"
                        {...signupForm.register("lastName")}
                      />
                    </div>
                    <FieldError
                      errors={[signupForm.formState.errors.lastName]}
                    />
                  </Field>
                </div>

                <Field data-invalid={Boolean(signupForm.formState.errors.email)}>
                  <FieldLabel
                    className="text-xs font-semibold uppercase"
                    htmlFor="modal-signup-email"
                  >
                    Email address
                  </FieldLabel>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      id="modal-signup-email"
                      type="email"
                      autoComplete="email"
                      className="h-10 rounded-lg bg-transparent pr-3 pl-10"
                      {...signupForm.register("email")}
                    />
                  </div>
                  <FieldError errors={[signupForm.formState.errors.email]} />
                </Field>

                <Field
                  data-invalid={Boolean(signupForm.formState.errors.password)}
                >
                  <FieldLabel
                    className="text-xs font-semibold uppercase"
                    htmlFor="modal-signup-password"
                  >
                    Password
                  </FieldLabel>
                  <div className="relative">
                    <LockKeyhole className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      id="modal-signup-password"
                      type={showSignupPassword ? "text" : "password"}
                      autoComplete="new-password"
                      className="h-10 rounded-lg bg-transparent pr-10 pl-10"
                      {...signupForm.register("password")}
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      className="absolute top-1/2 right-1 -translate-y-1/2 text-muted-foreground"
                      onClick={() => setShowSignupPassword((prev) => !prev)}
                      aria-label={
                        showSignupPassword ? "Hide password" : "Show password"
                      }
                    >
                      {showSignupPassword ? <EyeOff /> : <Eye />}
                    </Button>
                  </div>
                  <FieldError errors={[signupForm.formState.errors.password]} />
                </Field>

                <AuthErrorBanner error={registration.error} />

                <Button
                  className="w-full"
                  size="lg"
                  type="submit"
                  disabled={registration.isPending}
                >
                  {registration.isPending
                    ? "Creating account…"
                    : "Create account"}
                </Button>

                <div className="flex items-center gap-3 py-0.5">
                  <Separator className="w-auto flex-1" />
                  <span className="shrink-0 text-[11px] font-medium text-muted-foreground uppercase">
                    or
                  </span>
                  <Separator className="w-auto flex-1" />
                </div>

                <div onClickCapture={persistReturnContext}>
                  <GoogleAuthSection intent="signup" />
                </div>
              </FieldGroup>
            </form>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
