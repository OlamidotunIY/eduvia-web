import { useMutation, useQueryClient } from "@tanstack/react-query";
import { commandCenterRepository } from "../../infrastructure";

export function useArchiveAiConversationMutation(orgId: string | undefined) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (conversationId: string) => {
      if (!orgId) throw new Error("Organization context is required");
      return commandCenterRepository.archiveConversation(orgId, conversationId);
    },
    onSuccess: () => {
      if (orgId) {
        void queryClient.invalidateQueries({
          queryKey: ["organizations", orgId, "ai", "conversations"],
        });
      }
    },
  });
}
