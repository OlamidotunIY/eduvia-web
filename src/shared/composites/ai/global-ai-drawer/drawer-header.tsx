import { Plus, Settings2, Sparkles, X } from "lucide-react";
import type { AiConversation } from "@/shared/domain";
import { Button } from "@/shared/ui/button";
import { useFeature } from "@/shared/composites/rbac";
import { DrawerConversationSelector } from "./drawer-conversation-selector";

interface DrawerHeaderProps {
  currentViewId?: string;
  conversations: AiConversation[];
  activeConversationId: string | null;
  onSelectConversation: (id: string | null) => void;
  onNewConversation: () => void;
  onTogglePolicies: () => void;
  onClose: () => void;
}

export function DrawerHeader({
  currentViewId,
  conversations,
  activeConversationId,
  onSelectConversation,
  onNewConversation,
  onTogglePolicies,
  onClose,
}: DrawerHeaderProps) {
  const delegationAccess = useFeature("ai.delegation");

  return (
    <header className="flex items-center justify-between gap-2 border-b px-4 py-3">
      <div className="flex min-w-0 items-center gap-2.5">
        <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <Sparkles className="size-4" />
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <h2 className="shrink-0 text-sm font-semibold">Eduvia AI</h2>
            {conversations.length > 0 && (
              <>
                <span className="text-muted-foreground/50">/</span>
                <DrawerConversationSelector
                  conversations={conversations}
                  activeConversationId={activeConversationId}
                  onSelectConversation={onSelectConversation}
                />
              </>
            )}
          </div>
          <p className="text-[11px] text-muted-foreground">
            Context: {currentViewId ?? "workspace"}
          </p>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-1">
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          title="New conversation"
          onClick={onNewConversation}
        >
          <Plus className="size-4" />
        </Button>
        {delegationAccess.canManage && (
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            title="Delegation policies"
            onClick={onTogglePolicies}
          >
            <Settings2 className="size-4" />
          </Button>
        )}
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label="Close AI drawer"
          onClick={onClose}
        >
          <X className="size-4" />
        </Button>
      </div>
    </header>
  );
}
