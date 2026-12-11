import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { BookOpen, ShieldAlert } from "lucide-react";
import { useMainHeaderSlot } from "@/app/shell/main/header";
import { curriculumDetailRoute } from "@/shared/constant/routes.constants";
import type { CurriculumProfileSummary, CurriculumSearchResult } from "@/shared/domain";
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
import { CurriculumMainHeader } from "../components/curriculum-main-header";
import { CurriculumSearchDialog } from "../components/curriculum-search-dialog";

export function CurriculumPage() {
  const navigate = useNavigate();
  const { element: headerSlot } = useMainHeaderSlot();
  const currentUser = sessionStore((state) => state.currentUser);
  const isPlatformAdmin = currentUser?.user.userType === "admin";
  const organizationId = currentUser?.activeOrganization?.id;
  const permissions = currentUser?.activeOrganization?.permissions ?? [];
  const canRead = isPlatformAdmin || permissions.includes("curriculum:read");
  const [searchOpen, setSearchOpen] = useState(false);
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

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (
        event.key === "/" &&
        !["INPUT", "TEXTAREA", "SELECT"].includes(
          (event.target as HTMLElement)?.tagName,
        )
      ) {
        event.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const openCurriculum = (curriculum: CurriculumProfileSummary) => {
    navigate(curriculumDetailRoute(curriculum.id));
  };

  const selectSearchResult = (result: CurriculumSearchResult) => {
    navigate(curriculumDetailRoute(result.curriculumId));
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
    <>
      <CurriculumMainHeader
        headerSlot={headerSlot}
        onOpenSearch={() => setSearchOpen(true)}
      />

      <div className="flex min-h-0 w-full flex-1 flex-col gap-6">
        <CurriculaTable
          curricula={curricula}
          isLoading={activeQuery.isLoading}
          isRefreshing={activeQuery.isRefetching}
          onRefresh={() => activeQuery.refetch()}
          onViewCurriculum={openCurriculum}
        />
      </div>

      <CurriculumSearchDialog
        open={searchOpen}
        onOpenChange={setSearchOpen}
        organizationId={organizationId}
        isPlatformAdmin={isPlatformAdmin}
        onSelectResult={selectSearchResult}
      />
    </>
  );
}
