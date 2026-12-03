import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { CreateAiConversationRequestDto } from "@/shared/api/generated";
import { commandCenterRepository } from "../../infrastructure";

export function useCreateAiConversationMutation(orgId: string | undefined) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input?: CreateAiConversationRequestDto) => {
      if (!orgId) throw new Error("Organization context is required");
      return commandCenterRepository.createConversation(orgId, input);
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
