import { useMemo } from "react";
import { useForm } from "@tanstack/react-form";
import { UsersRound } from "lucide-react";
import { DataTable } from "@/shared/composites/data-table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import type { OrganizationMemberRecord } from "@/shared/domain";
import {
  createMemberColumns,
  formatRoleName,
  memberColumnLabels,
} from "./member-columns";

interface MembersTableProps {
  members: OrganizationMemberRecord[];
  isLoading?: boolean;
  isReloading?: boolean;
  onReload?: () => void;
  onOpenRoleDialog: (member: OrganizationMemberRecord) => void;
  onOpenSuspendDialog: (member: OrganizationMemberRecord) => void;
  onActivateMember: (member: OrganizationMemberRecord) => void;
  onResendInvitation?: (member: OrganizationMemberRecord) => void;
  onRevokeInvitation?: (member: OrganizationMemberRecord) => void;
  canManage: boolean;
  canInvite?: boolean;
  currentUserId?: string;
  emptyAction?: React.ReactNode;
}

export function MembersTable({
  members,
  isLoading,
  isReloading,
  onReload,
  onOpenRoleDialog,
  onOpenSuspendDialog,
  onActivateMember,
  onResendInvitation,
  onRevokeInvitation,
  canManage,
  canInvite,
  currentUserId,
  emptyAction,
}: MembersTableProps) {
  const filterForm = useForm({
    defaultValues: {
      status: "all",
      role: "all",
    },
  });

  const columns = useMemo(
    () =>
      createMemberColumns({
        onOpenRoleDialog,
        onOpenSuspendDialog,
        onActivateMember,
        onResendInvitation,
        onRevokeInvitation,
        canManage,
        canInvite,
        currentUserId,
      }),
    [
      onOpenRoleDialog,
      onOpenSuspendDialog,
      onActivateMember,
      onResendInvitation,
      onRevokeInvitation,
      canManage,
      canInvite,
      currentUserId,
    ],
  );

  return (
    <filterForm.Subscribe selector={(state) => state.values}>
      {({ status, role }) => {
        const filteredMembers = members.filter((member) => {
          if (status !== "all" && member.status !== status) {
            return false;
          }
          if (role !== "all") {
            const formatted = formatRoleName(member.role).toLowerCase();
            if (formatted !== formatRoleName(role).toLowerCase()) {
              return false;
            }
          }
          return true;
        });

        const isFiltered = status !== "all" || role !== "all";

        const filterSlot = (
          <div className="flex items-center gap-2 shrink-0">
            <filterForm.Field name="status">
              {(field) => (
                <Select
                  value={field.state.value}
                  onValueChange={(value) => field.handleChange(value ?? "all")}
                >
                  <SelectTrigger size="sm" className="h-8 shrink-0 min-w-32 rounded-lg text-xs">
                    <SelectValue>
                      {field.state.value === "all"
                        ? "All statuses"
                        : field.state.value === "pending"
                          ? "Pending invite"
                          : field.state.value.charAt(0).toUpperCase() +
                            field.state.value.slice(1)}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent className="bg-popover border-border">
                    <SelectItem value="all">All statuses</SelectItem>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="pending">Pending invite</SelectItem>
                    <SelectItem value="declined">Declined</SelectItem>
                    <SelectItem value="expired">Expired</SelectItem>
                    <SelectItem value="revoked">Revoked</SelectItem>
                    <SelectItem value="suspended">Suspended</SelectItem>
                  </SelectContent>
                </Select>
              )}
            </filterForm.Field>

            <filterForm.Field name="role">
              {(field) => (
                <Select
                  value={field.state.value}
                  onValueChange={(value) => field.handleChange(value ?? "all")}
                >
                  <SelectTrigger size="sm" className="h-8 shrink-0 min-w-32 rounded-lg text-xs">
                    <SelectValue>
                      {field.state.value === "all"
                        ? "All roles"
                        : formatRoleName(field.state.value)}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent className="bg-popover border-border">
                    <SelectItem value="all">All roles</SelectItem>
                    <SelectItem value="OrgOwner">Owner</SelectItem>
                    <SelectItem value="OrgAdmin">Admin</SelectItem>
                    <SelectItem value="LeadTeacher">Lead teacher</SelectItem>
                    <SelectItem value="Teacher">Teacher</SelectItem>
                    <SelectItem value="AcademicCoordinator">Academic coordinator</SelectItem>
                    <SelectItem value="TeachingAssistant">Teaching assistant</SelectItem>
                  </SelectContent>
                </Select>
              )}
            </filterForm.Field>
          </div>
        );

        return (
          <DataTable
            columns={columns}
            data={filteredMembers}
            isLoading={isLoading}
            isReloading={isReloading}
            onReload={onReload}
            filterSlot={filterSlot}
            isFiltered={isFiltered}
            searchKey="member"
            searchPlaceholder="Search members by name or email..."
            columnLabels={memberColumnLabels}
            emptyIcon={UsersRound}
            emptyHeading="No members found"
            emptyDescription="Invite members to your organization to get started."
            emptyAction={emptyAction}
          />
        );
      }}
    </filterForm.Subscribe>
  );
}
