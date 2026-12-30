/**
 * Purpose:
 *   Read-only list component rendering platform-seeded `StrandLessonGuide` records
 *   loaded from `GET /curricula/strands/guides?nodeIds=...`.
 *
 * What it deliberately does NOT do:
 *   - Does not provide editing controls (guides are platform-seeded and read-only).
 */

import { useEffect, useState } from "react";
import { BookOpenCheck, Loader2 } from "lucide-react";
import { curriculumApi } from "@/features/curriculum/infrastructure/rest/curriculum.api";
import { Badge } from "@/shared/ui/badge";

interface StrandGuideItem {
  id: string;
  curriculumNodeId: string;
  title: string;
  summary: string | null;
  objectives: string[] | null;
  teachingSteps: Array<{ step: number; title: string; durationMins?: number }> | null;
  version: number;
}

interface StrandLessonGuidesListProps {
  strandNodeIds: string[];
}

export function StrandLessonGuidesList({
  strandNodeIds,
}: StrandLessonGuidesListProps) {
  const [guides, setGuides] = useState<StrandGuideItem[]>([]);
  const [loading, setLoading] = useState(false);
  const key = strandNodeIds.slice().sort().join(",");

  useEffect(() => {
    if (!key) {
      setGuides([]);
      return;
    }
    let cancelled = false;
    setLoading(true);
    curriculumApi
      .getStrandGuides(key.split(","))
      .then((data) => {
        if (!cancelled) setGuides(data);
      })
      .catch(() => {
        if (!cancelled) setGuides([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [key]);

  if (!key) return null;
  if (loading) {
    return (
      <div className="flex items-center gap-2 rounded-lg bg-muted/40 p-3 text-xs text-muted-foreground">
        <Loader2 className="size-3.5 animate-spin" />
        <span>Loading strand lesson guides…</span>
      </div>
    );
  }
  if (guides.length === 0) return null;

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground">
          <BookOpenCheck className="size-3.5 text-primary" />
          Platform Strand Guides
        </span>
        <Badge variant="outline" className="text-[10px]">
          Read-only
        </Badge>
      </div>
      {guides.map((guide) => (
        <div
          key={guide.id}
          className="space-y-1.5 rounded-lg bg-muted/40 p-3 text-xs"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-foreground">{guide.title}</span>
            <span className="text-[10px] text-muted-foreground">
              v{guide.version}
            </span>
          </div>
          {guide.summary ? (
            <p className="text-[11px] text-muted-foreground">{guide.summary}</p>
          ) : null}
          {guide.objectives && guide.objectives.length > 0 ? (
            <ul className="list-disc space-y-0.5 pl-4 text-[11px] text-foreground/90">
              {guide.objectives.map((obj, idx) => (
                <li key={idx}>{obj}</li>
              ))}
            </ul>
          ) : null}
          {guide.teachingSteps && guide.teachingSteps.length > 0 ? (
            <div className="flex flex-wrap gap-1 pt-1">
              {guide.teachingSteps.map((s) => (
                <Badge key={s.step} variant="secondary" className="text-[10px]">
                  {s.step}. {s.title}
                  {s.durationMins ? ` (${s.durationMins}m)` : ""}
                </Badge>
              ))}
            </div>
          ) : null}
        </div>
      ))}
    </div>
  );
}
