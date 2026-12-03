import type { ContextAttachment } from "@/shared/domain";

export const AVAILABLE_CONTEXTS: ContextAttachment[] = [
  { id: "ctx-ss2a", label: "SS2A Mathematics", category: "classroom" },
  { id: "ctx-grade9", label: "Grade 9 Physics", category: "classroom" },
  { id: "ctx-alg4", label: "Unit 4 Quadratics", category: "curriculum" },
  { id: "ctx-today-lesson", label: "Thursday 4:00 PM Lesson", category: "lesson" },
  { id: "ctx-midterm", label: "Midterm Practice Bank", category: "assessment" },
  { id: "ctx-cohort", label: "Follow-up Learners (3)", category: "students" },
];
