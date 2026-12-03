import { Plus, Settings2, Sparkles, X } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { TokenUsagePopover } from "../token-usage-popover";

interface DrawerHeaderProps {
  currentViewId?: string;
  onNewConversation: () => void;
  onTogglePolicies: () => void;
  onClose: () => void;
}

export function DrawerHeader({
  currentViewId,
  onNewConversation,
  onTogglePolicies,
  onClose,
}: DrawerHeaderProps) {
  return (
    <header className="flex items-center justify-between border-b px-4 py-3">
      <div className="flex items-center gap-2">
        <div className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <Sparkles className="size-4" />
        </div>
        <div>
          <h2 className="text-sm font-semibold">Eduvia AI Assistant</h2>
          <p className="text-[11px] text-muted-foreground">
            Context: {currentViewId ?? "workspace"}
          </p>
        </div>
      </div>
      <div className="flex items-center gap-1">
        <TokenUsagePopover />
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          title="New conversation"
          onClick={onNewConversation}
        >
          <Plus className="size-4" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          title="Delegation policies"
          onClick={onTogglePolicies}
        >
          <Settings2 className="size-4" />
        </Button>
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
