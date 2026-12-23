import { useEffect, useMemo, useState } from "react";
import { Building2, MailCheck } from "lucide-react";
import { organizationApi } from "@/features/organization/infrastructure/rest/organization.api";
import { parentInvitationsApi } from "@/features/parent-invitations/infrastructure/parent-invitations.api";
import { parentInviteStore } from "@/shared/store";
import { Badge } from "@/shared/ui/badge";
import { peekAuthReturnTo } from "../../application/services/auth-redirect.service";

export type PendingInviteKind = "organization" | "parent";
export type ResolvedInviteContext = {
  kind: PendingInviteKind;
  token: string;
  role: "teacher" | "parent";
  orgName: string;
  inviteeEmailMasked?: string;
  inviterName?: string | null;
};

export function parsePendingInviteContext(
  explicitReturnTo?: string | null,
): { kind: PendingInviteKind; token: string } | null {
  const candidates = [
    explicitReturnTo,
    peekAuthReturnTo(),
  ].filter((value): value is string => Boolean(value));

  for (const candidate of candidates) {
    const clean = candidate.split("?")[0]?.split("#")[0] ?? "";
    const orgMatch = /^\/invite\/organization\/([^/]+)$/.exec(clean);
    if (orgMatch?.[1]) {
      return {
        kind: "organization",
        token: decodeURIComponent(orgMatch[1]),
      };
    }
    const parentMatch = /^\/invite\/parent\/([^/]+)$/.exec(clean);
    if (parentMatch?.[1]) {
      return {
        kind: "parent",
        token: decodeURIComponent(parentMatch[1]),
      };
    }
  }

  const storedParentToken = parentInviteStore.getState().pendingToken;
  if (storedParentToken) {
    return { kind: "parent", token: storedParentToken };
  }

  return null;
}

interface PendingInviteBannerProps {
  explicitReturnTo?: string | null;
  onResolved?: (context: ResolvedInviteContext | null) => void;
}

export function PendingInviteBanner({
  explicitReturnTo,
  onResolved,
}: PendingInviteBannerProps) {
  const parsed = useMemo(
    () => parsePendingInviteContext(explicitReturnTo),
    [explicitReturnTo],
  );
  const [resolved, setResolved] = useState<ResolvedInviteContext | null>(null);

  useEffect(() => {
    if (!parsed) {
      setResolved(null);
      onResolved?.(null);
      return;
    }

    let active = true;

    const load = async () => {
      try {
        if (parsed.kind === "organization") {
          const preview = await organizationApi.getInvitationPreview(
            parsed.token,
          );
          if (!active) return;
          const next: ResolvedInviteContext = {
            kind: "organization",
            token: parsed.token,
            role: preview.role.toLowerCase() === "parent" ? "parent" : "teacher",
            orgName: preview.organization.name,
            inviteeEmailMasked: preview.inviteeEmailMasked,
            inviterName: preview.inviterName,
          };
          setResolved(next);
          onResolved?.(next);
        } else {
          const preview = await parentInvitationsApi.getPublicPreview(
            parsed.token,
          );
          if (!active) return;
          const next: ResolvedInviteContext = {
            kind: "parent",
            token: parsed.token,
            role: "parent",
            orgName: preview.organization.name,
            inviteeEmailMasked: preview.inviteeEmailMasked,
          };
          setResolved(next);
          onResolved?.(next);
        }
      } catch {
        if (!active) return;
        setResolved(null);
        onResolved?.(null);
      }
    };

    void load();
    return () => {
      active = false;
    };
  }, [parsed, onResolved]);

  if (!parsed) return null;

  const roleLabel = resolved?.role === "parent" ? "Parent" : "Teacher";

  return (
    <div className="mb-4 w-full rounded-xl border border-primary/25 bg-primary/5 p-3.5 text-left">
      <div className="flex items-start gap-3">
        <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-primary">
          {resolved ? (
            <Building2 className="size-4" />
          ) : (
            <MailCheck className="size-4" />
          )}
        </div>
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="secondary" className="text-[11px]">
              {parsed.kind === "parent" ? "Enrollment Invite" : "Academy Invite"}
            </Badge>
            {resolved && (
              <Badge variant="outline" className="text-[11px]">
                {roleLabel}
              </Badge>
            )}
          </div>
          <p className="text-sm font-medium text-foreground">
            {resolved
              ? `You're invited to join ${resolved.orgName} as ${roleLabel}`
              : "Invitation context active"}
          </p>
          <p className="text-xs text-muted-foreground">
            {resolved
              ? [
                  resolved.inviteeEmailMasked
                    ? `Sent to ${resolved.inviteeEmailMasked}`
                    : null,
                  resolved.inviterName
                    ? `Invited by ${resolved.inviterName}`
                    : null,
                ]
                  .filter(Boolean)
                  .join(" · ") ||
                "Complete sign-in or registration to accept your invitation."
              : "Complete sign-in or registration to continue to your invitation."}
          </p>
        </div>
      </div>
    </div>
  );
}
