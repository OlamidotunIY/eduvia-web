import { Check, Copy, Lock } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import {
  classroomRoute,
  lessonBoardRoute,
} from "@/shared/constant/routes.constants";
import type { ClassroomStudentRecord, LessonRecord } from "@/shared/domain";
import { Avatar, AvatarFallback } from "@/shared/ui/avatar";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";

const BOARD_MODE_LABEL: Record<string, string> = {
  teach: "Teach",
  classwork: "Classwork",
  assignment: "Assignment",
  review: "Review",
  locked: "Locked",
};

function formatDateTimeStamp(iso: string | null): string | null {
  if (!iso) return null;
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ""}${parts[parts.length - 1][0] ?? ""}`.toUpperCase();
}

interface LessonContextRailProps {
  lesson: LessonRecord;
  boardMode?: string | null;
  boardLocked?: boolean;
  teacherName: string;
  coverTeacherName?: string | null;
  activeStudents: ClassroomStudentRecord[];
}

export function LessonContextRail({
  lesson,
  boardMode,
  boardLocked = false,
  teacherName,
  coverTeacherName,
  activeStudents,
}: LessonContextRailProps) {
  const [copiedMeetLink, setCopiedMeetLink] = useState(false);

  return (
    <aside className="space-y-8 lg:col-span-4 lg:border-l lg:border-border/70 lg:pl-8">
      <div className="space-y-2.5">
        <h2 className="text-xs font-medium text-muted-foreground">
          Learning board
        </h2>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-foreground">
              {BOARD_MODE_LABEL[boardMode ?? "teach"] ?? "Teach"} mode
            </span>
            {boardLocked ? (
              <Badge variant="outline" className="gap-1 text-xs">
                <Lock className="size-3" /> Locked
              </Badge>
            ) : null}
          </div>
          <Link
            to={lessonBoardRoute(lesson.id)}
            className="text-xs font-medium text-primary hover:underline"
          >
            Open →
          </Link>
        </div>
      </div>

      <div className="space-y-3 border-t border-border/70 pt-6">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-medium text-muted-foreground">People</h2>
          <Link
            to={classroomRoute(lesson.classroomId)}
            className="text-xs font-medium text-primary hover:underline"
          >
            Classroom
          </Link>
        </div>

        <div className="space-y-2.5">
          <div className="flex items-center gap-2.5">
            <Avatar size="sm">
              <AvatarFallback>{getInitials(teacherName)}</AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-foreground">
                {teacherName}
              </p>
              <p className="text-xs text-muted-foreground">Assigned teacher</p>
            </div>
          </div>

          {coverTeacherName ? (
            <div className="flex items-center gap-2.5">
              <Avatar size="sm">
                <AvatarFallback>
                  {getInitials(coverTeacherName)}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-foreground">
                  {coverTeacherName}
                </p>
                <p className="text-xs text-primary">Cover teacher</p>
              </div>
            </div>
          ) : null}
        </div>

        <div className="pt-2">
          <p className="mb-2 text-xs text-muted-foreground tabular-nums">
            {activeStudents.length} learner
            {activeStudents.length === 1 ? "" : "s"}
          </p>
          {activeStudents.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              No enrolled learners yet.
            </p>
          ) : (
            <ul className="space-y-2">
              {activeStudents.slice(0, 8).map((student) => (
                <li
                  key={student.id}
                  className="flex items-center gap-2.5 text-sm"
                >
                  <Avatar size="sm">
                    <AvatarFallback>{student.getInitials()}</AvatarFallback>
                  </Avatar>
                  <span className="truncate text-foreground">
                    {student.getDisplayName()}
                  </span>
                </li>
              ))}
              {activeStudents.length > 8 ? (
                <li className="text-xs text-muted-foreground">
                  +{activeStudents.length - 8} more enrolled
                </li>
              ) : null}
            </ul>
          )}
        </div>
      </div>

      <div className="space-y-4 border-t border-border/70 pt-6">
        {lesson.meetLink ? (
          <div className="space-y-1.5">
            <h2 className="text-xs font-medium text-muted-foreground">
              Video call link
            </h2>
            <div className="flex items-center gap-2">
              <a
                href={lesson.meetLink}
                target="_blank"
                rel="noreferrer"
                className="min-w-0 flex-1 truncate text-xs text-primary hover:underline"
              >
                {lesson.meetLink}
              </a>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                className="h-7 px-2 text-xs"
                onClick={() => {
                  void navigator.clipboard.writeText(lesson.meetLink ?? "");
                  setCopiedMeetLink(true);
                  setTimeout(() => setCopiedMeetLink(false), 2000);
                }}
              >
                {copiedMeetLink ? (
                  <>
                    <Check className="size-3.5 text-emerald-600" /> Copied
                  </>
                ) : (
                  <>
                    <Copy className="size-3.5" /> Copy
                  </>
                )}
              </Button>
            </div>
          </div>
        ) : null}

        <div className="space-y-2">
          <h2 className="text-xs font-medium text-muted-foreground">
            Timeline
          </h2>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs tabular-nums">
            <div>
              <dt className="text-muted-foreground">Scheduled</dt>
              <dd className="font-medium text-foreground">
                {formatDateTimeStamp(lesson.scheduledAt) ?? "—"}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Started</dt>
              <dd className="font-medium text-foreground">
                {formatDateTimeStamp(lesson.startedAt) ?? "—"}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Completed</dt>
              <dd className="font-medium text-foreground">
                {formatDateTimeStamp(lesson.completedAt) ?? "—"}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Reported</dt>
              <dd className="font-medium text-foreground">
                {formatDateTimeStamp(lesson.reportedAt) ?? "—"}
              </dd>
            </div>
          </dl>
        </div>
      </div>
    </aside>
  );
}
