import { Calendar, Loader2, MessageSquare } from "lucide-react";
import { StackedAvatarGroup } from "@/shared/composites/avatar-group";
import { Avatar, AvatarFallback, AvatarImage } from "@/shared/ui/avatar";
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
import type { OrgParentDirectoryItem } from "../../domain/parent-invitation.types";

interface ParentCardProps {
  parent: OrgParentDirectoryItem;
  isMessaging?: boolean;
  onMessage: (parentUserId: string, fullName: string) => void;
}

function formatJoinedDate(value: string): string {
  if (!value) return "—";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "—";
  return parsed.toLocaleDateString();
}

/** Borderless card view for an enrolled parent showing registered children via StackedAvatarGroup. */
export function ParentCard({
  parent,
  isMessaging = false,
  onMessage,
}: ParentCardProps) {
  const fullName =
    `${parent.firstName} ${parent.lastName}`.trim() || parent.email;
  const initials =
    `${parent.firstName?.[0] ?? ""}${parent.lastName?.[0] ?? ""}`.toUpperCase() ||
    "P";

  const childrenAvatars = parent.children.map((child) => ({
    id: child.studentId,
    name: `${child.firstName} ${child.lastName}`.trim() || "Student",
    imageUrl: null,
  }));

  const classroomNames = Array.from(
    new Set(
      parent.children.flatMap((child) =>
        child.enrollments.map((enrollment) => enrollment.classroomName),
      ),
    ),
  );
  const visibleClassrooms = classroomNames.slice(0, 2);
  const extraClassrooms = classroomNames.length - visibleClassrooms.length;

  return (
    <Card
      size="sm"
      variant="borderless"
      className="h-full justify-between gap-4 transition-colors hover:bg-muted/75 dark:hover:bg-card/65"
    >
      <CardHeader className="gap-2">
        <div className="flex min-w-0 items-center gap-3">
          <Avatar className="size-9 shrink-0">
            {parent.avatarUrl ? (
              <AvatarImage src={parent.avatarUrl} alt={fullName} />
            ) : null}
            <AvatarFallback className="text-xs font-semibold">
              {initials}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <CardTitle className="truncate text-sm font-semibold text-foreground">
              {fullName}
            </CardTitle>
            <CardDescription className="truncate text-xs">
              {parent.email}
              {parent.phoneNumber ? ` • ${parent.phoneNumber}` : ""}
            </CardDescription>
          </div>
        </div>
        <CardAction>
          {parent.activeSubscriptionsCount > 0 ? (
            <Badge
              variant="outline"
              className="border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
            >
              Active ({parent.activeSubscriptionsCount})
            </Badge>
          ) : (
            <Badge variant="outline">Enrolled</Badge>
          )}
        </CardAction>
      </CardHeader>

      <CardContent className="gap-3 text-xs">
        <div className="flex items-center justify-between gap-2">
          <StackedAvatarGroup
            items={childrenAvatars}
            max={3}
            size="sm"
            emptyLabel="No children linked"
          />
          {parent.children.length > 0 ? (
            <span className="shrink-0 text-[11px] font-medium text-muted-foreground">
              {parent.children.length}{" "}
              {parent.children.length === 1 ? "child" : "children"}
            </span>
          ) : null}
        </div>

        {visibleClassrooms.length > 0 ? (
          <div className="flex flex-wrap items-center gap-1.5">
            {visibleClassrooms.map((classroomName) => (
              <Badge
                key={classroomName}
                variant="secondary"
                className="text-[10px] font-normal"
              >
                {classroomName}
              </Badge>
            ))}
            {extraClassrooms > 0 ? (
              <Badge variant="secondary" className="text-[10px] font-normal">
                +{extraClassrooms} more
              </Badge>
            ) : null}
          </div>
        ) : null}
      </CardContent>

      <CardFooter className="justify-between border-t border-border/50 pt-3">
        <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
          <Calendar className="size-3.5 shrink-0 text-muted-foreground/80" />
          <span>Joined {formatJoinedDate(parent.joinedAt)}</span>
        </span>

        <Button
          size="sm"
          variant="outline"
          disabled={isMessaging}
          onClick={() => onMessage(parent.parentUserId, fullName)}
          className="h-8 gap-1.5 text-xs"
        >
          {isMessaging ? (
            <Loader2 className="size-3.5 animate-spin" />
          ) : (
            <MessageSquare className="size-3.5" />
          )}
          Message
        </Button>
      </CardFooter>
    </Card>
  );
}
