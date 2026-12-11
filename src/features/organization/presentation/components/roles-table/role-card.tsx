import { Eye, KeyRound, Pencil, User } from "lucide-react";
import type { OrganizationRoleDefinition } from "@/shared/domain";
import { cn } from "@/shared/lib/utils";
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
import { getRoleIcon } from "./role-icon";

interface RoleCardProps {
  role: OrganizationRoleDefinition;
  isSelected?: boolean;
  canManage?: boolean;
  onSelect: (role: OrganizationRoleDefinition) => void;
}

/** Borderless card view for an organization role definition. */
export function RoleCard({
  role,
  isSelected = false,
  canManage = true,
  onSelect,
}: RoleCardProps) {
  const IconComponent = getRoleIcon(role);
  const permissionCount = role.permissions.length;

  return (
    <Card
      size="sm"
      role="button"
      tabIndex={0}
      onClick={() => onSelect(role)}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onSelect(role);
        }
      }}
      className={cn(
        "h-full justify-between gap-4 border-0 bg-card/80 shadow-none ring-0 transition-colors hover:bg-card cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50",
        isSelected && "bg-emerald-500/5 ring-1 ring-emerald-500/30",
      )}
    >
      <CardHeader className="gap-2">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-emerald-500/20 bg-emerald-500/10 text-emerald-400">
            <IconComponent className="size-4" />
          </div>
          <div className="min-w-0">
            <CardTitle className="truncate text-sm font-semibold text-foreground">
              {role.name}
            </CardTitle>
            <CardDescription className="truncate text-[11px]">
              {role.key || (role.isSystem ? "System default" : "Custom role")}
            </CardDescription>
          </div>
        </div>
        <CardAction>
          {role.isSystem ? (
            <Badge
              variant="outline"
              className="rounded-full border-emerald-500/20 bg-emerald-500/10 px-2.5 py-0.5 text-xs font-medium text-emerald-400"
            >
              System
            </Badge>
          ) : (
            <Badge
              variant="outline"
              className="rounded-full border-border/70 bg-muted/80 px-2.5 py-0.5 text-xs font-medium text-muted-foreground"
            >
              Custom
            </Badge>
          )}
        </CardAction>
      </CardHeader>

      <CardContent className="gap-3 text-xs">
        <p className="line-clamp-2 text-muted-foreground">
          {role.description || "No description provided."}
        </p>

        <div className="flex flex-wrap items-center justify-between gap-2 text-muted-foreground">
          <span className="inline-flex items-center gap-1.5 text-foreground">
            <KeyRound className="size-3.5 text-muted-foreground" />
            <span>
              {permissionCount}{" "}
              {permissionCount === 1 ? "permission" : "permissions"}
            </span>
          </span>
          <span className="inline-flex items-center gap-1.5 text-foreground">
            <User className="size-3.5 text-muted-foreground" />
            <span>
              {role.membersCount}{" "}
              {role.membersCount === 1 ? "member" : "members"}
            </span>
          </span>
        </div>
      </CardContent>

      <CardFooter
        className="justify-between border-t border-border/50 pt-3"
        onClick={(event) => event.stopPropagation()}
      >
        <button
          type="button"
          onClick={() => onSelect(role)}
          className="text-xs font-medium text-primary hover:underline cursor-pointer"
        >
          View permissions
        </button>

        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            className="size-7 rounded-md text-muted-foreground hover:text-foreground"
            onClick={() => onSelect(role)}
            title="View permissions"
            aria-label="View permissions"
          >
            <Eye className="size-3.5" />
          </Button>
          {canManage ? (
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              className="size-7 rounded-md text-muted-foreground hover:text-foreground"
              onClick={() => onSelect(role)}
              title="Edit role"
              aria-label="Edit role"
            >
              <Pencil className="size-3.5" />
            </Button>
          ) : null}
        </div>
      </CardFooter>
    </Card>
  );
}
