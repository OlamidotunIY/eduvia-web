import {
  Avatar,
  AvatarFallback,
  AvatarGroup,
  AvatarGroupCount,
  AvatarImage,
} from "@/shared/ui/avatar";
import { cn } from "@/shared/lib/utils";

export interface AvatarGroupItem {
  id: string;
  name: string;
  imageUrl?: string | null;
}

export interface StackedAvatarGroupProps {
  items: AvatarGroupItem[];
  max?: number;
  size?: "default" | "sm" | "lg";
  emptyLabel?: string;
  className?: string;
  grayscale?: boolean;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ""}${parts[1][0] ?? ""}`.toUpperCase();
}

export function StackedAvatarGroup({
  items,
  max = 3,
  size = "sm",
  emptyLabel,
  className,
  grayscale = false,
}: StackedAvatarGroupProps) {
  if (items.length === 0) {
    if (!emptyLabel) return null;
    return (
      <span className="text-xs text-muted-foreground">{emptyLabel}</span>
    );
  }

  const limit = Math.max(1, max);
  const visible = items.slice(0, limit);
  const remaining = items.length - visible.length;

  return (
    <AvatarGroup className={cn(grayscale && "grayscale", className)}>
      {visible.map((item) => (
        <Avatar key={item.id} size={size} title={item.name}>
          {item.imageUrl ? (
            <AvatarImage src={item.imageUrl} alt={item.name} />
          ) : null}
          <AvatarFallback>{getInitials(item.name)}</AvatarFallback>
        </Avatar>
      ))}
      {remaining > 0 ? (
        <AvatarGroupCount
          className="text-[11px] font-medium"
          title={`${remaining} more`}
        >
          +{remaining}
        </AvatarGroupCount>
      ) : null}
    </AvatarGroup>
  );
}
