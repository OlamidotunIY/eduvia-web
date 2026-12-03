import { useMemo, useState } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import type { AiConversation } from "@/shared/domain";
import { HistoryHeader } from "./history-header";
import { HistorySearchBar } from "./history-search-bar";
import { HistoryThreadItem } from "./history-thread-item";

interface CommandCenterHistoryProps {
  threads: AiConversation[];
  selectedThreadId: string | null;
  liveThreadId?: string | null;
  onSelectThread: (threadId: string) => void;
  onNewSession: () => void;
  onCollapsePanel: () => void;
  onTogglePin?: (threadId: string) => void;
  onDeleteThread?: (threadId: string) => void;
}

export function CommandCenterHistory({
  threads,
  selectedThreadId,
  liveThreadId,
  onSelectThread,
  onNewSession,
  onCollapsePanel,
  onTogglePin,
  onDeleteThread,
}: CommandCenterHistoryProps) {
  const [isPinnedExpanded, setIsPinnedExpanded] = useState(true);
  const [showSearch, setShowSearch] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const searchedThreads = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return threads;
    return threads.filter(
      (t) =>
        t.displayTitle.toLowerCase().includes(q) ||
        t.preview.toLowerCase().includes(q),
    );
  }, [threads, searchQuery]);

  const pinnedThreads = useMemo(
    () => searchedThreads.filter((t) => t.pinned),
    [searchedThreads],
  );
  const regularThreads = useMemo(
    () => searchedThreads.filter((t) => !t.pinned),
    [searchedThreads],
  );

  return (
    <aside
      aria-label="AI Conversations"
      className="flex h-full w-full flex-col overflow-hidden bg-background select-none text-xs sm:text-sm"
    >
      <HistoryHeader
        onToggleSearch={() => setShowSearch((prev) => !prev)}
        onNewSession={onNewSession}
        onCollapsePanel={onCollapsePanel}
      />

      {showSearch && (
        <HistorySearchBar
          initialQuery={searchQuery}
          onQueryChange={setSearchQuery}
        />
      )}

      <div className="flex-1 overflow-y-auto px-2 space-y-3.5 scrollbar-thin">
        {pinnedThreads.length > 0 && (
          <div className="space-y-1">
            <button
              type="button"
              onClick={() => setIsPinnedExpanded((prev) => !prev)}
              className="flex items-center gap-1.5 w-full px-2.5 py-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground/70 hover:text-foreground transition-colors group cursor-pointer"
            >
              {isPinnedExpanded ? (
                <ChevronDown className="size-3 text-muted-foreground/60 group-hover:text-foreground" />
              ) : (
                <ChevronRight className="size-3 text-muted-foreground/60 group-hover:text-foreground" />
              )}
              <span>Pinned</span>
              <span className="ml-auto text-xs text-muted-foreground/50">
                {pinnedThreads.length}
              </span>
            </button>

            {isPinnedExpanded && (
              <div className="space-y-0.5">
                {pinnedThreads.map((thread) => (
                  <HistoryThreadItem
                    key={thread.id}
                    thread={thread}
                    isActive={selectedThreadId === thread.id}
                    isLive={liveThreadId === thread.id}
                    onSelect={onSelectThread}
                    onTogglePin={onTogglePin}
                    onDelete={onDeleteThread}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        <div className="space-y-1">
          {pinnedThreads.length > 0 && regularThreads.length > 0 && (
            <div className="px-2.5 pt-1.5 pb-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground/70">
              Recent
            </div>
          )}

          {regularThreads.length > 0 ? (
            regularThreads.map((thread) => (
              <HistoryThreadItem
                key={thread.id}
                thread={thread}
                isActive={selectedThreadId === thread.id}
                isLive={liveThreadId === thread.id}
                onSelect={onSelectThread}
                onTogglePin={onTogglePin}
                onDelete={onDeleteThread}
              />
            ))
          ) : pinnedThreads.length === 0 ? (
            <div className="px-3 py-8 text-center text-xs text-muted-foreground/60">
              No conversations yet
            </div>
          ) : null}
        </div>
      </div>
    </aside>
  );
}
