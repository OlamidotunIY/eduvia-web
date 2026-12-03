import { useQuery } from "@tanstack/react-query";
import { commandCenterRepository } from "../../infrastructure";

export const aiConversationDetailQueryKey = (
  orgId: string,
  conversationId: string,
) => ["organizations", orgId, "ai", "conversations", conversationId] as const;

export function useAiConversationDetailQuery(
  orgId: string | undefined,
  conversationId: string | null | undefined,
  enabled = true,
) {
  return useQuery({
    queryKey: aiConversationDetailQueryKey(orgId ?? "", conversationId ?? ""),
    queryFn: () =>
      commandCenterRepository.getConversation(orgId!, conversationId!),
    enabled: Boolean(orgId && conversationId) && enabled,
  });
}
