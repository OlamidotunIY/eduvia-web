import { useCallback, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { createColumnHelper } from "@tanstack/react-table";
import {
  HeartHandshake,
  Loader2,
  MailPlus,
  MessageSquare,
} from "lucide-react";
import { APP_ROUTES } from "@/shared/constant/routes.constants";
import { DataCard } from "@/shared/composites/data-card";
import {
  DataTable,
  type DataTableFeatures,
} from "@/shared/composites/data-table";
import { DataViewToggle } from "@/shared/composites/data-view";
import {
  ReadOnlyPermissionBanner,
  useFeature,
} from "@/shared/composites/rbac";
import {
  sessionStore,
  systemSettingsStore,
  workspaceRouteMemoryStore,
} from "@/shared/store";
import { Avatar, AvatarFallback, AvatarImage } from "@/shared/ui/avatar";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/ui/tabs";
import { toast } from "@/shared/ui/toast";
import { useCreateConversationMutation } from "@/features/messages";
import {
  useOrgParentInvitationsQuery,
  useOrgParentsQuery,
} from "../../application/use-parent-invitations";
import type { OrgParentDirectoryItem } from "../../domain/parent-invitation.types";
import { InviteParentDialog } from "../components/invite-parent-dialog";
import { ParentCard } from "../components/parent-card";
import { ParentInvitationsTable } from "../components/parent-invitations-table";

const parentColumnHelper = createColumnHelper<
  DataTableFeatures,
  OrgParentDirectoryItem
>();

const parentColumnLabels: Record<string, string> = {
  parent: "Parent",
  children: "Children & Classrooms",
  status: "Status",
  joined: "Joined",
  actions: "Actions",
};

export function OrganizationParentsPage() {
  const navigate = useNavigate();
  const currentUserBootstrap = sessionStore((s) => s.currentUser);
  const organizationId = currentUserBootstrap?.activeOrganization?.id;
  const parentsAccess = useFeature("org.parents");
  const canManageParents = parentsAccess.canManage;

  const [activeTab, setActiveTab] = useState<"parents" | "invitations">(
    "parents",
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [isInviteOpen, setIsInviteOpen] = useState(false);
  const [messagingParentId, setMessagingParentId] = useState<string | null>(
    null,
  );
  const viewMode = systemSettingsStore((state) => state.parents.viewMode);
  const setViewMode = systemSettingsStore((state) => state.setViewMode);

  const parentsQuery = useOrgParentsQuery(organizationId);
  const invitationsQuery = useOrgParentInvitationsQuery(organizationId);
  const createConversation = useCreateConversationMutation(organizationId);

  const parents = useMemo(
    () => parentsQuery.data ?? [],
    [parentsQuery.data],
  );
  const invitations = useMemo(
    () => invitationsQuery.data ?? [],
    [invitationsQuery.data],
  );

  const handleMessageParent = useCallback(
    async (parentUserId: string, parentName: string) => {
      if (!organizationId) return;
      setMessagingParentId(parentUserId);
      try {
        const res = await createConversation.mutateAsync({
          orgId: organizationId,
          type: "parent_admin",
          participants: [parentUserId],
        });
        const conversationId = res.conversationId ?? res.id;
        if (conversationId) {
          workspaceRouteMemoryStore
            .getState()
            .setMessagesRoom(organizationId, conversationId);
        }
        navigate(APP_ROUTES.MESSAGES);
      } catch (err) {
        toast.add({
          title: `Could not message ${parentName}`,
          description:
            err instanceof Error
              ? err.message
              : "Please try starting the chat from Messages.",
          type: "error",
        });
      } finally {
        setMessagingParentId(null);
      }
    },
    [organizationId, createConversation, navigate],
  );

  const parentColumns = useMemo(
    () => [
      parentColumnHelper.accessor(
        (row) =>
          `${row.firstName} ${row.lastName} ${row.email} ${row.children
            .map((c) => `${c.firstName} ${c.lastName}`)
            .join(" ")}`.trim(),
        {
          id: "parent",
          header: "Parent",
          cell: (info) => {
            const parent = info.row.original;
            const fullName =
              `${parent.firstName} ${parent.lastName}`.trim() || parent.email;
            const initials =
              `${parent.firstName?.[0] ?? ""}${parent.lastName?.[0] ?? ""}`.toUpperCase() ||
              "P";
            return (
              <div className="flex items-center gap-3">
                <Avatar className="size-8">
                  {parent.avatarUrl && (
                    <AvatarImage src={parent.avatarUrl} alt={fullName} />
                  )}
                  <AvatarFallback className="text-xs font-semibold">
                    {initials}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <p className="text-sm font-medium text-foreground">
                    {fullName}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {parent.email}
                    {parent.phoneNumber ? ` • ${parent.phoneNumber}` : ""}
                  </p>
                </div>
              </div>
            );
          },
        },
      ),
      parentColumnHelper.accessor((row) => row.children.length, {
        id: "children",
        header: "Children & Classrooms",
        cell: (info) => {
          const parent = info.row.original;
          if (parent.children.length === 0) {
            return (
              <span className="text-xs text-muted-foreground">
                No children linked
              </span>
            );
          }
          return (
            <div className="space-y-1.5">
              {parent.children.map((child) => (
                <div
                  key={child.studentId}
                  className="flex flex-wrap items-center gap-1.5 text-xs"
                >
                  <span className="font-medium text-foreground">
                    {child.firstName} {child.lastName}
                  </span>
                  {child.enrollments.map((enr) => (
                    <Badge
                      key={enr.enrollmentId}
                      variant="secondary"
                      className="text-[10px] font-normal"
                    >
                      {enr.classroomName}
                    </Badge>
                  ))}
                </div>
              ))}
            </div>
          );
        },
      }),
      parentColumnHelper.accessor("activeSubscriptionsCount", {
        id: "status",
        header: "Status",
        cell: (info) => {
          const parent = info.row.original;
          return parent.activeSubscriptionsCount > 0 ? (
            <Badge
              variant="outline"
              className="border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
            >
              Active ({parent.activeSubscriptionsCount})
            </Badge>
          ) : (
            <Badge variant="outline">Enrolled</Badge>
          );
        },
      }),
      parentColumnHelper.accessor("joinedAt", {
        id: "joined",
        header: "Joined",
        cell: (info) => (
          <span className="text-xs text-muted-foreground">
            {new Date(info.row.original.joinedAt).toLocaleDateString()}
          </span>
        ),
      }),
      parentColumnHelper.display({
        id: "actions",
        header: () => <span className="sr-only">Actions</span>,
        cell: (info) => {
          const parent = info.row.original;
          const fullName =
            `${parent.firstName} ${parent.lastName}`.trim() || parent.email;
          const isMessaging = messagingParentId === parent.parentUserId;
          return (
            <div className="flex justify-end">
              <Button
                size="sm"
                variant="outline"
                disabled={isMessaging}
                onClick={() =>
                  void handleMessageParent(parent.parentUserId, fullName)
                }
                className="h-8 gap-1.5 text-xs"
              >
                {isMessaging ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <MessageSquare className="size-3.5" />
                )}
                Message
              </Button>
            </div>
          );
        },
      }),
    ],
    [handleMessageParent, messagingParentId],
  );

  return (
    <div className="flex min-h-0 w-full flex-1 flex-col gap-6">
      {/* Page Title & Action Bar */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-serif text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Parents & Families
          </h1>
          <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
            View enrolled parents, message families, and send direct enrollment
            invitations.
          </p>
        </div>

        {organizationId && (
          <Button
            onClick={() => setIsInviteOpen(true)}
            disabled={!canManageParents}
            className="h-9 gap-1.5 self-start rounded-lg bg-emerald-500 px-4 text-xs font-medium text-white shadow-xs hover:bg-emerald-600 sm:self-auto"
          >
            <MailPlus className="size-4" />
            <span>Invite Parent</span>
          </Button>
        )}
      </div>

      {!canManageParents ? (
        <ReadOnlyPermissionBanner featureLabel="Parents & Invitations" />
      ) : null}

      {/* Tabs: Enrolled Parents vs Invitations */}
      <Tabs
        value={activeTab}
        onValueChange={(v) => setActiveTab(v as "parents" | "invitations")}
        className="flex min-h-0 flex-1 flex-col gap-4"
      >
        <TabsList>
          <TabsTrigger value="parents" className="gap-1.5 text-xs">
            <HeartHandshake className="size-3.5" />
            Enrolled Parents ({parents.length})
          </TabsTrigger>
          <TabsTrigger value="invitations" className="gap-1.5 text-xs">
            <MailPlus className="size-3.5" />
            Invitations ({invitations.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent
          value="parents"
          className="flex min-h-0 flex-1 flex-col [&[hidden]]:hidden"
        >
          {viewMode === "card" ? (
            <DataCard
              data={parents}
              getItemKey={(parent) => parent.parentUserId}
              isLoading={parentsQuery.isLoading}
              isReloading={parentsQuery.isFetching && !parentsQuery.isLoading}
              onReload={() => void parentsQuery.refetch()}
              searchValue={searchQuery}
              onSearchChange={setSearchQuery}
              getSearchText={(parent) =>
                `${parent.firstName} ${parent.lastName} ${parent.email} ${parent.children
                  .map((c) => `${c.firstName} ${c.lastName}`)
                  .join(" ")}`.trim()
              }
              searchPlaceholder="Search parents by name, email, or child..."
              toolbarActions={
                <DataViewToggle
                  value={viewMode}
                  onChange={(nextMode) => setViewMode("parents", nextMode)}
                />
              }
              emptyIcon={HeartHandshake}
              emptyHeading="No parents enrolled yet"
              emptyDescription="Send a direct enrollment invitation to onboard your existing clients and automatically place their children into classrooms."
              emptyAction={
                organizationId ? (
                  <Button
                    size="sm"
                    onClick={() => setIsInviteOpen(true)}
                    className="mt-4 gap-1.5 bg-emerald-500 text-white hover:bg-emerald-600"
                  >
                    <MailPlus className="size-4" />
                    Invite First Parent
                  </Button>
                ) : undefined
              }
              renderCard={(parent) => (
                <ParentCard
                  parent={parent}
                  isMessaging={messagingParentId === parent.parentUserId}
                  onMessage={(parentUserId, fullName) =>
                    void handleMessageParent(parentUserId, fullName)
                  }
                />
              )}
            />
          ) : (
            <DataTable
              columns={parentColumns}
              data={parents}
              isLoading={parentsQuery.isLoading}
              isReloading={parentsQuery.isFetching && !parentsQuery.isLoading}
              onReload={() => void parentsQuery.refetch()}
              searchKey="parent"
              searchValue={searchQuery}
              onSearchChange={setSearchQuery}
              searchPlaceholder="Search parents by name, email, or child..."
              columnLabels={parentColumnLabels}
              toolbarActions={
                <DataViewToggle
                  value={viewMode}
                  onChange={(nextMode) => setViewMode("parents", nextMode)}
                />
              }
              emptyIcon={HeartHandshake}
              emptyHeading="No parents enrolled yet"
              emptyDescription="Send a direct enrollment invitation to onboard your existing clients and automatically place their children into classrooms."
              emptyAction={
                organizationId ? (
                  <Button
                    size="sm"
                    onClick={() => setIsInviteOpen(true)}
                    className="mt-4 gap-1.5 bg-emerald-500 text-white hover:bg-emerald-600"
                  >
                    <MailPlus className="size-4" />
                    Invite First Parent
                  </Button>
                ) : undefined
              }
            />
          )}
        </TabsContent>

        <TabsContent
          value="invitations"
          className="flex min-h-0 flex-1 flex-col [&[hidden]]:hidden"
        >
          {organizationId && (
            <ParentInvitationsTable
              organizationId={organizationId}
              onInviteClick={() => setIsInviteOpen(true)}
            />
          )}
        </TabsContent>
      </Tabs>

      {organizationId && (
        <InviteParentDialog
          open={isInviteOpen}
          onOpenChange={setIsInviteOpen}
          organizationId={organizationId}
        />
      )}
    </div>
  );
}
