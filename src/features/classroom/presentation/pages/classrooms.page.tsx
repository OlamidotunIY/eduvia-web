import { useCallback, useMemo, useState } from "react";
import { Plus } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/shared/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/shared/ui/alert-dialog";
import { classroomRoute } from "@/shared/constant/routes.constants";
import { sessionStore } from "@/shared/store";
import type { Classroom } from "@/shared/domain";
import { useOrganizationMembersQuery } from "@/features/organization";
import {
  useClassroomsQuery,
  useCreateClassroomMutation,
  useOrganizationSubjectsQuery,
  useAddLearnerMutation,
  useLearnerCandidatesQuery,
  useCloseClassroomMutation,
  useDeleteClassroomMutation,
  usePauseClassroomMutation,
  useClassroomStudentsMap,
} from "../../application";
import { CreateClassroomDialog } from "../components/create-classroom-dialog";
import { AddLearnerDialog } from "../components/classroom-action-dialogs";
import { ClassroomsTable } from "../components/classrooms-table";

export function ClassroomsPage() {
  const navigate = useNavigate();
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [learnerClassroom, setLearnerClassroom] = useState<Classroom | null>(
    null,
  );
  const [lifecycleAction, setLifecycleAction] = useState<{
    classroom: Classroom;
    action: "pause" | "close" | "delete";
  } | null>(null);
  const currentUser = sessionStore((state) => state.currentUser);
  const organizationId = currentUser?.activeOrganization?.id;
  const permissions = currentUser?.activeOrganization?.permissions ?? [];
  const classrooms = useClassroomsQuery(organizationId);
  const subjects = useOrganizationSubjectsQuery(organizationId);
  const createClassroom = useCreateClassroomMutation(organizationId);
  const pauseClassroom = usePauseClassroomMutation(organizationId);
  const closeClassroom = useCloseClassroomMutation(organizationId);
  const deleteClassroom = useDeleteClassroomMutation(organizationId);
  const addLearnerMutation = useAddLearnerMutation(
    organizationId,
    learnerClassroom?.id,
  );
  const learnerCandidates = useLearnerCandidatesQuery(
    organizationId,
    learnerClassroom?.id,
  );
  const canCreate = permissions.includes("classrooms:create");
  const canReadMembers = permissions.includes("members:read");
  const membersQuery = useOrganizationMembersQuery(
    canReadMembers ? organizationId : undefined,
  );
  const classroomItems = useMemo(() => classrooms.data ?? [], [classrooms.data]);
  const studentsByClassroom = useClassroomStudentsMap(
    organizationId,
    classroomItems,
  );
  const currentUserId = currentUser?.user.id;
  const currentUserFirstName = currentUser?.user.firstName;
  const currentUserLastName = currentUser?.user.lastName;
  const currentUserEmail = currentUser?.user.email;
  const currentUserImage = currentUser?.user.image ?? null;

  const teachersById = useMemo(() => {
    const map = new Map<string, { name: string; imageUrl: string | null }>();
    for (const member of membersQuery.data ?? []) {
      map.set(member.userId, {
        name: member.getDisplayName(),
        imageUrl: member.avatarUrl ?? member.image ?? null,
      });
    }
    if (currentUserId && !map.has(currentUserId)) {
      const fullName =
        `${currentUserFirstName ?? ""} ${currentUserLastName ?? ""}`.trim() ||
        currentUserEmail ||
        "You";
      map.set(currentUserId, {
        name: fullName,
        imageUrl: currentUserImage,
      });
    }
    return map;
  }, [
    currentUserEmail,
    currentUserFirstName,
    currentUserId,
    currentUserImage,
    currentUserLastName,
    membersQuery.data,
  ]);

  const openClassroom = useCallback(
    (classroom: Classroom) => navigate(classroomRoute(classroom.id)),
    [navigate],
  );
  const manageStudents = useCallback(
    (classroom: Classroom) => setLearnerClassroom(classroom),
    [],
  );
  const createAction = (
    <Button
      className="h-10 rounded-lg px-5 text-sm font-semibold"
      disabled={!canCreate}
      title={
        canCreate
          ? undefined
          : "You need classroom creation permission to create a classroom."
      }
      onClick={() => setIsCreateOpen(true)}
    >
      <Plus className="size-4" />
      Create classroom
    </Button>
  );
  const canUpdate = permissions.includes("classrooms:update");

  if (!organizationId) {
    return (
      <section className="mx-auto flex max-w-xl flex-col items-start py-16">
        <p className="text-sm font-medium text-primary">Classrooms</p>
        <h1 className="mt-2 font-sans text-3xl font-bold">
          Choose an organization first
        </h1>
        <p className="mt-3 text-muted-foreground">
          A classroom belongs to an organization. Select one from the workspace
          switcher, then return here.
        </p>
      </section>
    );
  }

  return (
    <section className="flex min-h-0 w-full flex-1 flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-sans text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            All classrooms
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Organize and manage your teaching spaces.
          </p>
        </div>
        {createAction}
      </div>
      {classrooms.error ? (
        <p className="rounded-lg border border-destructive/20 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {classrooms.error instanceof Error
            ? classrooms.error.message
            : "We could not load classrooms."}
        </p>
      ) : null}
      {subjects.error ? (
        <p className="rounded-lg border border-amber-500/20 bg-amber-500/10 px-4 py-3 text-sm text-amber-700 dark:text-amber-400">
          Subjects could not be loaded. Classroom names and schedules are still
          available.
        </p>
      ) : null}
      <ClassroomsTable
        classrooms={classroomItems}
        subjects={subjects.data ?? []}
        studentsByClassroom={studentsByClassroom}
        teachersById={teachersById}
        isLoading={classrooms.isPending}
        isReloading={classrooms.isFetching && !classrooms.isPending}
        onReload={() => void classrooms.refetch()}
        onOpen={openClassroom}
        onManageStudents={manageStudents}
        onPause={(classroom) =>
          setLifecycleAction({ classroom, action: "pause" })
        }
        onClose={(classroom) =>
          setLifecycleAction({ classroom, action: "close" })
        }
        onDelete={(classroom) =>
          setLifecycleAction({ classroom, action: "delete" })
        }
        canUpdate={canUpdate}
        emptyAction={createAction}
      />
      <CreateClassroomDialog
        open={isCreateOpen}
        onOpenChange={setIsCreateOpen}
        subjects={subjects.data ?? []}
        isSubmitting={createClassroom.isPending}
        error={
          createClassroom.error instanceof Error ? createClassroom.error : null
        }
        onSubmit={(input) =>
          createClassroom.mutate(
            {
              ...input,
              primaryTeacherId: currentUser!.user.id,
              recurrenceTimezone:
                Intl.DateTimeFormat().resolvedOptions().timeZone,
            },
            { onSuccess: () => setIsCreateOpen(false) },
          )
        }
      />
      <AddLearnerDialog
        open={Boolean(learnerClassroom)}
        onOpenChange={(open) => !open && setLearnerClassroom(null)}
        learners={learnerCandidates.data ?? []}
        isSubmitting={addLearnerMutation.isPending}
        onSubmit={(studentId) =>
          addLearnerMutation.mutate(studentId, {
            onSuccess: () => setLearnerClassroom(null),
          })
        }
      />
      <AlertDialog
        open={Boolean(lifecycleAction)}
        onOpenChange={(open) => !open && setLifecycleAction(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {lifecycleAction?.action === "delete"
                ? "Delete classroom permanently?"
                : lifecycleAction?.action === "close"
                  ? "Close classroom?"
                  : "Pause classroom?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {lifecycleAction?.action === "delete"
                ? `“${lifecycleAction.classroom.name}” and all of its lessons, boards, assignments, reports, and chat room will be removed permanently.`
                : lifecycleAction?.action === "close"
                  ? `“${lifecycleAction.classroom.name}” will be closed. Upcoming schedules will be cancelled while existing past lessons and boards remain viewable.`
                  : `“${lifecycleAction?.classroom.name}” will be paused until you reopen it from its classroom settings.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant={
                lifecycleAction?.action === "close" ||
                lifecycleAction?.action === "delete"
                  ? "destructive"
                  : "default"
              }
              disabled={
                pauseClassroom.isPending ||
                closeClassroom.isPending ||
                deleteClassroom.isPending
              }
              onClick={() => {
                if (!lifecycleAction) return;
                const mutation =
                  lifecycleAction.action === "delete"
                    ? deleteClassroom
                    : lifecycleAction.action === "close"
                      ? closeClassroom
                      : pauseClassroom;
                mutation.mutate(lifecycleAction.classroom.id, {
                  onSuccess: () => setLifecycleAction(null),
                });
              }}
            >
              {lifecycleAction?.action === "delete"
                ? "Delete classroom"
                : lifecycleAction?.action === "close"
                  ? "Close classroom"
                  : "Pause classroom"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
