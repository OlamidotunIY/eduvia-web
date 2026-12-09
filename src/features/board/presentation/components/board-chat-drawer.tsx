import { Loader2, MessageSquare } from "lucide-react";
import { useMemo } from "react";
import {
  useConversationDetailQuery,
  useConversationsQuery,
  useSendMessageMutation,
  useToggleReactionMutation,
} from "@/features/messages/application";
import { ChatRoom } from "@/features/messages/presentation/components/chat-room";

interface BoardChatDrawerContentProps {
  classroomId?: string;
  classroomName?: string;
}

/**
 * Classroom Chat Drawer bound directly to the lesson's classroom chatroom.
 * Reuses the platform's existing real-time ChatRoom component and mutations.
 */
export function BoardChatDrawerContent({
  classroomId,
  classroomName,
}: BoardChatDrawerContentProps) {
  const conversationsQuery = useConversationsQuery();

  const classroomConversationId = useMemo(() => {
    const list = conversationsQuery.data ?? [];
    if (!list.length) return null;
    if (classroomId) {
      const byClassroom = list.find(
        (c) =>
          (c as unknown as { classroomId?: string }).classroomId ===
            classroomId ||
          c.id === classroomId,
      );
      if (byClassroom) return byClassroom.id;
    }
    if (classroomName) {
      const lower = classroomName.toLowerCase();
      const byName = list.find((c) => c.title?.toLowerCase().includes(lower));
      if (byName) return byName.id;
    }
    const firstGroup = list.find((c) => c.type === "classroom" || c.type === "group");
    return firstGroup?.id ?? list[0]?.id ?? null;
  }, [classroomId, classroomName, conversationsQuery.data]);

  const detailQuery = useConversationDetailQuery(classroomConversationId);
  const sendMutation = useSendMessageMutation(classroomConversationId);
  const reactionMutation = useToggleReactionMutation(classroomConversationId);

  if (conversationsQuery.isLoading || (classroomConversationId && detailQuery.isLoading)) {
    return (
      <div className="flex flex-1 items-center justify-center gap-2 text-xs text-muted-foreground">
        <Loader2 className="size-4 animate-spin" />
        <span>Loading classroom chat…</span>
      </div>
    );
  }

  if (!classroomConversationId || !detailQuery.data) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-2 px-6 text-center text-xs text-muted-foreground">
        <MessageSquare className="size-7 opacity-40" />
        <p className="font-medium text-foreground">
          Classroom chatroom not ready yet
        </p>
        <p>
          Messages sent in this classroom will appear here automatically once
          the classroom chatroom is initialized.
        </p>
      </div>
    );
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <ChatRoom
        conversation={detailQuery.data}
        onSendMessage={(content) => {
          if (!content.trim()) return;
          sendMutation.mutate({ content });
        }}
        onReact={(messageId, emoji) => {
          reactionMutation.mutate({ messageId, emoji });
        }}
        onCreateNewMessage={() => {}}
        onBrowseContacts={() => {}}
      />
    </div>
  );
}
