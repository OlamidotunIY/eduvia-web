/**
 * Purpose:
 *   Displays the automatically resolved curriculum profile (including `gradingModel`)
 *   inside the Create Classroom dialog based on `(countryCode | jurisdictionCode, platformSubjectId)`.
 *
 * What it deliberately does NOT do:
 *   - Never renders a manual curriculum picker or asks for a grade level.
 */

import { useEffect, useState } from "react";
import { BookOpen, Loader2 } from "lucide-react";
import { curriculumApi } from "@/features/curriculum/infrastructure/rest/curriculum.api";
import { Badge } from "@/shared/ui/badge";

interface ResolvedCurriculumPreviewProps {
  platformSubjectId?: string | null;
  countryCode?: string;
  jurisdictionCode?: string;
}

export function ResolvedCurriculumPreview({
  platformSubjectId,
  countryCode,
  jurisdictionCode,
}: ResolvedCurriculumPreviewProps) {
  const [state, setState] = useState<{
    loading: boolean;
    label: string | null;
    gradingModel: string | null;
  }>({ loading: false, label: null, gradingModel: null });

  const trimmedCountry = countryCode?.trim().toUpperCase() || undefined;
  const trimmedJurisdiction =
    jurisdictionCode?.trim().toUpperCase() || undefined;

  useEffect(() => {
    if (!platformSubjectId || (!trimmedCountry && !trimmedJurisdiction)) {
      setState({ loading: false, label: null, gradingModel: null });
      return;
    }

    let cancelled = false;
    setState((prev) => ({ ...prev, loading: true }));

    curriculumApi
      .resolveCurriculum({
        platformSubjectId,
        countryCode: trimmedCountry,
        jurisdictionCode: trimmedJurisdiction,
      })
      .then((res) => {
        if (cancelled) return;
        setState({
          loading: false,
          label: res?.curriculum.name ?? null,
          gradingModel: res?.curriculum.gradingModel ?? null,
        });
      })
      .catch(() => {
        if (cancelled) return;
        setState({ loading: false, label: null, gradingModel: null });
      });

    return () => {
      cancelled = true;
    };
  }, [platformSubjectId, trimmedCountry, trimmedJurisdiction]);

  if (!platformSubjectId || (!trimmedCountry && !trimmedJurisdiction)) {
    return null;
  }

  if (state.loading) {
    return (
      <div className="flex items-center gap-2 rounded-lg bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
        <Loader2 className="size-3.5 animate-spin" />
        <span>Resolving curriculum…</span>
      </div>
    );
  }

  if (!state.label) {
    return (
      <div className="rounded-lg bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
        No active platform curriculum mapped for this subject and region yet.
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-primary/5 px-3 py-2 text-xs">
      <div className="flex items-center gap-2 text-foreground">
        <BookOpen className="size-3.5 text-primary" />
        <span className="font-medium">Auto-resolved: {state.label}</span>
      </div>
      {state.gradingModel ? (
        <Badge variant="secondary" className="text-[10px] capitalize">
          {state.gradingModel}
        </Badge>
      ) : null}
    </div>
  );
}
