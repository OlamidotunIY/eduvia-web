import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Clock,
  GraduationCap,
  Loader2,
  MailPlus,
  MessageSquare,
  Search,
  Users,
} from "lucide-react";
import { APP_ROUTES } from "@/shared/constant/routes.constants";
import { sessionStore, useRememberedMessagesRoom } from "@/shared/store";
import { Avatar, AvatarFallback, AvatarImage } from "@/shared/ui/avatar";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { Card } from "@/shared/ui/card";
import { Input } from "@/shared/ui/input";
import { Skeleton } from "@/shared/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/ui/tabs";
import { toast } from "@/shared/ui/toast";
import { useCreateConversationMutation } from "@/features/messages";
import {
  useOrgParentInvitationsQuery,
  useOrgParentsQuery,
} from "../../application/use-parent-invitations";
import { InviteParentDialog } from "../components/invite-parent-dialog";
import { ParentInvitationsTable } from "../components/parent-invitations-table";

export function OrganizationParentsPage() {
  const navigate = useNavigate();
  const currentUserBootstrap = sessionStore((s) => s.currentUser);
  const organizationId = currentUserBootstrap?.activeOrganization?.id;
  const setRememberedRoom = useRememberedMessagesRoom(
    (s) => s.setRememberedConversationId,
  );

  const [activeTab, setActiveTab] = useState<"parents" | "invitations">(
    "parents",
  );
  const [search, setSearch] = useState("");
  const [isInviteOpen, setIsInviteOpen] = useState(false);
  const [messagingParentId, setMessagingParentId] = useState<string | null>(
    null,
  );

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

  const filteredParents = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return parents;
    return parents.filter((p) => {
      const fullName = `${p.firstName} ${p.lastName}`.toLowerCase();
      const childMatch = p.children.some((c) =>
        `${c.firstName} ${c.lastName}`.toLowerCase().includes(q),
      );
      return (
        fullName.includes(q) ||
        p.email.toLowerCase().includes(q) ||
        childMatch
      );
    });
  }, [parents, search]);

  const totalChildrenCount = useMemo(
    () => parents.reduce((acc, p) => acc + p.children.length, 0),
    [parents],
  );
  const pendingInvitesCount = useMemo(
    () => invitations.filter((i) => i.status === "pending").length,
    [invitations],
  );

  const handleMessageParent = async (
    parentUserId: string,
    parentName: string,
  ) => {
    if (!organizationId) return;
    setMessagingParentId(parentUserId);
    try {
      const res = await createConversation.mutateAsync({
        orgId: organizationId,
        type: "DIRECT",
        participantIds: [parentUserId],
      });
      const conversationId = res.conversationId ?? res.id;
      if (conversationId) {
        setRememberedRoom(conversationId);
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
  };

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
            className="h-9 gap-1.5 self-start rounded-lg bg-emerald-500 px-4 text-xs font-medium text-white shadow-xs hover:bg-emerald-600 sm:self-auto"
          >
            <MailPlus className="size-4" />
            <span>Invite Parent</span>
          </Button>
        )}
      </div>

      {/* Summary Metric Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Card className="rounded-xl border-border/70 bg-card/70 py-0 shadow-none">
          <div className="flex flex-row items-center gap-4 px-5 py-4">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-emerald-500/20 bg-emerald-500/10 text-emerald-500">
              <Users className="size-5" />
            </div>
            <div className="flex min-w-0 flex-col">
              <p className="text-xs font-normal text-muted-foreground">
                Enrolled parents
              </p>
              <h3 className="mt-0.5 text-2xl font-bold tracking-tight text-foreground">
                {parentsQuery.isLoading ? (
                  <Skeleton className="h-7 w-10" />
                ) : (
                  parents.length
                )}
              </h3>
            </div>
          </div>
        </Card>

        <Card className="rounded-xl border-border/70 bg-card/70 py-0 shadow-none">
          <div className="flex flex-row items-center gap-4 px-5 py-4">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-primary/20 bg-primary/10 text-primary">
              <GraduationCap className="size-5" />
            </div>
            <div className="flex min-w-0 flex-col">
              <p className="text-xs font-normal text-muted-foreground">
                Enrolled children
              </p>
              <h3 className="mt-0.5 text-2xl font-bold tracking-tight text-foreground">
                {parentsQuery.isLoading ? (
                  <Skeleton className="h-7 w-10" />
                ) : (
                  totalChildrenCount
                )}
              </h3>
            </div>
          </div>
        </Card>

        <Card className="rounded-xl border-border/70 bg-card/70 py-0 shadow-none">
          <div className="flex flex-row items-center gap-4 px-5 py-4">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-amber-500/20 bg-amber-500/10 text-amber-500">
              <Clock className="size-5" />
            </div>
            <div className="flex min-w-0 flex-col">
              <p className="text-xs font-normal text-muted-foreground">
                Pending invitations
              </p>
              <h3 className="mt-0.5 text-2xl font-bold tracking-tight text-foreground">
                {invitationsQuery.isLoading ? (
                  <Skeleton className="h-7 w-10" />
                ) : (
                  pendingInvitesCount
                )}
              </h3>
            </div>
          </div>
        </Card>
      </div>

      {/* Tabs: Enrolled Parents vs Invitations */}
      <Tabs
        value={activeTab}
        onValueChange={(v) => setActiveTab(v as "parents" | "invitations")}
        className="space-y-4"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <TabsList>
            <TabsTrigger value="parents" className="gap-1.5 text-xs">
              <Users className="size-3.5" />
              Enrolled Parents ({parents.length})
            </TabsTrigger>
            <TabsTrigger value="invitations" className="gap-1.5 text-xs">
              <MailPlus className="size-3.5" />
              Invitations ({invitations.length})
            </TabsTrigger>
          </TabsList>

          {activeTab === "parents" && (
            <div className="relative w-full sm:w-72">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search parents or children..."
                className="h-9 pl-8 text-xs"
              />
            </div>
          )}
        </div>

        <TabsContent value="parents">
          <Card className="overflow-hidden border-border/70">
            {parentsQuery.isLoading ? (
              <div className="space-y-3 p-5">
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
              </div>
            ) : filteredParents.length === 0 ? (
              <div className="flex flex-col items-center justify-center px-4 py-14 text-center">
                <Users className="mb-3 size-9 text-muted-foreground/50" />
                <p className="text-sm font-semibold text-foreground">
                  {search.trim()
                    ? "No matching parents found"
                    : "No parents enrolled yet"}
                </p>
                <p className="mt-1 max-w-sm text-xs text-muted-foreground">
                  {search.trim()
                    ? "Try a different name or email address."
                    : "Send a direct enrollment invitation to onboard your existing clients and automatically place their children into classrooms."}
                </p>
                {!search.trim() && organizationId && (
                  <Button
                    size="sm"
                    onClick={() => setIsInviteOpen(true)}
                    className="mt-4 gap-1.5"
                  >
                    <MailPlus className="size-4" />
                    Invite First Parent
                  </Button>
                )}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Parent</TableHead>
                      <TableHead>Children & Classrooms</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Joined</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredParents.map((parent) => {
                      const fullName =
                        `${parent.firstName} ${parent.lastName}`.trim() ||
                        parent.email;
                      const initials =
                        `${parent.firstName?.[0] ?? ""}${parent.lastName?.[0] ?? ""}`.toUpperCase() ||
                        "P";
                      const isMessaging =
                        messagingParentId === parent.parentUserId;

                      return (
                        <TableRow key={parent.parentUserId}>
                          <TableCell>
                            <div className="flex items-center gap-3">
                              <Avatar className="size-9">
                                {parent.avatarUrl && (
                                  <AvatarImage
                                    src={parent.avatarUrl}
                                    alt={fullName}
                                  />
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
                                  {parent.phoneNumber
                                    ? ` • ${parent.phoneNumber}`
                                    : ""}
                                </p>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            {parent.children.length === 0 ? (
                              <span className="text-xs text-muted-foreground">
                                No children linked
                              </span>
                            ) : (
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
                            )}
                          </TableCell>
                          <TableCell>
                            {parent.activeSubscriptionsCount > 0 ? (
                              <Badge
                                variant="outline"
                                className="border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                              >
                                Active ({parent.activeSubscriptionsCount})
                              </Badge>
                            ) : (
                              <Badge variant="outline">Enrolled</Badge>
                            )}
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground">
                            {new Date(parent.joinedAt).toLocaleDateString()}
                          </TableCell>
                          <TableCell className="text-right">
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={isMessaging}
                              onClick={() =>
                                handleMessageParent(
                                  parent.parentUserId,
                                  fullName,
                                )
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
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            )}
          </Card>
        </TabsContent>

        <TabsContent value="invitations">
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
