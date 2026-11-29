import { useMutation, useQueryClient } from "@tanstack/react-query";
import { messagesRepository } from "../../infrastructure";
import { MESSAGES_DETAIL_QUERY_KEY } from "../queries/use-conversation-detail.query";

export function useToggleReactionMutation(conversationId: string | null) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      messageId,
      emoji,
    }: {
      messageId: string;
      emoji: string;
    }) => {
      if (!conversationId) throw new Error("No conversation selected");
      return messagesRepository.toggleMessageReaction(
        conversationId,
        messageId,
        emoji,
      );
    },
    onSuccess: () => {
      if (conversationId) {
        void queryClient.invalidateQueries({
          queryKey: [MESSAGES_DETAIL_QUERY_KEY, conversationId],
        });
      }
    },
  });
}
