import { useMemo } from "react";
import { useLocation, useParams } from "react-router-dom";
import type { UiContextSnapshotDto } from "@/shared/api/generated";
import { aiDrawerStore, sessionStore } from "@/shared/store";

function deriveViewId(pathname: string): string {
  if (pathname === "/" || pathname.startsWith("/dashboard")) return "dashboard";
  if (pathname.startsWith("/command-center")) return "command_center";
  if (/^\/lessons\/[^/]+\/board/.test(pathname)) return "lesson_board";
  if (/^\/lessons\/[^/]+/.test(pathname)) return "lesson_detail";
  if (/^\/classrooms\/[^/]+/.test(pathname)) return "classroom_detail";
  if (pathname.startsWith("/classrooms")) return "classrooms";
  if (pathname.startsWith("/calendar")) return "calendar";
  if (pathname.startsWith("/assessments")) return "assessments";
  if (pathname.startsWith("/questions")) return "questions";
  if (pathname.startsWith("/curriculum")) return "curriculum";
  if (pathname.startsWith("/lesson-reports")) return "lesson_reports";
  if (pathname.startsWith("/student-progress")) return "student_progress";
  if (pathname.startsWith("/messages")) return "messages";
  if (pathname.startsWith("/organization")) return "organization";
  return "workspace";
}

export function useUiContext(): UiContextSnapshotDto {
  const { pathname } = useLocation();
  const params = useParams();
  const orgId = sessionStore((state) => state.currentUser?.activeOrganization?.id);
  const selectedBoardObjectIds = aiDrawerStore(
    (state) => state.selectedBoardObjectIds,
  );

  return useMemo(() => {
    const activeEntityIds: Record<string, string> = {};
    if (orgId) activeEntityIds.organizationId = orgId;
    for (const [key, value] of Object.entries(params)) {
      if (value) activeEntityIds[key] = value;
    }

    return {
      currentViewId: deriveViewId(pathname),
      currentRoute: pathname,
      activeEntityIds,
      ...(selectedBoardObjectIds.length > 0 ? { selectedBoardObjectIds } : {}),
    };
  }, [orgId, params, pathname, selectedBoardObjectIds]);
}
