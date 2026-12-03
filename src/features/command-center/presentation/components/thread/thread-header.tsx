import {
  MessageSquare,
  MoreHorizontal,
  Share2,
  Sparkles,
} from "lucide-react";
import { TokenUsagePopover } from "@/shared/composites/ai";
import type { AiConversation } from "@/shared/domain";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import { TooltipProvider } from "@/shared/ui/tooltip";

interface ThreadHeaderProps {
  thread: AiConversation | null;
  onNewSession: () => void;
}

export function ThreadHeader({ thread, onNewSession }: ThreadHeaderProps) {
  return (
    <div className="flex h-11 sm:h-12 items-center justify-between px-4 sm:px-5 border-b border-border/40 bg-background/80 backdrop-blur-xs shrink-0 select-none">
      <div className="flex items-center gap-2.5 min-w-0">
        {thread ? (
          <div className="flex items-center gap-2 min-w-0">
            <MessageSquare className="size-3.5 text-muted-foreground/60 shrink-0" />
            <span className="truncate text-xs sm:text-sm font-semibold text-foreground">
              {thread.displayTitle}
            </span>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <Sparkles className="size-3.5 text-primary" />
            <span className="text-xs sm:text-sm font-semibold text-foreground">
              New conversation
            </span>
          </div>
        )}
      </div>

      <div className="flex items-center gap-1 sm:gap-1.5">
        <TooltipProvider delay={250}>
          <TokenUsagePopover tooltipSide="bottom" />
        </TooltipProvider>

        <button
          type="button"
          className="flex size-7.5 items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/40 transition-colors cursor-pointer"
          title="Share session"
        >
          <Share2 className="size-3.5" />
        </button>

        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <button
                type="button"
                className="flex size-7.5 items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/40 transition-colors cursor-pointer"
              />
            }
          >
            <MoreHorizontal className="size-4" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-40 text-xs sm:text-sm">
            <DropdownMenuItem
              onClick={onNewSession}
              className="gap-2 text-xs sm:text-sm"
            >
              <Sparkles className="size-3.5" />
              <span>New Session</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
}
