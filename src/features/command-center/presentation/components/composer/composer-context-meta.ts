import {
  BookOpenIcon,
  CalendarClockIcon,
  ClipboardCheckIcon,
  FileBarChart2Icon,
  GraduationCapIcon,
  HelpCircleIcon,
  LayersIcon,
  SchoolIcon,
  type LucideIcon,
} from "lucide-react";
import type { ContextAttachment } from "@/shared/domain";

export interface ContextCategoryMeta {
  label: string;
  emptyLabel: string;
  icon: LucideIcon;
}

export const CONTEXT_CATEGORY_META: Record<
  ContextAttachment["category"],
  ContextCategoryMeta
> = {
  classroom: {
    label: "Classrooms",
    emptyLabel: "No classrooms yet",
    icon: SchoolIcon,
  },
  lesson: {
    label: "Lessons",
    emptyLabel: "No upcoming or recent lessons",
    icon: CalendarClockIcon,
  },
  curriculum: {
    label: "Curriculums",
    emptyLabel: "No curriculums assigned",
    icon: BookOpenIcon,
  },
  assessment: {
    label: "Assessments",
    emptyLabel: "No assessments found",
    icon: ClipboardCheckIcon,
  },
  question: {
    label: "Questions",
    emptyLabel: "No questions in bank",
    icon: HelpCircleIcon,
  },
  subject: {
    label: "Subjects",
    emptyLabel: "No subjects configured",
    icon: LayersIcon,
  },
  report: {
    label: "Lesson Reports",
    emptyLabel: "No lesson reports yet",
    icon: FileBarChart2Icon,
  },
  student: {
    label: "Students",
    emptyLabel: "No students enrolled",
    icon: GraduationCapIcon,
  },
};
