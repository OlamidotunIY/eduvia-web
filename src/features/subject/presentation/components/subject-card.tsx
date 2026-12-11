import { Calendar, Edit3, Power } from "lucide-react";
import type { OrganizationSubjectRecord } from "@/shared/domain";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/shared/ui/card";

interface SubjectCardProps {
  subject: OrganizationSubjectRecord;
  platformSubjectName?: string | null;
  formattedCreatedAt: string;
  canUpdate: boolean;
  onEdit: (subject: OrganizationSubjectRecord) => void;
  onToggleActive: (subject: OrganizationSubjectRecord) => void;
}

/** Borderless card view for an organization subject matching table columns and actions. */
export function SubjectCard({
  subject,
  platformSubjectName,
  formattedCreatedAt,
  canUpdate,
  onEdit,
  onToggleActive,
}: SubjectCardProps) {
  return (
    <Card
      size="sm"
      variant="borderless"
      className="h-full justify-between gap-4 transition-colors hover:bg-muted/75 dark:hover:bg-card/65"
    >
      <CardHeader className="gap-1.5">
        <div className="min-w-0">
          <CardTitle className="truncate text-sm font-semibold text-foreground">
            {subject.name}
          </CardTitle>
          <CardDescription className="mt-1">
            {platformSubjectName ? (
              <Badge variant="outline" className="text-[11px]">
                Eduvia · {platformSubjectName}
              </Badge>
            ) : (
              <span className="text-xs text-muted-foreground">
                Organization custom
              </span>
            )}
          </CardDescription>
        </div>
        <CardAction>
          <Badge
            variant="outline"
            className={
              subject.isActive
                ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                : "border-muted-foreground/20 bg-muted text-muted-foreground"
            }
          >
            {subject.isActive ? "Active" : "Inactive"}
          </Badge>
        </CardAction>
      </CardHeader>

      <CardContent className="gap-3 text-xs">
        <p className="line-clamp-2 text-muted-foreground">
          {subject.description || "No description provided."}
        </p>
      </CardContent>

      <CardFooter className="justify-between border-t border-border/50 pt-3">
        <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
          <Calendar className="size-3.5 shrink-0 text-muted-foreground/80" />
          <span>Created {formattedCreatedAt}</span>
        </span>

        {canUpdate ? (
          <div className="flex items-center gap-1">
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              className="size-7 text-muted-foreground hover:text-foreground"
              title="Edit subject"
              aria-label="Edit subject"
              onClick={() => onEdit(subject)}
            >
              <Edit3 className="size-4" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              className="size-7 text-muted-foreground hover:text-foreground"
              title={
                subject.isActive ? "Deactivate subject" : "Reactivate subject"
              }
              aria-label={
                subject.isActive ? "Deactivate subject" : "Reactivate subject"
              }
              onClick={() => onToggleActive(subject)}
            >
              <Power className="size-4" />
            </Button>
          </div>
        ) : null}
      </CardFooter>
    </Card>
  );
}
