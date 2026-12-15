import {
  Check,
  ChevronDown,
  History,
  MessageSquare,
  Plus,
  Search,
} from "lucide-react";
import { useMemo, useState } from "react";
import { cn } from "cn";
import type { AiConversation } from "@/shared/domain";
import { Input } from "@/shared/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/ui/popover";

interface DrawerConversationSelectorProps {
  conversations: AiConversation[];
  activeConversationId: string | null;
  onSelectConversation: (id: string | null) => void;
}

export function DrawerConversationSelector({
  conversations,
  activeConversationId,
  onSelectConversation,
}: DrawerConversationSelectorProps) {
  const [open, setOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const activeConversation = useMemo(
    () => conversations.find((c) => c.id === activeConversationId),
    [activeConversationId, conversations],
  );

  const filteredConversations = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return conversations;
    return conversations.filter(
      (c) =>
        c.displayTitle.toLowerCase().includes(query) ||
        c.preview.toLowerCase().includes(query),
    );
  }, [conversations, searchQuery]);

  if (conversations.length === 0) return null;

  const handleOpenChange = (nextOpen: boolean) => {
    setOpen(nextOpen);
    if (!nextOpen) {
      setSearchQuery("");
    }
  };

  const handleSelect = (id: string | null) => {
    onSelectConversation(id);
    handleOpenChange(false);
  };

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger
        render={
          <button
            type="button"
            aria-label="Switch conversation"
            className="group flex max-w-[300px] items-center gap-1.5 rounded-md px-2 py-1 text-left text-xs font-medium text-foreground transition-colors hover:bg-muted cursor-pointer"
          />
        }
      >
        <History className="size-3.5 shrink-0 text-muted-foreground group-hover:text-foreground" />
        <span className="truncate">
          {activeConversation ? activeConversation.displayTitle : "New chat"}
        </span>
        <ChevronDown
          className={cn(
            "size-3.5 shrink-0 text-muted-foreground transition-transform",
            open && "rotate-180",
          )}
        />
      </PopoverTrigger>

      <PopoverContent align="start" sideOffset={8} className="w-80 p-0">
        <div className="border-b p-2">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Search chats..."
              className="h-8 pl-8 text-xs"
              autoFocus
            />
          </div>
        </div>

        <div className="border-b p-1">
          <button
            type="button"
            onClick={() => handleSelect(null)}
            className={cn(
              "flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-xs font-medium transition-colors cursor-pointer",
              activeConversationId === null
                ? "bg-primary/10 text-primary"
                : "text-foreground hover:bg-muted/60",
            )}
          >
            <Plus className="size-3.5 shrink-0" />
            <span>New conversation</span>
          </button>
        </div>

        <div className="max-h-72 overflow-y-auto p-1">
          {filteredConversations.length === 0 ? (
            <p className="px-3 py-6 text-center text-xs text-muted-foreground">
              No matching conversations
            </p>
          ) : (
            <div className="space-y-0.5">
              {filteredConversations.map((conversation) => {
                const isSelected = conversation.id === activeConversationId;
                return (
                  <button
                    key={conversation.id}
                    type="button"
                    onClick={() => handleSelect(conversation.id)}
                    className={cn(
                      "flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-2 text-left transition-colors cursor-pointer",
                      isSelected
                        ? "bg-muted text-foreground"
                        : "text-muted-foreground hover:bg-muted/50 hover:text-foreground",
                    )}
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-2">
                      {conversation.isRunning ? (
                        <span className="size-2 shrink-0 animate-pulse rounded-full bg-emerald-500" />
                      ) : (
                        <MessageSquare className="size-3.5 shrink-0 opacity-60" />
                      )}
                      <span
                        className={cn(
                          "truncate text-xs",
                          isSelected ? "font-semibold" : "font-medium",
                        )}
                      >
                        {conversation.displayTitle}
                      </span>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      <span className="text-[11px] tabular-nums text-muted-foreground/75">
                        {conversation.relativeUpdatedAt()}
                      </span>
                      {isSelected && <Check className="size-3.5 text-primary" />}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
