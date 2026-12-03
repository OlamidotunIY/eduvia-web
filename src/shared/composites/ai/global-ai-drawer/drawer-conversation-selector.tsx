import type { AiConversation } from "@/shared/domain";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";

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
  if (conversations.length === 0) return null;

  const activeConversation = conversations.find(
    (c) => c.id === activeConversationId,
  );

  return (
    <div className="flex items-center gap-2 border-b bg-muted/30 px-4 py-2">
      <Select
        value={activeConversationId ?? "__new__"}
        onValueChange={(val) =>
          onSelectConversation(val === "__new__" || !val ? null : val)
        }
      >
        <SelectTrigger
          aria-label="Select conversation"
          className="h-8 w-full text-xs"
        >
          <SelectValue placeholder="New conversation">
            {activeConversation
              ? activeConversation.shortSessionLabel
              : "New conversation"}
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="__new__" className="text-xs">
            New conversation
          </SelectItem>
          {conversations.map((c) => (
            <SelectItem key={c.id} value={c.id} className="text-xs">
              {c.shortSessionLabel}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
