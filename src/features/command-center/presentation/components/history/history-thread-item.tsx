import {
  MessageSquare,
  MoreHorizontal,
  Pin,
  PinOff,
  Trash2,
} from "lucide-react";
import { cn } from "cn";
import type { AiConversation } from "@/shared/domain";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";

interface HistoryThreadItemProps {
  thread: AiConversation;
  isActive: boolean;
  isLive: boolean;
  onSelect: (threadId: string) => void;
  onTogglePin?: (threadId: string) => void;
  onDelete?: (threadId: string) => void;
}

export function HistoryThreadItem({
  thread,
  isActive,
  isLive,
  onSelect,
  onTogglePin,
  onDelete,
}: HistoryThreadItemProps) {
  return (
    <div
      className={cn(
        "group relative flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs sm:text-[13.5px] transition-colors cursor-pointer",
        isActive
          ? "bg-muted text-foreground font-semibold shadow-2xs"
          : "text-muted-foreground hover:bg-muted/40 hover:text-foreground font-medium",
      )}
      onClick={() => onSelect(thread.id)}
    >
      <div className="flex items-center gap-2 min-w-0 flex-1">
        {isLive ? (
          <span className="size-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
        ) : (
          <MessageSquare className="size-3.5 text-muted-foreground/60 shrink-0 group-hover:text-foreground" />
        )}
        <span className="truncate leading-normal">{thread.displayTitle}</span>
      </div>

      <div className="ml-2 flex items-center gap-1 shrink-0">
        <span className="text-[11px] tabular-nums text-muted-foreground/70">
          {thread.relativeUpdatedAt()}
        </span>

        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <button
                type="button"
                onClick={(e) => e.stopPropagation()}
                className="opacity-0 group-hover:opacity-100 p-1 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-opacity"
              />
            }
          >
            <MoreHorizontal className="size-3.5" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-36 text-xs sm:text-sm">
            {onTogglePin && (
              <DropdownMenuItem
                onClick={(e) => {
                  e.stopPropagation();
                  onTogglePin(thread.id);
                }}
                className="gap-2 text-xs sm:text-sm"
              >
                {thread.pinned ? (
                  <>
                    <PinOff className="size-3.5" />
                    <span>Unpin</span>
                  </>
                ) : (
                  <>
                    <Pin className="size-3.5" />
                    <span>Pin</span>
                  </>
                )}
              </DropdownMenuItem>
            )}
            {onDelete && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={(e) => {
                    e.stopPropagation();
                    onDelete(thread.id);
                  }}
                  className="gap-2 text-destructive text-xs sm:text-sm"
                >
                  <Trash2 className="size-3.5" />
                  <span>Delete</span>
                </DropdownMenuItem>
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
}
