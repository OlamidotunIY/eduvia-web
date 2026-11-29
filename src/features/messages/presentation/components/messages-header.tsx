import { createPortal } from "react-dom";
import { Plus } from "lucide-react";
import { Switch } from "@/shared/ui/switch";

interface MessagesHeaderProps {
  headerSlot: HTMLDivElement | null;
  unreadOnly: boolean;
  onToggleUnreadOnly: () => void;
  onOpenNewChat: () => void;
}

export function MessagesHeader({
  headerSlot,
  unreadOnly,
  onToggleUnreadOnly,
  onOpenNewChat,
}: MessagesHeaderProps) {
  if (!headerSlot) return null;

  return createPortal(
    <div className="flex h-full min-w-0 items-center justify-end gap-2 md:gap-3.5 shrink-0">
      {/* Unread Only Switch (Shadcn Switch) */}
      <div className="flex items-center gap-2">
        <label
          htmlFor="messages-unread-only"
          className="hidden sm:inline text-xs text-muted-foreground hover:text-foreground transition-colors cursor-pointer select-none"
        >
          Unread only
        </label>
        <Switch
          id="messages-unread-only"
          checked={unreadOnly}
          onCheckedChange={() => onToggleUnreadOnly()}
          aria-label="Unread only"
        />
      </div>

      {/* New Chat Button */}
      <button
        type="button"
        onClick={onOpenNewChat}
        className="size-8 sm:size-auto sm:h-8.5 sm:px-3.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors shadow-xs shrink-0 cursor-pointer"
      >
        <Plus className="size-3.5 stroke-[2.5]" />
        <span className="hidden sm:inline">New chat</span>
      </button>
    </div>,
    headerSlot,
  );
}
