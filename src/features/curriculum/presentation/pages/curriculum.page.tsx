import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { BookOpen, ShieldAlert } from "lucide-react";
import { curriculumDetailRoute } from "@/shared/constant/routes.constants";
import type { CurriculumProfileSummary } from "@/shared/domain";
import { sessionStore } from "@/shared/store";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/shared/ui/empty";
import { useCurriculumOverviewQuery, usePlatformCurriculaQuery } from "../../application";
import { CurriculaTable } from "../components/curricula-table";

export function CurriculumPage() {
  const navigate = useNavigate();
  const currentUser = sessionStore((state) => state.currentUser);
  const isPlatformAdmin = currentUser?.user.userType === "admin";
  const organizationId = currentUser?.activeOrganization?.id;
  const permissions = currentUser?.activeOrganization?.permissions ?? [];
  const canRead = isPlatformAdmin || permissions.includes("curriculum:read");
  const overviewQuery = useCurriculumOverviewQuery(
    isPlatformAdmin ? undefined : organizationId,
  );
  const platformCurriculaQuery = usePlatformCurriculaQuery(isPlatformAdmin);
  const activeQuery = isPlatformAdmin ? platformCurriculaQuery : overviewQuery;

  const curricula = useMemo(
    () =>
      isPlatformAdmin
        ? (platformCurriculaQuery.data ?? [])
        : (overviewQuery.data?.curricula ?? []),
    [isPlatformAdmin, overviewQuery.data?.curricula, platformCurriculaQuery.data],
  );

  const openCurriculum = (curriculum: CurriculumProfileSummary) => {
    navigate(curriculumDetailRoute(curriculum.id));
  };

  if (!isPlatformAdmin && !organizationId) {
    return (
      <Empty className="py-20">
        <EmptyMedia variant="icon">
          <BookOpen className="size-6 text-muted-foreground" />
        </EmptyMedia>
        <EmptyHeader>
          <EmptyTitle>No active organization</EmptyTitle>
          <EmptyDescription>
            Select an organization to view the curriculum standards relevant to its learners.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  if (!canRead) {
    return (
      <section className="mx-auto flex max-w-xl flex-col items-center py-20 text-center">
        <div className="flex size-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
          <ShieldAlert className="size-6" />
        </div>
        <h1 className="mt-4 font-heading text-2xl font-bold">Curriculum access restricted</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Your organization role does not include curriculum access.
        </p>
      </section>
    );
  }

  return (
    <div className="flex min-h-0 w-full flex-1 flex-col gap-6">
      <CurriculaTable
        curricula={curricula}
        isLoading={activeQuery.isLoading}
        isRefreshing={activeQuery.isRefetching}
        onRefresh={() => activeQuery.refetch()}
        onViewCurriculum={openCurriculum}
      />
    </div>
  );
}
