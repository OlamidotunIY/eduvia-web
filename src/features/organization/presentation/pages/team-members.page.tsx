import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { sessionStore } from "@/shared/store";
import {
  ReadOnlyPermissionBanner,
  useFeature,
} from "@/shared/composites/rbac";
import {
  useChangeMemberRoleMutation,
  useInviteMemberMutation,
  useOrganizationMembersQuery,
  useResendMemberInvitationMutation,
  useRevokeMemberInvitationMutation,
  useSuspendMemberMutation,
} from "../../application";
import type { OrganizationMemberRecord } from "@/shared/domain";
import type { ChangeMemberRoleDto, SendInvitationDto } from "@/shared/api/generated";
import {
  ChangeRoleDialog,
  InviteMemberDialog,
  MembersTable,
  SuspendMemberDialog,
} from "../components";

export function TeamMembersPage() {
  const currentUserBootstrap = sessionStore((state) => state.currentUser);
  const currentUser = currentUserBootstrap?.user;
  const organizationId = currentUserBootstrap?.activeOrganization?.id;
  const membersAccess = useFeature("org.members");
  const inviteAccess = useFeature("org.members.invite");

  const canInvite = inviteAccess.canManage;
  const canManage = membersAccess.canManage;

  // Dialogs state
  const [isInviteOpen, setIsInviteOpen] = useState(false);
  const [roleTargetMember, setRoleTargetMember] =
    useState<OrganizationMemberRecord | null>(null);
  const [suspendTargetMember, setSuspendTargetMember] =
    useState<OrganizationMemberRecord | null>(null);

  // Queries & Mutations
  const membersQuery = useOrganizationMembersQuery(organizationId);
  const inviteMutation = useInviteMemberMutation(organizationId);
  const resendInvitationMutation = useResendMemberInvitationMutation(organizationId);
  const revokeInvitationMutation = useRevokeMemberInvitationMutation(organizationId);
  const changeRoleMutation = useChangeMemberRoleMutation(organizationId);
  const suspendMutation = useSuspendMemberMutation(organizationId);

  const members = membersQuery.data ?? [];

  // Handlers
  const handleInviteSubmit = (input: SendInvitationDto) => {
    inviteMutation.mutate(input, {
      onSuccess: () => {
        setIsInviteOpen(false);
      },
    });
  };

  const handleChangeRoleSubmit = (newRole: string) => {
    if (!roleTargetMember) return;
    changeRoleMutation.mutate(
      {
        userId: roleTargetMember.userId,
        input: { role: newRole as NonNullable<ChangeMemberRoleDto["role"]> },
      },
      {
        onSuccess: () => {
          setRoleTargetMember(null);
        },
      },
    );
  };

  const handleSuspendConfirm = () => {
    if (!suspendTargetMember) return;
    suspendMutation.mutate(suspendTargetMember.userId, {
      onSuccess: () => {
        setSuspendTargetMember(null);
      },
    });
  };

  const handleActivateMember = (member: OrganizationMemberRecord) => {
    changeRoleMutation.mutate({
      userId: member.userId,
      input: { role: member.role as NonNullable<ChangeMemberRoleDto["role"]> },
    });
  };

  const handleResendInvitation = (member: OrganizationMemberRecord) => {
    const invitationId = member.invitationId ?? member.id;
    if (invitationId) {
      resendInvitationMutation.mutate(invitationId);
    }
  };

  const handleRevokeInvitation = (member: OrganizationMemberRecord) => {
    const invitationId = member.invitationId ?? member.id;
    if (invitationId) {
      revokeInvitationMutation.mutate(invitationId);
    }
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-6 w-full">
      {/* Page Title & Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground font-serif">
            Team & Members
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1">
            Manage people in your organization. Invite members, assign roles, and oversee access.
          </p>
        </div>

        <Button
          onClick={() => setIsInviteOpen(true)}
          disabled={!canInvite}
          className="bg-emerald-500 hover:bg-emerald-600 text-white font-medium shadow-xs gap-1.5 h-9 px-4 rounded-lg self-start sm:self-auto text-xs"
        >
          <Plus className="size-4" />
          <span>Invite member</span>
        </Button>
      </div>

      {!canManage && !canInvite ? (
        <ReadOnlyPermissionBanner featureLabel="Team & Members" />
      ) : null}

      {/* Members Reusable DataTable */}
      <MembersTable
        members={members}
        isLoading={membersQuery.isLoading}
        isReloading={membersQuery.isFetching && !membersQuery.isLoading}
        onReload={() => void membersQuery.refetch()}
        onOpenRoleDialog={(member) => setRoleTargetMember(member)}
        onOpenSuspendDialog={(member) => setSuspendTargetMember(member)}
        onActivateMember={handleActivateMember}
        onResendInvitation={handleResendInvitation}
        onRevokeInvitation={handleRevokeInvitation}
        canManage={canManage}
        canInvite={canInvite}
        currentUserId={currentUser?.id}
        emptyAction={
          canInvite ? (
            <Button
              size="sm"
              onClick={() => setIsInviteOpen(true)}
              className="bg-emerald-500 hover:bg-emerald-600 text-white mt-4"
            >
              <Plus className="size-4 mr-1.5" />
              Invite member
            </Button>
          ) : undefined
        }
      />

      {/* Dialogs */}
      <InviteMemberDialog
        open={isInviteOpen}
        onOpenChange={setIsInviteOpen}
        isSubmitting={inviteMutation.isPending}
        onSubmit={handleInviteSubmit}
      />

      <ChangeRoleDialog
        open={Boolean(roleTargetMember)}
        onOpenChange={(open) => !open && setRoleTargetMember(null)}
        member={roleTargetMember}
        isSubmitting={changeRoleMutation.isPending}
        onSubmit={handleChangeRoleSubmit}
      />

      <SuspendMemberDialog
        open={Boolean(suspendTargetMember)}
        onOpenChange={(open) => !open && setSuspendTargetMember(null)}
        member={suspendTargetMember}
        isSubmitting={suspendMutation.isPending}
        onConfirm={handleSuspendConfirm}
      />
    </div>
  );
}
