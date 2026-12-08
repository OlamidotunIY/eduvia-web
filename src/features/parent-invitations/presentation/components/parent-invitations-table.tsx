import { useState } from "react";
import {
  Ban,
  CheckCircle2,
  Clock,
  Copy,
  MailPlus,
  RefreshCw,
  XCircle,
} from "lucide-react";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui/card";
import { Skeleton } from "@/shared/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/ui/table";
import { toast } from "@/shared/ui/toast";
import {
  useOrgParentInvitationsQuery,
  useResendParentInvitationMutation,
  useRevokeParentInvitationMutation,
} from "../../application/use-parent-invitations";
import {
  formatMinorPrice,
  type ParentInvitationStatus,
} from "../../domain/parent-invitation.types";

const STATUS_BADGES: Record<
  ParentInvitationStatus,
  { label: string; className: string; icon: typeof Clock }
> = {
  pending: {
    label: "Pending",
    className:
      "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/20",
    icon: Clock,
  },
  accepted: {
    label: "Accepted",
    className:
      "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20",
    icon: CheckCircle2,
  },
  expired: {
    label: "Expired",
    className: "bg-muted text-muted-foreground border-border",
    icon: XCircle,
  },
  revoked: {
    label: "Revoked",
    className:
      "bg-destructive/10 text-destructive border-destructive/20",
    icon: Ban,
  },
};

interface ParentInvitationsTableProps {
  organizationId: string;
  classroomId?: string;
  onInviteClick: () => void;
}

export function ParentInvitationsTable({
  organizationId,
  classroomId,
  onInviteClick,
}: ParentInvitationsTableProps) {
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const query = useOrgParentInvitationsQuery(organizationId, {
    status: statusFilter === "all" ? undefined : statusFilter,
    classroomId,
  });
  const resendMutation = useResendParentInvitationMutation(organizationId);
  const revokeMutation = useRevokeParentInvitationMutation(organizationId);

  const invitations = query.data ?? [];

  const handleResend = async (invitationId: string, email: string) => {
    try {
      const res = await resendMutation.mutateAsync(invitationId);
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(res.inviteUrl).catch(() => {});
      }
      toast.add({
        title: "Invitation resent & link copied",
        description: res.emailSent
          ? `A fresh invite link was emailed to ${email} and copied to your clipboard.`
          : `A fresh invite link was generated and copied to your clipboard.`,
        type: "success",
      });
    } catch (err) {
      toast.add({
        title: "Resend failed",
        description:
          err instanceof Error ? err.message : "Could not resend invitation.",
        type: "error",
      });
    }
  };

  const handleRevoke = async (invitationId: string) => {
    try {
      await revokeMutation.mutateAsync(invitationId);
      toast.add({
        title: "Invitation revoked",
        description: "This invitation link can no longer be used.",
        type: "success",
      });
    } catch (err) {
      toast.add({
        title: "Revoke failed",
        description:
          err instanceof Error ? err.message : "Could not revoke invitation.",
        type: "error",
      });
    }
  };

  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle className="text-base font-semibold">
            Parent Enrollment Invitations
          </CardTitle>
          <p className="text-xs text-muted-foreground">
            Track direct enrollment offers sent to parents with pre-assigned
            classrooms and pricing.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center rounded-lg border border-border bg-muted/30 p-0.5 text-xs">
            {["all", "pending", "accepted", "expired", "revoked"].map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setStatusFilter(s)}
                className={`rounded-md px-2.5 py-1 capitalize transition-colors ${
                  statusFilter === s
                    ? "bg-background font-medium text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {s}
              </button>
            ))}
          </div>
          <Button size="sm" onClick={onInviteClick} className="gap-1.5">
            <MailPlus className="size-4" />
            Invite Parent
          </Button>
        </div>
      </CardHeader>

      <CardContent>
        {query.isLoading ? (
          <div className="space-y-2.5">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        ) : invitations.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border py-10 text-center">
            <MailPlus className="mb-2 size-8 text-muted-foreground/60" />
            <p className="text-sm font-medium text-foreground">
              No parent invitations yet
            </p>
            <p className="mt-1 max-w-sm text-xs text-muted-foreground">
              Invite existing clients directly with custom or waived tuition and
              automatic classroom placement.
            </p>
            <Button
              size="sm"
              variant="outline"
              onClick={onInviteClick}
              className="mt-4 gap-1.5"
            >
              <MailPlus className="size-4" />
              Send First Parent Invite
            </Button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Parent & Child</TableHead>
                  <TableHead>Classroom & Subject</TableHead>
                  <TableHead>Offer</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Expires</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {invitations.map((inv) => {
                  const badge = STATUS_BADGES[inv.status] ?? STATUS_BADGES.pending;
                  const StatusIcon = badge.icon;
                  return (
                    <TableRow key={inv.id}>
                      <TableCell>
                        <div className="font-medium text-foreground">
                          {inv.inviteeName || inv.inviteeEmail}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {inv.inviteeEmail}
                          {inv.enrolledStudentName
                            ? ` • Enrolled: ${inv.enrolledStudentName}`
                            : inv.studentNameHint
                              ? ` • For: ${inv.studentNameHint}`
                              : ""}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="text-sm font-medium">
                          {inv.classroomName}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {inv.subjectName}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="text-sm font-medium">
                          {formatMinorPrice(
                            inv.priceAmount,
                            inv.currency,
                            inv.billingInterval,
                            inv.pricingMode,
                          )}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {inv.selectedFormat === "one_on_one"
                            ? "1-on-1"
                            : "Group"}{" "}
                          • {inv.lessonsPerWeek}x/wk
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className={`gap-1 ${badge.className}`}
                        >
                          <StatusIcon className="size-3" />
                          {badge.label}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {inv.status === "accepted" && inv.acceptedAt
                          ? `Accepted ${new Date(inv.acceptedAt).toLocaleDateString()}`
                          : new Date(inv.expiresAt).toLocaleDateString()}
                      </TableCell>
                      <TableCell className="text-right">
                        {inv.status === "pending" || inv.status === "expired" ? (
                          <div className="flex items-center justify-end gap-1.5">
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={resendMutation.isPending}
                              onClick={() =>
                                handleResend(inv.id, inv.inviteeEmail)
                              }
                              className="h-7 gap-1 px-2 text-xs"
                              title="Resend email & copy fresh link"
                            >
                              {inv.status === "expired" ? (
                                <RefreshCw className="size-3" />
                              ) : (
                                <Copy className="size-3" />
                              )}
                              Resend & Copy
                            </Button>
                            {inv.status === "pending" && (
                              <Button
                                size="sm"
                                variant="ghost"
                                disabled={revokeMutation.isPending}
                                onClick={() => handleRevoke(inv.id)}
                                className="h-7 px-2 text-xs text-destructive hover:text-destructive"
                              >
                                Revoke
                              </Button>
                            )}
                          </div>
                        ) : (
                          <span className="text-xs text-muted-foreground">—</span>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
