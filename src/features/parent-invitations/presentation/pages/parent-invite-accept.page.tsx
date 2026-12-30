import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  CalendarClock,
  Check,
  CheckCircle2,
  CreditCard,
  GraduationCap,
  Loader2,
  LogOut,
  MessageSquareQuote,
  ShieldCheck,
  Sparkles,
  UserPlus,
  Users,
} from "lucide-react";
import { APP_ROUTES } from "@/shared/constant/routes.constants";
import { authStore, parentInviteStore, sessionStore } from "@/shared/store";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/shared/ui/card";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { Skeleton } from "@/shared/ui/skeleton";
import { toast } from "@/shared/ui/toast";
import {
  refreshCurrentUser,
  useEmailRegistrationMutation,
  useLoginMutation,
} from "@/features/authentication";
import {
  useParentChildrenQuery,
  useRegisterChildMutation,
} from "@/features/parent-workspace/application/use-parent-workspace";
import { AddChildDialog } from "@/features/parent-workspace/presentation/components/add-child-dialog";
import { StripePaymentSheet } from "@/features/billing/presentation/components";
import {
  useCompleteParentInvitationMutation,
  useDeclineParentInvitationMutation,
  useParentInvitationCheckoutIntentMutation,
  usePublicParentInvitationQuery,
} from "../../application/use-parent-invitations";
import {
  formatMinorPrice,
  type CompleteParentInvitationResponse,
} from "../../domain/parent-invitation.types";

const GRADE_LEVELS = [
  "Kindergarten",
  "Grade 1",
  "Grade 2",
  "Grade 3",
  "Grade 4",
  "Grade 5",
  "Grade 6",
  "Grade 7 (JSS 1)",
  "Grade 8 (JSS 2)",
  "Grade 9 (JSS 3)",
  "Grade 10 (SSS 1)",
  "Grade 11 (SSS 2)",
  "Grade 12 (SSS 3)",
];

export function ParentInviteAcceptPage() {
  const { token } = useParams<{ token: string }>();
  const navigate = useNavigate();

  const isAuthenticated = authStore((s) => s.isAuthenticated());
  const currentUser = sessionStore((s) => s.currentUser?.user);

  const previewQuery = usePublicParentInvitationQuery(token);
  const preview = previewQuery.data;

  const loginMutation = useLoginMutation();
  const registerMutation = useEmailRegistrationMutation();
  const childrenQuery = useParentChildrenQuery();
  const registerChildMutation = useRegisterChildMutation();
  const checkoutIntentMutation = useParentInvitationCheckoutIntentMutation(
    token ?? "",
  );
  const completeMutation = useCompleteParentInvitationMutation(token ?? "");
  const declineMutation = useDeclineParentInvitationMutation(token ?? "");

  // Persist pending token so post-auth/email-OTP redirects return right here
  useEffect(() => {
    if (token && preview?.status === "pending") {
      parentInviteStore.getState().setPendingToken(token);
    }
  }, [token, preview?.status]);

  // Ensure currentUser is loaded if authenticated
  useEffect(() => {
    if (isAuthenticated && !currentUser) {
      void refreshCurrentUser().catch(() => {});
    }
  }, [isAuthenticated, currentUser]);

  // Step 1: Inline auth state (overrides over preview defaults)
  const [authModeOverride, setAuthModeOverride] = useState<
    "login" | "register" | null
  >(null);
  const [authEmailOverride, setAuthEmailOverride] = useState<string | null>(
    null,
  );
  const [authPassword, setAuthPassword] = useState("");
  const [authFirstNameOverride, setAuthFirstNameOverride] = useState<
    string | null
  >(null);
  const [authLastNameOverride, setAuthLastNameOverride] = useState<
    string | null
  >(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [confirmedEmailMismatch, setConfirmedEmailMismatch] = useState(false);

  // Step 2: Child state
  const [selectedChildIdOverride, setSelectedChildIdOverride] = useState<
    string | null
  >(null);
  const [addChildDialogOpen, setAddChildDialogOpen] = useState(false);
  const [childFirstNameOverride, setChildFirstNameOverride] = useState<
    string | null
  >(null);
  const [childLastNameOverride, setChildLastNameOverride] = useState<
    string | null
  >(null);
  const [childEmail, setChildEmail] = useState("");
  const [childPassword, setChildPassword] = useState("");
  const [childDob, setChildDob] = useState("2014-06-15");
  const [childGrade, setChildGrade] = useState("Grade 6");
  const [childFormError, setChildFormError] = useState<string | null>(null);

  // Step 3: Payment & completion state
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [completedResult, setCompletedResult] =
    useState<CompleteParentInvitationResponse | null>(null);

  const authMode: "login" | "register" =
    authModeOverride ?? (preview?.accountExists ? "login" : "register");
  const authEmail = authEmailOverride ?? preview?.inviteeEmail ?? "";
  const defaultParentParts = (preview?.inviteeName ?? "").trim().split(/\s+/);
  const authFirstName = authFirstNameOverride ?? (defaultParentParts[0] || "");
  const authLastName =
    authLastNameOverride ?? defaultParentParts.slice(1).join(" ");

  const defaultChildParts = (preview?.studentNameHint ?? "")
    .trim()
    .split(/\s+/);
  const childFirstName =
    childFirstNameOverride ?? (defaultChildParts[0] || "");
  const childLastName =
    childLastNameOverride ?? defaultChildParts.slice(1).join(" ");

  const children = isAuthenticated ? (childrenQuery.data ?? []) : [];

  const autoSelectedChildId = (() => {
    if (!isAuthenticated || children.length === 0) return "";
    if (preview?.studentNameHint) {
      const hint = preview.studentNameHint.trim().toLowerCase();
      const matched = children.find((c) =>
        `${c.firstName} ${c.lastName}`.toLowerCase().includes(hint),
      );
      if (matched) return matched.id;
    }
    return children.length === 1 ? children[0].id : "";
  })();

  const selectedChildId = selectedChildIdOverride ?? autoSelectedChildId;

  const hasEmailMismatch = Boolean(
    isAuthenticated &&
      currentUser?.email &&
      preview?.inviteeEmail &&
      currentUser.email.toLowerCase() !== preview.inviteeEmail.toLowerCase(),
  );

  const accountStepDone =
    isAuthenticated && (!hasEmailMismatch || confirmedEmailMismatch);
  const childStepDone = accountStepDone && Boolean(selectedChildId);

  const selectedChild =
    children.find((c) => c.id === selectedChildId) ?? null;

  const handleSwitchAccount = () => {
    if (token) {
      parentInviteStore.getState().setPendingToken(token);
    }
    authStore.getState().clear();
    sessionStore.getState().clearCurrentUser();
    setSelectedChildIdOverride(null);
    setClientSecret(null);
    setConfirmedEmailMismatch(false);
  };

  const handleInlineLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    try {
      const session = await loginMutation.mutateAsync({
        email: authEmail.trim().toLowerCase(),
        password: authPassword,
      });
      authStore.getState().setSession({
        accessToken: session.props.accessToken,
        refreshToken: session.props.refreshToken,
        expiresAt: session.props.accessTokenExpiresAt,
        refreshExpiresAt: session.props.refreshTokenExpiresAt,
        sessionId: session.props.sessionId,
      });
      await refreshCurrentUser();
      void childrenQuery.refetch();
      toast.add({
        title: "Signed in",
        description: "Continuing your enrollment invitation.",
        type: "success",
      });
    } catch (err) {
      setAuthError(
        err instanceof Error
          ? err.message
          : "Invalid email or password. Please try again.",
      );
    }
  };

  const handleInlineRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (!authFirstName.trim() || !authLastName.trim()) {
      setAuthError("Please enter your first and last name.");
      return;
    }
    if (authPassword.length < 8) {
      setAuthError("Password must be at least 8 characters.");
      return;
    }

    try {
      if (token) {
        parentInviteStore.getState().setPendingToken(token);
      }
      const res = await registerMutation.mutateAsync({
        firstName: authFirstName.trim(),
        lastName: authLastName.trim(),
        email: authEmail.trim().toLowerCase(),
        password: authPassword,
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
      });

      const params = new URLSearchParams({
        request: res.registrationRequestId,
        continuation: res.registrationContinuation,
        email: authEmail.trim().toLowerCase(),
      });
      navigate(`${APP_ROUTES.VERIFY_EMAIL}?${params.toString()}`);
    } catch (err) {
      setAuthError(
        err instanceof Error
          ? err.message
          : "Could not create account. If you already have an account, switch to Sign In.",
      );
    }
  };

  const handleInlineRegisterChild = async (e: React.FormEvent) => {
    e.preventDefault();
    setChildFormError(null);
    if (!childFirstName.trim() || !childLastName.trim()) {
      setChildFormError("Please enter your child's first and last name.");
      return;
    }
    if (!childEmail.trim()) {
      setChildFormError("Please enter a login email for your child.");
      return;
    }
    if (childPassword.length < 6) {
      setChildFormError("Child login password must be at least 6 characters.");
      return;
    }

    try {
      const created = await registerChildMutation.mutateAsync({
        firstName: childFirstName.trim(),
        lastName: childLastName.trim(),
        email: childEmail.trim().toLowerCase(),
        password: childPassword,
        dateOfBirth: childDob,
        gradeLevel: childGrade,
      });
      setSelectedChildIdOverride(created.id);
      toast.add({
        title: "Child profile registered",
        description: `${created.firstName} is ready to enroll.`,
        type: "success",
      });
    } catch (err) {
      setChildFormError(
        err instanceof Error
          ? err.message
          : "Could not register child profile.",
      );
    }
  };

  const handleStartCheckout = async () => {
    if (!selectedChildId) return;
    setCheckoutError(null);
    try {
      const intent = await checkoutIntentMutation.mutateAsync(selectedChildId);
      setClientSecret(intent.clientSecret);
    } catch (err) {
      setCheckoutError(
        err instanceof Error
          ? err.message
          : "Could not initialize payment checkout.",
      );
    }
  };

  const handleCompleteEnrollment = async () => {
    if (!selectedChildId) return;
    setCheckoutError(null);
    try {
      const result = await completeMutation.mutateAsync({
        studentId: selectedChildId,
      });
      parentInviteStore.getState().clearPendingToken();
      setCompletedResult(result);
      toast.add({
        title: "Enrollment complete!",
        description: `${selectedChild?.firstName ?? "Your child"} has been enrolled in ${preview?.classroom.name}.`,
        type: "success",
      });
      navigate(APP_ROUTES.CHILDREN, { replace: true });
    } catch (err) {
      setCheckoutError(
        err instanceof Error
          ? err.message
          : "Could not finalize enrollment. Please try again.",
      );
    }
  };

  if (previewQuery.isLoading) {
    return (
      <div className="mx-auto flex min-h-screen max-w-5xl flex-col justify-center gap-6 px-4 py-12">
        <Skeleton className="h-10 w-64" />
        <div className="grid gap-6 lg:grid-cols-5">
          <Skeleton className="h-80 lg:col-span-2" />
          <Skeleton className="h-80 lg:col-span-3" />
        </div>
      </div>
    );
  }

  if (previewQuery.isError || !preview) {
    return (
      <div className="mx-auto flex min-h-screen max-w-lg flex-col items-center justify-center px-4 text-center">
        <div className="mb-4 flex size-14 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
          <AlertTriangle className="size-7" />
        </div>
        <h1 className="text-2xl font-bold tracking-tight font-serif">
          Invitation Link Not Found
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          This enrollment link may have been replaced by a newer link or typed
          incorrectly. Please ask your learning organization to send a fresh
          invitation.
        </p>
        <Button className="mt-6" onClick={() => navigate(APP_ROUTES.LOGIN)}>
          Return to Eduvia
        </Button>
      </div>
    );
  }

  if (
    !completedResult &&
    (preview.status === "expired" ||
      preview.status === "revoked" ||
      preview.status === "declined" ||
      preview.status === "accepted")
  ) {
    const isAccepted = preview.status === "accepted";
    const isDeclined = preview.status === "declined";
    return (
      <div className="mx-auto flex min-h-screen max-w-lg flex-col items-center justify-center px-4 text-center">
        <div
          className={`mb-4 flex size-14 items-center justify-center rounded-2xl ${
            isAccepted
              ? "bg-emerald-500/10 text-emerald-600"
              : isDeclined
                ? "bg-orange-500/10 text-orange-600"
                : "bg-amber-500/10 text-amber-600"
          }`}
        >
          {isAccepted ? (
            <CheckCircle2 className="size-7" />
          ) : (
            <AlertTriangle className="size-7" />
          )}
        </div>
        <h1 className="text-2xl font-bold tracking-tight font-serif">
          {isAccepted
            ? "Invitation Already Accepted"
            : isDeclined
              ? "Invitation Declined"
              : preview.status === "revoked"
                ? "Invitation Revoked"
                : "Invitation Expired"}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {isAccepted
            ? `This direct enrollment offer from ${preview.organization.name} for ${preview.classroom.name} has already been completed.`
            : isDeclined
              ? `You declined this enrollment offer from ${preview.organization.name}. Ask them to resend the invitation if you decide to enroll later.`
              : preview.status === "revoked"
                ? `${preview.organization.name} revoked this enrollment offer. Please contact them if you believe this is a mistake.`
                : `This invitation from ${preview.organization.name} expired on ${new Date(preview.expiresAt).toLocaleDateString()}. Ask them to resend a fresh link.`}
        </p>
        <Button
          className="mt-6"
          onClick={() =>
            navigate(isAuthenticated ? APP_ROUTES.CHILDREN : APP_ROUTES.LOGIN)
          }
        >
          {isAuthenticated ? "Go to My Children" : "Return to Eduvia"}
        </Button>
      </div>
    );
  }

  const priceDisplay = formatMinorPrice(
    preview.offer.priceAmount,
    preview.offer.currency,
    preview.offer.billingInterval,
    preview.offer.pricingMode,
  );

  return (
    <div className="min-h-screen bg-gradient-to-b from-background via-background to-muted/30 px-4 py-8 sm:py-12">
      <div className="mx-auto max-w-5xl space-y-6">
        {/* Top brand bar */}
        <div className="flex items-center justify-between">
          <Link
            to={isAuthenticated ? APP_ROUTES.CHILDREN : APP_ROUTES.LOGIN}
            className="flex items-center gap-2 text-lg font-bold tracking-tight font-serif"
          >
            <Sparkles className="size-5 text-primary" />
            Eduvia
          </Link>
          {isAuthenticated && currentUser && (
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <span>Signed in as {currentUser.email}</span>
              <Button
                size="sm"
                variant="ghost"
                onClick={handleSwitchAccount}
                className="h-7 gap-1 px-2 text-xs"
              >
                <LogOut className="size-3.5" />
                Switch
              </Button>
            </div>
          )}
        </div>

        {/* Celebratory Completion State */}
        {completedResult ? (
          <Card className="mx-auto max-w-xl border-emerald-500/30 shadow-md">
            <CardContent className="flex flex-col items-center py-10 text-center">
              <div className="mb-4 flex size-16 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="size-9" />
              </div>
              <h1 className="text-2xl font-bold font-serif">
                Enrollment Confirmed!
              </h1>
              <p className="mt-2 max-w-md text-sm text-muted-foreground">
                <strong>{selectedChild?.firstName ?? "Your child"}</strong> is
                now officially enrolled in{" "}
                <strong>{preview.classroom.name}</strong> ({preview.subject.name}
                ) with <strong>{preview.organization.name}</strong>.
              </p>

              <div className="mt-6 w-full max-w-sm rounded-xl border border-border bg-muted/30 p-4 text-left text-xs space-y-2">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Schedule</span>
                  <span className="font-medium text-right">
                    {preview.classroom.scheduleSummary}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Tuition</span>
                  <span className="font-semibold text-primary">
                    {priceDisplay}
                  </span>
                </div>
              </div>

              <div className="mt-6 flex gap-3">
                <Button
                  size="lg"
                  onClick={() => navigate(APP_ROUTES.CHILDREN)}
                  className="gap-2"
                >
                  Go to My Children
                  <ArrowRight className="size-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-6 lg:grid-cols-5">
            {/* Left Column: Offer Summary Card */}
            <div className="space-y-4 lg:col-span-2">
              <Card className="border-primary/20 shadow-xs">
                <CardHeader className="pb-3">
                  <div className="flex items-center gap-3">
                    <div className="flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <Building2 className="size-5" />
                    </div>
                    <div>
                      <Badge variant="secondary" className="mb-1 text-[10px]">
                        Direct Enrollment Invite
                      </Badge>
                      <CardTitle className="text-lg font-serif">
                        {preview.organization.name}
                      </CardTitle>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4 text-sm">
                  <div className="rounded-xl border border-border bg-muted/30 p-3.5 space-y-2.5">
                    <div className="flex items-start gap-2.5">
                      <GraduationCap className="mt-0.5 size-4 shrink-0 text-primary" />
                      <div>
                        <p className="font-semibold text-foreground">
                          {preview.classroom.name}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {preview.subject.name} •{" "}
                          {preview.offer.selectedFormat === "one_on_one"
                            ? "1-on-1 Private"
                            : "Group Class"}{" "}
                          • {preview.offer.lessonsPerWeek}x/week
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-2.5">
                      <CalendarClock className="mt-0.5 size-4 shrink-0 text-primary" />
                      <p className="text-xs text-muted-foreground">
                        {preview.classroom.scheduleSummary}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-baseline justify-between rounded-xl border border-primary/25 bg-primary/5 px-4 py-3">
                    <span className="text-xs font-medium text-muted-foreground">
                      Tuition Offer
                    </span>
                    <span className="text-lg font-bold text-primary">
                      {priceDisplay}
                    </span>
                  </div>

                  {preview.offer.personalNote && (
                    <div className="rounded-xl border border-border/70 bg-background p-3.5 text-xs text-muted-foreground">
                      <div className="mb-1 flex items-center gap-1.5 font-medium text-foreground">
                        <MessageSquareQuote className="size-3.5 text-primary" />
                        Note from {preview.organization.name}
                      </div>
                      <p className="leading-relaxed">
                        "{preview.offer.personalNote}"
                      </p>
                    </div>
                  )}

                  <div className="flex items-center justify-between border-t border-border pt-3 text-xs text-muted-foreground">
                    <span>Invited email</span>
                    <span className="font-mono">{preview.inviteeEmail}</span>
                  </div>
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>Offer expires</span>
                    <span>
                      {new Date(preview.expiresAt).toLocaleDateString()}
                    </span>
                  </div>
                  <div className="pt-2 border-t border-border">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={declineMutation.isPending}
                      onClick={async () => {
                        try {
                          await declineMutation.mutateAsync();
                          parentInviteStore.getState().clearPendingToken();
                          toast.add({
                            title: "Invitation declined",
                            description: "You have declined this enrollment invitation.",
                            type: "info",
                          });
                          navigate(
                            isAuthenticated
                              ? APP_ROUTES.CHILDREN
                              : APP_ROUTES.LOGIN,
                            { replace: true },
                          );
                        } catch (err) {
                          toast.add({
                            title: "Could not decline",
                            description:
                              err instanceof Error ? err.message : "Please try again.",
                            type: "error",
                          });
                        }
                      }}
                      className="w-full text-xs text-destructive hover:text-destructive hover:bg-destructive/10"
                    >
                      {declineMutation.isPending ? "Declining…" : "Decline Invitation"}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Right Column: Adaptive 3-Step Funnel */}
            <div className="space-y-4 lg:col-span-3">
              {/* Stepper Header */}
              <div className="grid grid-cols-3 gap-2 rounded-xl border border-border bg-card p-3">
                {[
                  {
                    step: 1,
                    label: "Parent Account",
                    done: accountStepDone,
                    active: !accountStepDone,
                  },
                  {
                    step: 2,
                    label: "Child Profile",
                    done: childStepDone,
                    active: accountStepDone && !childStepDone,
                  },
                  {
                    step: 3,
                    label: preview.offer.isFree ? "Confirm" : "Pay & Enroll",
                    done: Boolean(completedResult),
                    active: childStepDone && !completedResult,
                  },
                ].map((s) => (
                  <div
                    key={s.step}
                    className={`flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium ${
                      s.done
                        ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                        : s.active
                          ? "bg-primary/10 text-primary"
                          : "text-muted-foreground"
                    }`}
                  >
                    <span
                      className={`flex size-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                        s.done
                          ? "bg-emerald-500 text-white"
                          : s.active
                            ? "bg-primary text-primary-foreground"
                            : "bg-muted text-muted-foreground"
                      }`}
                    >
                      {s.done ? <Check className="size-3" /> : s.step}
                    </span>
                    <span className="truncate">{s.label}</span>
                  </div>
                ))}
              </div>

              {/* Email Mismatch Banner (Option A: Switch or Confirm & Continue) */}
              {hasEmailMismatch && !confirmedEmailMismatch && (
                <Card className="border-amber-500/40 bg-amber-500/10">
                  <CardContent className="space-y-3 p-4">
                    <div className="flex items-start gap-2.5">
                      <AlertTriangle className="mt-0.5 size-5 shrink-0 text-amber-600 dark:text-amber-400" />
                      <div className="space-y-1 text-sm">
                        <p className="font-semibold text-foreground">
                          Different email signed in
                        </p>
                        <p className="text-xs text-muted-foreground">
                          This invitation was sent to{" "}
                          <strong>{preview.inviteeEmail}</strong>, but you are
                          currently signed in as{" "}
                          <strong>{currentUser?.email}</strong>. You can switch
                          accounts or confirm to accept with your current
                          account.
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={handleSwitchAccount}
                        className="gap-1.5"
                      >
                        <LogOut className="size-3.5" />
                        Switch Account
                      </Button>
                      <Button
                        size="sm"
                        onClick={() => setConfirmedEmailMismatch(true)}
                      >
                        Continue as {currentUser?.email}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* STEP 1: Inline Sign Up / Sign In (Skipped when already authenticated) */}
              {!isAuthenticated && (
                <Card>
                  <CardHeader>
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <CardTitle className="text-lg">
                          {authMode === "login"
                            ? "Sign in to accept invitation"
                            : "Create your parent account"}
                        </CardTitle>
                        <CardDescription>
                          {authMode === "login"
                            ? "We found an existing Eduvia account for this email."
                            : "Takes less than a minute — we'll return you right back to this enrollment."}
                        </CardDescription>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setAuthError(null);
                          setAuthModeOverride(
                            authMode === "login" ? "register" : "login",
                          );
                        }}
                      >
                        {authMode === "login"
                          ? "New here? Sign Up"
                          : "Have an account? Sign In"}
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent>
                    {authError && (
                      <div className="mb-4 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                        {authError}
                      </div>
                    )}

                    {authMode === "login" ? (
                      <form onSubmit={handleInlineLogin} className="space-y-3.5">
                        <div className="space-y-1.5">
                          <Label>Email Address</Label>
                          <Input
                            type="email"
                            required
                            value={authEmail}
                            onChange={(e) => setAuthEmailOverride(e.target.value)}
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label>Password</Label>
                          <Input
                            type="password"
                            required
                            value={authPassword}
                            onChange={(e) => setAuthPassword(e.target.value)}
                            placeholder="Enter your password"
                          />
                        </div>
                        <Button
                          type="submit"
                          className="w-full"
                          disabled={loginMutation.isPending}
                        >
                          {loginMutation.isPending ? (
                            <Loader2 className="mr-2 size-4 animate-spin" />
                          ) : null}
                          Sign In & Continue
                        </Button>
                      </form>
                    ) : (
                      <form
                        onSubmit={handleInlineRegister}
                        className="space-y-3.5"
                      >
                        <div className="grid grid-cols-2 gap-3">
                          <div className="space-y-1.5">
                            <Label>First Name</Label>
                            <Input
                              required
                              value={authFirstName}
                              onChange={(e) => setAuthFirstNameOverride(e.target.value)}
                              placeholder="First name"
                            />
                          </div>
                          <div className="space-y-1.5">
                            <Label>Last Name</Label>
                            <Input
                              required
                              value={authLastName}
                              onChange={(e) => setAuthLastNameOverride(e.target.value)}
                              placeholder="Last name"
                            />
                          </div>
                        </div>
                        <div className="space-y-1.5">
                          <Label>Email Address</Label>
                          <Input
                            type="email"
                            required
                            value={authEmail}
                            onChange={(e) => setAuthEmailOverride(e.target.value)}
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label>Create Password</Label>
                          <Input
                            type="password"
                            required
                            minLength={8}
                            value={authPassword}
                            onChange={(e) => setAuthPassword(e.target.value)}
                            placeholder="At least 8 characters"
                          />
                        </div>
                        <Button
                          type="submit"
                          className="w-full"
                          disabled={registerMutation.isPending}
                        >
                          {registerMutation.isPending ? (
                            <Loader2 className="mr-2 size-4 animate-spin" />
                          ) : null}
                          Create Parent Account & Continue
                        </Button>
                      </form>
                    )}
                  </CardContent>
                </Card>
              )}

              {/* STEP 2: Child Selection or Inline Registration */}
              {accountStepDone && (
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between gap-2 pb-3">
                    <div>
                      <CardTitle className="flex items-center gap-2 text-base">
                        <Users className="size-4 text-primary" />
                        {children.length === 0
                          ? "Register your child to enroll"
                          : "Choose which child to enroll"}
                      </CardTitle>
                      <CardDescription className="text-xs">
                        {children.length === 0
                          ? "Create a learner profile so your child can attend live lessons and track progress."
                          : "Select an existing child profile or add a new child."}
                      </CardDescription>
                    </div>
                    {children.length > 0 && (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => setAddChildDialogOpen(true)}
                        className="shrink-0 gap-1.5 text-xs"
                      >
                        <UserPlus className="size-3.5" />
                        Register Another Child
                      </Button>
                    )}
                  </CardHeader>
                  <CardContent>
                    {childrenQuery.isLoading ? (
                      <Skeleton className="h-24 w-full" />
                    ) : children.length === 0 ? (
                      <form
                        onSubmit={handleInlineRegisterChild}
                        className="space-y-3"
                      >
                        {childFormError && (
                          <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                            {childFormError}
                          </div>
                        )}
                        <div className="grid grid-cols-2 gap-3">
                          <div className="space-y-1">
                            <Label className="text-xs">Child First Name</Label>
                            <Input
                              required
                              value={childFirstName}
                              onChange={(e) =>
                                setChildFirstNameOverride(e.target.value)
                              }
                              placeholder="e.g., Darasimi"
                            />
                          </div>
                          <div className="space-y-1">
                            <Label className="text-xs">Child Last Name</Label>
                            <Input
                              required
                              value={childLastName}
                              onChange={(e) => setChildLastNameOverride(e.target.value)}
                              placeholder="Last name"
                            />
                          </div>
                        </div>
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          <div className="space-y-1">
                            <Label className="text-xs">Child Login Email</Label>
                            <Input
                              type="email"
                              required
                              value={childEmail}
                              onChange={(e) => setChildEmail(e.target.value)}
                              placeholder="child@example.com"
                            />
                          </div>
                          <div className="space-y-1">
                            <Label className="text-xs">
                              Child Login Password
                            </Label>
                            <Input
                              type="password"
                              required
                              minLength={6}
                              value={childPassword}
                              onChange={(e) => setChildPassword(e.target.value)}
                              placeholder="Min 6 characters"
                            />
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          <div className="space-y-1">
                            <Label className="text-xs">Date of Birth</Label>
                            <Input
                              type="date"
                              required
                              value={childDob}
                              onChange={(e) => setChildDob(e.target.value)}
                            />
                          </div>
                          <div className="space-y-1">
                            <Label className="text-xs">Grade Level</Label>
                            <Select
                              value={childGrade}
                              onValueChange={(v) => setChildGrade(v ?? "Grade 6")}
                            >
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                {GRADE_LEVELS.map((g) => (
                                  <SelectItem key={g} value={g}>
                                    {g}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                        </div>
                        <Button
                          type="submit"
                          className="w-full gap-1.5"
                          disabled={registerChildMutation.isPending}
                        >
                          {registerChildMutation.isPending ? (
                            <Loader2 className="size-4 animate-spin" />
                          ) : (
                            <UserPlus className="size-4" />
                          )}
                          Register Child & Continue
                        </Button>
                      </form>
                    ) : (
                      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                        {children.map((child) => {
                          const active = selectedChildId === child.id;
                          return (
                            <button
                              key={child.id}
                              type="button"
                              onClick={() => {
                                setSelectedChildIdOverride(child.id);
                                setClientSecret(null);
                              }}
                              className={`flex items-center justify-between rounded-xl border p-3 text-left transition-all ${
                                active
                                  ? "border-primary bg-primary/10 ring-1 ring-primary"
                                  : "border-border bg-background hover:bg-muted/40"
                              }`}
                            >
                              <div>
                                <p className="text-sm font-semibold text-foreground">
                                  {child.firstName} {child.lastName}
                                </p>
                                <p className="text-xs text-muted-foreground">
                                  {child.gradeLevel || "Learner"}
                                </p>
                              </div>
                              <div
                                className={`flex size-5 items-center justify-center rounded-full border ${
                                  active
                                    ? "border-primary bg-primary text-primary-foreground"
                                    : "border-muted-foreground/40"
                                }`}
                              >
                                {active && <Check className="size-3" />}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </CardContent>
                </Card>
              )}

              {/* STEP 3: Payment or Free Confirm & Enroll */}
              {childStepDone && (
                <Card className="border-primary/25">
                  <CardHeader className="pb-3">
                    <CardTitle className="flex items-center gap-2 text-base">
                      {preview.offer.isFree ? (
                        <ShieldCheck className="size-4 text-emerald-500" />
                      ) : (
                        <CreditCard className="size-4 text-primary" />
                      )}
                      {preview.offer.isFree
                        ? "Confirm Direct Enrollment"
                        : "Complete Tuition Payment & Enroll"}
                    </CardTitle>
                    <CardDescription className="text-xs">
                      Enrolling{" "}
                      <strong>
                        {selectedChild?.firstName} {selectedChild?.lastName}
                      </strong>{" "}
                      into <strong>{preview.classroom.name}</strong>.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {checkoutError && (
                      <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                        {checkoutError}
                      </div>
                    )}

                    {preview.offer.isFree ? (
                      <Button
                        size="lg"
                        className="w-full gap-2"
                        disabled={completeMutation.isPending}
                        onClick={handleCompleteEnrollment}
                      >
                        {completeMutation.isPending ? (
                          <Loader2 className="size-4 animate-spin" />
                        ) : (
                          <CheckCircle2 className="size-4" />
                        )}
                        Confirm & Enroll {selectedChild?.firstName} ($0 Due)
                      </Button>
                    ) : clientSecret ? (
                      <StripePaymentSheet
                        clientSecret={clientSecret}
                        submitLabel={`Pay ${priceDisplay} & Enroll`}
                        summaryTitle={`${preview.classroom.name} (${preview.subject.name})`}
                        summarySubtitle={`Direct enrollment for ${selectedChild?.firstName ?? "student"}`}
                        amountLabel={priceDisplay}
                        onSuccess={handleCompleteEnrollment}
                        onBack={() => setClientSecret(null)}
                      />
                    ) : (
                      <Button
                        size="lg"
                        className="w-full gap-2"
                        disabled={checkoutIntentMutation.isPending}
                        onClick={handleStartCheckout}
                      >
                        {checkoutIntentMutation.isPending ? (
                          <Loader2 className="size-4 animate-spin" />
                        ) : (
                          <CreditCard className="size-4" />
                        )}
                        Proceed to Payment ({priceDisplay})
                      </Button>
                    )}
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        )}
      </div>

      <AddChildDialog
        open={addChildDialogOpen}
        onOpenChange={setAddChildDialogOpen}
        onRegistered={(child) => {
          setSelectedChildIdOverride(child.id);
          setClientSecret(null);
        }}
      />
    </div>
  );
}
