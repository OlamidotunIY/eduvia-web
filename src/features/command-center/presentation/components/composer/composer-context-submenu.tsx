import { useMemo, useState } from "react";
import { Loader2Icon } from "lucide-react";
import { useAssessmentsQuery } from "@/features/assessment";
import {
  useClassroomsQuery,
  useOrganizationCalendarLessonsQuery,
} from "@/features/classroom";
import { useCurriculumOverviewQuery } from "@/features/curriculum";
import { useOrgReportsQuery } from "@/features/lesson-reports";
import { useQuestionsQuery } from "@/features/question";
import { useOrgStudentsProgressQuery } from "@/features/student-progress";
import { useOrganizationSubjectsQuery } from "@/features/subject";
import type { ContextAttachment } from "@/shared/domain";
import {
  DropdownMenuCheckboxItem,
  DropdownMenuItem,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
} from "@/shared/ui/dropdown-menu";
import { CONTEXT_CATEGORY_META } from "./composer-context-meta";

interface CategoryProps {
  orgId?: string;
  selectedContexts: ContextAttachment[];
  onToggleContext: (ctx: ContextAttachment) => void;
}

interface ContextCategoryMenuProps {
  category: ContextAttachment["category"];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  items: ContextAttachment[];
  isLoading: boolean;
  selectedContexts: ContextAttachment[];
  onToggleContext: (ctx: ContextAttachment) => void;
}

function ContextCategoryMenu({
  category,
  open,
  onOpenChange,
  items,
  isLoading,
  selectedContexts,
  onToggleContext,
}: ContextCategoryMenuProps) {
  const meta = CONTEXT_CATEGORY_META[category];
  const Icon = meta.icon;

  return (
    <DropdownMenuSub open={open} onOpenChange={onOpenChange}>
      <DropdownMenuSubTrigger className="gap-2">
        <Icon className="size-4 text-muted-foreground" />
        <span>{meta.label}</span>
      </DropdownMenuSubTrigger>
      <DropdownMenuSubContent className="w-64 max-h-64 overflow-y-auto scrollbar-thin">
        {isLoading ? (
          <DropdownMenuItem disabled className="gap-2 text-muted-foreground">
            <Loader2Icon className="size-3.5 animate-spin" />
            <span>Loading {meta.label.toLowerCase()}…</span>
          </DropdownMenuItem>
        ) : items.length === 0 ? (
          <DropdownMenuItem disabled className="text-muted-foreground">
            {meta.emptyLabel}
          </DropdownMenuItem>
        ) : (
          items.map((item) => {
            const isSelected = selectedContexts.some(
              (c) => c.category === item.category && c.id === item.id,
            );
            return (
              <DropdownMenuCheckboxItem
                key={`${item.category}-${item.id}`}
                checked={isSelected}
                onCheckedChange={() => onToggleContext(item)}
              >
                <span className="truncate">{item.label}</span>
              </DropdownMenuCheckboxItem>
            );
          })
        )}
      </DropdownMenuSubContent>
    </DropdownMenuSub>
  );
}

function ClassroomContextSub(props: CategoryProps) {
  const [open, setOpen] = useState(false);
  const query = useClassroomsQuery(open ? props.orgId : undefined);
  const items = useMemo<ContextAttachment[]>(
    () =>
      (query.data ?? []).slice(0, 30).map((c) => ({
        id: c.id,
        label: c.name,
        category: "classroom",
        metadata: { status: c.status },
      })),
    [query.data],
  );
  return (
    <ContextCategoryMenu
      category="classroom"
      open={open}
      onOpenChange={setOpen}
      items={items}
      isLoading={query.isLoading}
      selectedContexts={props.selectedContexts}
      onToggleContext={props.onToggleContext}
    />
  );
}

function createDefaultLessonRange(): { fromDate: string; toDate: string } {
  const now = Date.now();
  const thirtyDaysMs = 30 * 24 * 60 * 60 * 1000;
  return {
    fromDate: new Date(now - thirtyDaysMs).toISOString(),
    toDate: new Date(now + thirtyDaysMs).toISOString(),
  };
}

function LessonContextSub(props: CategoryProps) {
  const [open, setOpen] = useState(false);
  const [lessonRange] = useState(createDefaultLessonRange);
  const classroomsQuery = useClassroomsQuery(open ? props.orgId : undefined);
  const lessonsQuery = useOrganizationCalendarLessonsQuery(
    open ? props.orgId : undefined,
    lessonRange,
  );
  const items = useMemo<ContextAttachment[]>(() => {
    const classroomNames = new Map(
      (classroomsQuery.data ?? []).map((c) => [c.id, c.name]),
    );
    return (lessonsQuery.data ?? []).slice(0, 30).map((lesson) => ({
      id: lesson.id,
      label: `${classroomNames.get(lesson.classroomId) ?? "Lesson"} · ${lesson.getFormattedTime()}`,
      category: "lesson",
      metadata: {
        classroomId: lesson.classroomId,
        scheduledAt: lesson.scheduledAt,
        status: lesson.status,
      },
    }));
  }, [classroomsQuery.data, lessonsQuery.data]);
  return (
    <ContextCategoryMenu
      category="lesson"
      open={open}
      onOpenChange={setOpen}
      items={items}
      isLoading={lessonsQuery.isLoading}
      selectedContexts={props.selectedContexts}
      onToggleContext={props.onToggleContext}
    />
  );
}

function CurriculumContextSub(props: CategoryProps) {
  const [open, setOpen] = useState(false);
  const query = useCurriculumOverviewQuery(open ? props.orgId : undefined);
  const items = useMemo<ContextAttachment[]>(
    () =>
      (query.data?.curricula ?? []).slice(0, 30).map((curriculum) => ({
        id: curriculum.id,
        label: curriculum.shortCode
          ? `${curriculum.name} (${curriculum.shortCode})`
          : curriculum.name,
        category: "curriculum",
        metadata: { shortCode: curriculum.shortCode },
      })),
    [query.data],
  );
  return (
    <ContextCategoryMenu
      category="curriculum"
      open={open}
      onOpenChange={setOpen}
      items={items}
      isLoading={query.isLoading}
      selectedContexts={props.selectedContexts}
      onToggleContext={props.onToggleContext}
    />
  );
}

function AssessmentContextSub(props: CategoryProps) {
  const [open, setOpen] = useState(false);
  const query = useAssessmentsQuery(open ? props.orgId : undefined);
  const items = useMemo<ContextAttachment[]>(
    () =>
      (query.data?.items ?? []).slice(0, 30).map((assessment) => {
        const roomPart = assessment.lesson?.classroomName
          ? ` · ${assessment.lesson.classroomName}`
          : "";
        return {
          id: assessment.id,
          label: `${assessment.getLearnerName()}${roomPart} (${assessment.getScoreDisplay()})`,
          category: "assessment",
        };
      }),
    [query.data],
  );
  return (
    <ContextCategoryMenu
      category="assessment"
      open={open}
      onOpenChange={setOpen}
      items={items}
      isLoading={query.isLoading}
      selectedContexts={props.selectedContexts}
      onToggleContext={props.onToggleContext}
    />
  );
}

function SubjectContextSub(props: CategoryProps) {
  const [open, setOpen] = useState(false);
  const query = useOrganizationSubjectsQuery(open ? props.orgId : undefined);
  const items = useMemo<ContextAttachment[]>(
    () =>
      (query.data ?? []).slice(0, 30).map((subject) => ({
        id: subject.id,
        label: subject.name,
        category: "subject",
      })),
    [query.data],
  );
  return (
    <ContextCategoryMenu
      category="subject"
      open={open}
      onOpenChange={setOpen}
      items={items}
      isLoading={query.isLoading}
      selectedContexts={props.selectedContexts}
      onToggleContext={props.onToggleContext}
    />
  );
}

function QuestionContextSub(props: CategoryProps) {
  const [open, setOpen] = useState(false);
  const query = useQuestionsQuery(open ? props.orgId : undefined);
  const items = useMemo<ContextAttachment[]>(
    () =>
      (query.data ?? []).slice(0, 30).map((question) => {
        const rawStem = question.stem.trim();
        const label =
          rawStem.length > 52
            ? `${rawStem.slice(0, 52)}…`
            : rawStem || `${question.subject} · ${question.getTypeLabel()}`;
        return {
          id: question.id,
          label,
          category: "question",
          metadata: {
            subject: question.subject,
            type: question.getTypeLabel(),
          },
        };
      }),
    [query.data],
  );
  return (
    <ContextCategoryMenu
      category="question"
      open={open}
      onOpenChange={setOpen}
      items={items}
      isLoading={query.isLoading}
      selectedContexts={props.selectedContexts}
      onToggleContext={props.onToggleContext}
    />
  );
}

function ReportContextSub(props: CategoryProps) {
  const [open, setOpen] = useState(false);
  const query = useOrgReportsQuery(open ? props.orgId : undefined);
  const items = useMemo<ContextAttachment[]>(
    () =>
      (query.data?.reports ?? []).slice(0, 30).map((report) => ({
        id: report.id,
        label: [report.studentName, report.classroomName, report.subjectName]
          .filter(Boolean)
          .join(" · "),
        category: "report",
      })),
    [query.data],
  );
  return (
    <ContextCategoryMenu
      category="report"
      open={open}
      onOpenChange={setOpen}
      items={items}
      isLoading={query.isLoading}
      selectedContexts={props.selectedContexts}
      onToggleContext={props.onToggleContext}
    />
  );
}

function StudentContextSub(props: CategoryProps) {
  const [open, setOpen] = useState(false);
  const query = useOrgStudentsProgressQuery(open ? props.orgId : undefined);
  const items = useMemo<ContextAttachment[]>(
    () =>
      (query.data?.students ?? []).slice(0, 30).map((student) => {
        const fullName = `${student.firstName} ${student.lastName}`.trim();
        return {
          id: student.studentId,
          label: student.gradeLevel
            ? `${fullName} · ${student.gradeLevel}`
            : fullName,
          category: "student",
        };
      }),
    [query.data],
  );
  return (
    <ContextCategoryMenu
      category="student"
      open={open}
      onOpenChange={setOpen}
      items={items}
      isLoading={query.isLoading}
      selectedContexts={props.selectedContexts}
      onToggleContext={props.onToggleContext}
    />
  );
}

/** Cascading category submenus exposing live Eduvia workspace entities. */
export function ComposerContextSubmenu(props: CategoryProps) {
  return (
    <>
      <ClassroomContextSub {...props} />
      <LessonContextSub {...props} />
      <CurriculumContextSub {...props} />
      <AssessmentContextSub {...props} />
      <SubjectContextSub {...props} />
      <QuestionContextSub {...props} />
      <ReportContextSub {...props} />
      <StudentContextSub {...props} />
    </>
  );
}
