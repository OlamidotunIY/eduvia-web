import { useCallback, useMemo, useState } from "react";
import { createColumnHelper } from "@tanstack/react-table";
import {
  Ban,
  CheckCircle2,
  Clock,
  Copy,
  MailPlus,
  RefreshCw,
  XCircle,
} from "lucide-react";
import {
  DataTable,
  type DataTableFeatures,
} from "@/shared/composites/data-table";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { toast } from "@/shared/ui/toast";
import {
  useOrgParentInvitationsQuery,
  useResendParentInvitationMutation,
  useRevokeParentInvitationMutation,
} from "../../application/use-parent-invitations";
import {
  formatMinorPrice,
  type ParentInvitationStatus,
  type ParentInvitationSummary,
} from "../../domain/parent-invitation.types";

const columnHelper = createColumnHelper<
  DataTableFeatures,
  ParentInvitationSummary
>();

const invitationColumnLabels: Record<string, string> = {
  parent: "Parent",
  classroom: "Classroom & Subject",
  offer: "Offer",
  status: "Status",
  expires: "Expires",
  actions: "Actions",
};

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
  declined: {
    label: "Declined",
    className:
      "bg-orange-500/10 text-orange-700 dark:text-orange-300 border-orange-500/20",
    icon: XCircle,
  },
  expired: {
    label: "Expired",
    className: "bg-muted text-muted-foreground border-border",
    icon: XCircle,
  },
  revoked: {
    label: "Revoked",
    className: "bg-destructive/10 text-destructive border-destructive/20",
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
    classroomId,
  });
  const resendMutation = useResendParentInvitationMutation(organizationId);
  const revokeMutation = useRevokeParentInvitationMutation(organizationId);

  const handleResend = useCallback(
    async (invitationId: string, email: string) => {
      try {
        const res = await resendMutation.mutateAsync(invitationId);
        if (navigator.clipboard) {
          await navigator.clipboard.writeText(res.inviteUrl).catch(() => {});
        }
        toast.add({
          title: "Invitation resent & link copied",
          description: res.emailSent
            ? `A fresh invite link was emailed to ${email} and copied to your clipboard.`
            : "A fresh invite link was generated and copied to your clipboard.",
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
    },
    [resendMutation],
  );

  const handleRevoke = useCallback(
    async (invitationId: string) => {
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
    },
    [revokeMutation],
  );

  const columns = useMemo(
    () => [
      columnHelper.accessor(
        (row) => `${row.inviteeName ?? ""} ${row.inviteeEmail}`.trim(),
        {
          id: "parent",
          header: "Parent",
          cell: (info) => {
            const inv = info.row.original;
            return (
              <div>
                <div className="font-medium text-foreground">
                  {inv.inviteeName || inv.inviteeEmail}
                </div>
                <div className="text-xs text-muted-foreground">
                  {inv.inviteeEmail}
                  {inv.enrolledStudentName
                    ? ` • Enrolled: ${inv.enrolledStudentName}`
                    : ""}
                </div>
              </div>
            );
          },
        },
      ),
      columnHelper.accessor("classroomName", {
        id: "classroom",
        header: "Classroom & Subject",
        cell: (info) => {
          const inv = info.row.original;
          return (
            <div>
              <div className="text-sm font-medium">{inv.classroomName}</div>
              <div className="text-xs text-muted-foreground">
                {inv.subjectName}
              </div>
            </div>
          );
        },
      }),
      columnHelper.accessor("priceAmount", {
        id: "offer",
        header: "Offer",
        cell: (info) => {
          const inv = info.row.original;
          return (
            <div>
              <div className="text-sm font-medium">
                {formatMinorPrice(
                  inv.priceAmount,
                  inv.currency,
                  inv.billingInterval,
                  inv.pricingMode,
                )}
              </div>
              <div className="text-xs text-muted-foreground">
                {inv.selectedFormat === "one_on_one" ? "1-on-1" : "Group"} •{" "}
                {inv.lessonsPerWeek}x/wk
              </div>
            </div>
          );
        },
      }),
      columnHelper.accessor("status", {
        id: "status",
        header: "Status",
        cell: (info) => {
          const inv = info.row.original;
          const badge = STATUS_BADGES[inv.status] ?? STATUS_BADGES.pending;
          const StatusIcon = badge.icon;
          return (
            <Badge variant="outline" className={`gap-1 ${badge.className}`}>
              <StatusIcon className="size-3" />
              {badge.label}
            </Badge>
          );
        },
      }),
      columnHelper.accessor("expiresAt", {
        id: "expires",
        header: "Expires",
        cell: (info) => {
          const inv = info.row.original;
          return (
            <span className="text-xs text-muted-foreground">
              {inv.status === "accepted" && inv.acceptedAt
                ? `Accepted ${new Date(inv.acceptedAt).toLocaleDateString()}`
                : new Date(inv.expiresAt).toLocaleDateString()}
            </span>
          );
        },
      }),
      columnHelper.display({
        id: "actions",
        header: () => <span className="sr-only">Actions</span>,
        cell: (info) => {
          const inv = info.row.original;
          if (
            inv.status !== "pending" &&
            inv.status !== "expired" &&
            inv.status !== "declined"
          ) {
            return (
              <div className="text-right text-xs text-muted-foreground">—</div>
            );
          }
          return (
            <div className="flex items-center justify-end gap-1.5">
              <Button
                size="sm"
                variant="outline"
                disabled={resendMutation.isPending}
                onClick={() => void handleResend(inv.id, inv.inviteeEmail)}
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
                  onClick={() => void handleRevoke(inv.id)}
                  className="h-7 px-2 text-xs text-destructive hover:text-destructive"
                >
                  Revoke
                </Button>
              )}
            </div>
          );
        },
      }),
    ],
    [
      handleResend,
      handleRevoke,
      resendMutation.isPending,
      revokeMutation.isPending,
    ],
  );

  const filteredData = useMemo(() => {
    const list = query.data ?? [];
    if (statusFilter === "all") return list;
    return list.filter((inv) => inv.status === statusFilter);
  }, [query.data, statusFilter]);

  const filterSlot = (
    <div className="flex shrink-0 items-center gap-2">
      <Select
        value={statusFilter}
        onValueChange={(value) => setStatusFilter(value ?? "all")}
      >
        <SelectTrigger
          size="sm"
          className="h-8 min-w-32 shrink-0 rounded-lg text-xs"
        >
          <SelectValue>
            {statusFilter === "all"
              ? "All statuses"
              : statusFilter.charAt(0).toUpperCase() + statusFilter.slice(1)}
          </SelectValue>
        </SelectTrigger>
        <SelectContent className="border-border bg-popover">
          <SelectItem value="all">All statuses</SelectItem>
          <SelectItem value="pending">Pending</SelectItem>
          <SelectItem value="accepted">Accepted</SelectItem>
          <SelectItem value="declined">Declined</SelectItem>
          <SelectItem value="expired">Expired</SelectItem>
          <SelectItem value="revoked">Revoked</SelectItem>
        </SelectContent>
      </Select>
    </div>
  );

  return (
    <DataTable
      columns={columns}
      data={filteredData}
      isLoading={query.isLoading}
      isReloading={query.isFetching && !query.isLoading}
      onReload={() => void query.refetch()}
      filterSlot={filterSlot}
      isFiltered={statusFilter !== "all"}
      searchKey="parent"
      searchPlaceholder="Search invitations by parent name or email..."
      columnLabels={invitationColumnLabels}
      emptyIcon={MailPlus}
      emptyHeading="No parent invitations yet"
      emptyDescription="Invite existing clients directly with custom or waived tuition and automatic classroom placement."
      emptyAction={
        <Button
          size="sm"
          onClick={onInviteClick}
          className="mt-4 gap-1.5 bg-emerald-500 text-white hover:bg-emerald-600"
        >
          <MailPlus className="size-4" />
          Send First Parent Invite
        </Button>
      }
    />
  );
}
