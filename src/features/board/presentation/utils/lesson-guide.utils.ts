/**
 * Purpose: Pure serialization and parsing helpers for structured lesson guides inside BoardPlanDrawerContent.
 * Responsibilities: Defines WorkedExampleItem and StructuredLessonGuide types and safely parses/serializes guide JSON from plan.teachingNotes.
 * Non-responsibilities: Does not render UI or trigger mutations.
 * Collaborators: board-plan-panel.tsx.
 */
import type { LessonPlan } from "@/shared/domain";

export interface WorkedExampleItem {
  id: string;
  prompt: string;
  solution: string;
}

export interface StructuredLessonGuide {
  version: 2;
  topicTitle: string;
  curriculumLevel: string;
  conceptNotes: string;
  workedExamples: WorkedExampleItem[];
  classworkNotes: string;
  assignmentNotes: string;
}

const GUIDE_PREFIX = "__EDUVIA_GUIDE_V2__:";

export function parseGuideFromPlan(plan: LessonPlan): StructuredLessonGuide {
  const raw = plan.teachingNotes ?? "";
  if (raw.startsWith(GUIDE_PREFIX)) {
    try {
      const parsed = JSON.parse(
        raw.slice(GUIDE_PREFIX.length),
      ) as Partial<StructuredLessonGuide>;
      return {
        version: 2,
        topicTitle: parsed.topicTitle ?? plan.topicsCovered[0] ?? "",
        curriculumLevel: parsed.curriculumLevel ?? "",
        conceptNotes: parsed.conceptNotes ?? "",
        workedExamples: Array.isArray(parsed.workedExamples)
          ? parsed.workedExamples
          : [],
        classworkNotes: parsed.classworkNotes ?? "",
        assignmentNotes: parsed.assignmentNotes ?? plan.homeworkDescription ?? "",
      };
    } catch {
      // Fall through to legacy plain-text hydration
    }
  }
  return {
    version: 2,
    topicTitle: plan.topicsCovered[0] ?? "",
    curriculumLevel: "",
    conceptNotes: raw,
    workedExamples: [],
    classworkNotes: "",
    assignmentNotes: plan.homeworkDescription ?? "",
  };
}

export function serializeGuide(guide: StructuredLessonGuide): string {
  return `${GUIDE_PREFIX}${JSON.stringify(guide)}`;
}
