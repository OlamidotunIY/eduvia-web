import { Plus } from "lucide-react";
import emptyChatListIllustration from "@/assets/eduvia_empty_chat_list_transparent.png";
import { Button } from "@/shared/ui/button";

interface ConversationListEmptyProps {
  onStartNewChat: () => void;
}

export function ConversationListEmpty({
  onStartNewChat,
}: ConversationListEmptyProps) {
  return (
    <div className="my-auto flex flex-col items-center p-4 sm:p-6 text-center">
      <img
        src={emptyChatListIllustration}
        alt="No conversations yet"
        className="mb-3 h-32 w-32 sm:h-36 sm:w-36 object-contain drop-shadow-md select-none"
      />
      <h3 className="font-heading text-base font-bold text-foreground">
        No conversations yet
      </h3>
      <p className="mt-1.5 max-w-[200px] text-xs text-muted-foreground leading-relaxed">
        Start a new chat with staff, learners, or groups.
      </p>
      <Button
        onClick={onStartNewChat}
        className="mt-5 h-8.5 rounded-lg bg-foreground hover:bg-foreground/90 text-background px-4 text-xs font-semibold shadow-xs transition-all gap-1.5 cursor-pointer"
      >
        <Plus className="size-3.5" />
        <span>Start new chat</span>
      </Button>
    </div>
  );
}
