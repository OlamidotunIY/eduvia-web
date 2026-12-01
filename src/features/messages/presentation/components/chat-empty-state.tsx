import { ArrowLeft, MessageSquare, PanelLeft, Plus, UsersRound } from "lucide-react";
import noConversationIllustration from "@/assets/eduvia_no_conversation_selected_transparent.png";
import { Button } from "@/shared/ui/button";

interface ChatEmptyStateProps {
  onCreateNewMessage: () => void;
  onBrowseContacts: () => void;
  onToggleChatList?: () => void;
  isChatListOpen?: boolean;
}

export function ChatEmptyState({
  onCreateNewMessage,
  onBrowseContacts,
  onToggleChatList,
  isChatListOpen,
}: ChatEmptyStateProps) {
  return (
    <div className="flex h-full min-h-0 flex-1 min-w-0 flex-col bg-background overflow-hidden">
      {/* 1. Mini Top Breadcrumb/Header */}
      <div className="flex h-14 items-center gap-2 border-b border-border/40 px-3.5 md:px-5 shrink-0 bg-background/50">
        {onToggleChatList && (
          <button
            type="button"
            onClick={onToggleChatList}
            title={isChatListOpen ? "Hide conversation list" : "Show conversation list"}
            className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-border/40 text-muted-foreground hover:bg-muted/30 hover:text-foreground transition-colors cursor-pointer mr-1"
          >
            <PanelLeft className="size-4 hidden md:block" />
            <ArrowLeft className="size-4 md:hidden" />
          </button>
        )}
        <div className="flex size-7 items-center justify-center rounded-lg border border-border/40 bg-muted/20 text-muted-foreground">
          <MessageSquare className="size-3.5" />
        </div>
        <span className="font-heading text-xs font-bold text-foreground">
          Messages
        </span>
        <span className="text-xs text-muted-foreground/60 hidden sm:inline">•</span>
        <span className="text-xs text-muted-foreground truncate hidden sm:inline">
          Select a conversation or start a new one
        </span>
      </div>

      {/* 2. Main Empty State Body */}
      <div className="flex min-h-0 flex-1 flex-col items-center overflow-y-auto p-6 md:p-8 text-center">
        <div className="my-auto flex flex-col items-center">
          <img
            src={noConversationIllustration}
            alt="No conversation selected"
            className="mb-5 h-44 w-44 md:h-52 md:w-52 object-contain drop-shadow-md select-none"
          />
          <h3 className="font-heading text-xl md:text-2xl font-bold tracking-tight text-foreground">
            No conversation selected
          </h3>
          <p className="mt-2 max-w-md text-xs md:text-sm text-muted-foreground leading-relaxed">
            Choose a conversation from the list or start a new one to begin messaging.
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Button
              onClick={onCreateNewMessage}
              className="h-9 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white px-4 text-xs font-semibold shadow-xs transition-all gap-1.5 cursor-pointer"
            >
              <Plus className="size-3.5" />
              <span>Create new message</span>
            </Button>

            <Button
              variant="outline"
              onClick={onBrowseContacts}
              className="h-9 rounded-lg border-border/60 bg-muted/20 px-4 text-xs font-semibold text-foreground hover:bg-muted/40 transition-all gap-1.5 cursor-pointer"
            >
              <UsersRound className="size-3.5" />
              <span>Browse contacts</span>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
