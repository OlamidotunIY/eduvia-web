import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  Loader2,
  LogIn,
  UserPlus,
  XCircle,
} from "lucide-react";
import {
  refreshCurrentUser,
  saveAuthReturnTo,
} from "@/features/authentication";
import { organizationApi } from "@/features/organization/infrastructure/rest/organization.api";
import { APP_ROUTES } from "@/shared/constant/routes.constants";
import { authStore, sessionStore } from "@/shared/store";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/shared/ui/card";
import { Logo } from "@/shared/ui/logo";
import { Skeleton } from "@/shared/ui/skeleton";
import { toast } from "@/shared/ui/toast";

type OrgInvitePreview = Awaited<ReturnType<typeof organizationApi.getInvitationPreview>>;

export function OrganizationInviteAcceptPage() {
  const { token } = useParams<{ token: string }>();
  const navigate = useNavigate();
  const location = useLocation();

  const isAuthenticated = authStore((s) => s.isAuthenticated());
  const currentUser = sessionStore((s) => s.currentUser?.user);

  const [preview, setPreview] = useState<OrgInvitePreview | null>(null);
  const [loadingPreview, setLoadingPreview] = useState(true);
  const [previewError, setPreviewError] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [declining, setDeclining] = useState(false);
  const [accepted, setAccepted] = useState(false);
  const [declined, setDeclined] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const returnTo = `${location.pathname}${location.search}`;

  useEffect(() => {
    if (!token) {
      setLoadingPreview(false);
      return;
    }
    let active = true;
    setLoadingPreview(true);
    organizationApi
      .getInvitationPreview(token)
      .then((data) => {
        if (!active) return;
        setPreview(data);
        setPreviewError(null);
        if (data.status === "declined") {
          setDeclined(true);
        }
      })
      .catch((err) => {
        if (!active) return;
        setPreviewError(
          err instanceof Error
            ? err.message
            : "This organization invitation link was not found.",
        );
      })
      .finally(() => {
        if (active) setLoadingPreview(false);
      });
    return () => {
      active = false;
    };
  }, [token]);

  const handleAuthRedirect = (targetPath: string) => {
    saveAuthReturnTo(returnTo);
    const params = new URLSearchParams({ returnTo });
    if (preview?.role) {
      params.set(
        "role",
        preview.role.toLowerCase() === "parent" ? "parent" : "teacher",
      );
    }
    navigate(`${targetPath}?${params.toString()}`);
  };

  const handleAccept = async () => {
    if (!token || submitting) return;
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const result = await organizationApi.acceptInvitation(token);
      if (result?.orgId) {
        await organizationApi.switchOrganization(result.orgId).catch(() => undefined);
      }
      await refreshCurrentUser();
      setAccepted(true);
      toast.add({
        title: "Invitation accepted",
        description: "You have joined the organization workspace.",
        type: "success",
      });
      navigate(APP_ROUTES.COMMAND_CENTER, { replace: true });
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : "Unable to accept this invitation. It may have expired or already been used.";
      setErrorMsg(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDecline = async () => {
    if (!token || declining) return;
    setDeclining(true);
    setErrorMsg(null);
    try {
      await organizationApi.declineInvitation(token);
      setDeclined(true);
      toast.add({
        title: "Invitation declined",
        description: "You have declined this organization invitation.",
        type: "info",
      });
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Could not decline this invitation.",
      );
    } finally {
      setDeclining(false);
    }
  };

  const unavailableStatus =
    preview && preview.status !== "pending" && !accepted && !declined
      ? preview.status
      : null;

  return (
    <div className="flex min-h-svh w-full flex-col items-center justify-center bg-background px-4 py-10">
      <div className="mb-6">
        <Logo size="lg" />
      </div>

      <Card className="w-full max-w-md border-border/80">
        <CardHeader className="text-center">
          <div className="mx-auto mb-3 flex size-12 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 overflow-hidden">
            {preview?.organization.logoUrl ? (
              <img
                src={preview.organization.logoUrl}
                alt={preview.organization.name}
                className="size-full object-cover"
              />
            ) : (
              <Building2 className="size-6" />
            )}
          </div>
          <CardTitle className="text-xl">
            {preview?.organization.name ?? "Organization Invitation"}
          </CardTitle>
          <CardDescription>
            {preview?.inviterName
              ? `${preview.inviterName} invited you to join ${preview.organization.name} as ${preview.role}.`
              : "Accept this invitation to join the academy workspace on Eduvia."}
          </CardDescription>
        </CardHeader>

        <CardContent className="flex flex-col gap-4">
          {!token || previewError ? (
            <div className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
              <AlertTriangle className="size-4 shrink-0 mt-0.5" />
              <span>{previewError ?? "Invalid or missing invitation token."}</span>
            </div>
          ) : loadingPreview ? (
            <div className="space-y-3 py-2">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : accepted ? (
            <div className="flex flex-col items-center gap-2 py-2 text-center">
              <CheckCircle2 className="size-8 text-emerald-500" />
              <p className="text-sm font-medium text-foreground">
                Invitation accepted! Redirecting to your workspace…
              </p>
            </div>
          ) : declined ? (
            <div className="flex flex-col items-center gap-3 py-2 text-center">
              <XCircle className="size-8 text-orange-500" />
              <div className="space-y-1">
                <p className="text-sm font-semibold text-foreground">
                  Invitation Declined
                </p>
                <p className="text-xs text-muted-foreground">
                  You turned down this invitation from{" "}
                  {preview?.organization.name ?? "the organization"}. Ask an admin
                  to resend if you change your mind.
                </p>
              </div>
              <Link to={APP_ROUTES.HOME}>
                <Button variant="outline" size="sm">
                  Return to Eduvia home
                </Button>
              </Link>
            </div>
          ) : unavailableStatus ? (
            <div className="flex flex-col items-center gap-3 py-2 text-center">
              <AlertTriangle className="size-8 text-amber-500" />
              <p className="text-sm text-muted-foreground">
                This invitation is{" "}
                <span className="font-semibold text-foreground">
                  {unavailableStatus}
                </span>{" "}
                and can no longer be accepted.
              </p>
              <Link to={APP_ROUTES.HOME}>
                <Button variant="outline" size="sm">
                  Return to Eduvia home
                </Button>
              </Link>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {preview ? (
                <div className="rounded-lg border border-border/70 bg-muted/30 p-3 text-xs space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Invited role</span>
                    <Badge variant="secondary">{preview.role}</Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Invited email</span>
                    <span className="font-mono text-foreground">
                      {preview.inviteeEmailMasked}
                    </span>
                  </div>
                  {preview.subjects.length > 0 ? (
                    <div className="pt-1 flex flex-wrap gap-1">
                      {preview.subjects.map((subject) => (
                        <Badge key={subject} variant="outline" className="text-[10px]">
                          {subject}
                        </Badge>
                      ))}
                    </div>
                  ) : null}
                </div>
              ) : null}

              {!isAuthenticated ? (
                <>
                  <p className="text-center text-sm text-muted-foreground">
                    Sign in with your invited email address, or create a new Eduvia
                    account first.
                  </p>
                  <Button
                    type="button"
                    onClick={() =>
                      handleAuthRedirect(
                        preview?.accountExists
                          ? APP_ROUTES.LOGIN
                          : APP_ROUTES.SIGNUP,
                      )
                    }
                    className="w-full gap-2"
                  >
                    {preview?.accountExists ? (
                      <>
                        <LogIn className="size-4" />
                        Sign in to accept
                      </>
                    ) : (
                      <>
                        <UserPlus className="size-4" />
                        Create an account
                      </>
                    )}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() =>
                      handleAuthRedirect(
                        preview?.accountExists
                          ? APP_ROUTES.SIGNUP
                          : APP_ROUTES.LOGIN,
                      )
                    }
                    className="w-full gap-2"
                  >
                    {preview?.accountExists
                      ? "Need an account? Sign up"
                      : "Already have an account? Sign in"}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    disabled={declining}
                    onClick={handleDecline}
                    className="w-full text-destructive hover:text-destructive"
                  >
                    {declining ? "Declining…" : "Decline invitation"}
                  </Button>
                </>
              ) : (
                <>
                  {currentUser?.email ? (
                    <div className="rounded-lg border border-border/70 bg-muted/40 px-3 py-2 text-center text-xs text-muted-foreground">
                      Signed in as{" "}
                      <span className="font-medium text-foreground">
                        {currentUser.email}
                      </span>
                    </div>
                  ) : null}

                  {errorMsg ? (
                    <div className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive">
                      <AlertTriangle className="size-4 shrink-0 mt-0.5" />
                      <span>{errorMsg}</span>
                    </div>
                  ) : null}

                  <Button
                    type="button"
                    onClick={handleAccept}
                    disabled={submitting || declining}
                    className="w-full gap-2 bg-emerald-600 hover:bg-emerald-700 text-white"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="size-4 animate-spin" />
                        Accepting invitation…
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="size-4" />
                        Accept invitation &amp; join
                      </>
                    )}
                  </Button>

                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleDecline}
                    disabled={submitting || declining}
                    className="w-full gap-2 text-destructive border-destructive/30 hover:bg-destructive/10"
                  >
                    <XCircle className="size-4" />
                    {declining ? "Declining…" : "Decline invitation"}
                  </Button>

                  <Link
                    to={APP_ROUTES.HOME}
                    className="text-center text-xs text-muted-foreground hover:underline"
                  >
                    Return to Eduvia home
                  </Link>
                </>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
