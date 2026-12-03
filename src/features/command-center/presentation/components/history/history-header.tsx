import { PanelRightClose, Search, SquarePen } from "lucide-react";

interface HistoryHeaderProps {
  onToggleSearch: () => void;
  onNewSession: () => void;
  onCollapsePanel: () => void;
}

export function HistoryHeader({
  onToggleSearch,
  onNewSession,
  onCollapsePanel,
}: HistoryHeaderProps) {
  return (
    <>
      <div className="flex items-center justify-between px-3.5 pt-3 pb-2 shrink-0">
        <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground/80 px-1">
          Chats
        </span>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onToggleSearch}
            aria-label="Search sessions"
            title="Search sessions"
            className="flex size-7 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted/40 hover:text-foreground transition-colors cursor-pointer"
          >
            <Search className="size-3.5" />
          </button>

          <button
            type="button"
            onClick={onCollapsePanel}
            aria-label="Close chats drawer"
            title="Close chats drawer"
            className="flex size-7 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted/40 hover:text-foreground transition-colors cursor-pointer"
          >
            <PanelRightClose className="size-3.5" />
          </button>
        </div>
      </div>

      <div className="px-3 pt-0.5 pb-2.5 shrink-0">
        <button
          type="button"
          onClick={onNewSession}
          className="flex items-center gap-2.5 w-full px-3 py-2 rounded-xl border border-border/50 bg-background hover:bg-muted/40 text-xs sm:text-sm font-medium text-foreground shadow-2xs transition-colors cursor-pointer"
        >
          <SquarePen className="size-4 text-muted-foreground" />
          <span>New chat</span>
        </button>
      </div>
    </>
  );
}
