import { useQuery } from "@tanstack/react-query";
import { commandCenterRepository } from "../../infrastructure";

export const aiConversationsQueryKey = (
  orgId: string,
  limit = 30,
  offset = 0,
) => ["organizations", orgId, "ai", "conversations", { limit, offset }] as const;

export function useAiConversationsQuery(
  orgId: string | undefined,
  options?: { limit?: number; offset?: number; enabled?: boolean },
) {
  const limit = options?.limit ?? 30;
  const offset = options?.offset ?? 0;
  const enabled = options?.enabled ?? true;

  return useQuery({
    queryKey: aiConversationsQueryKey(orgId ?? "", limit, offset),
    queryFn: () =>
      commandCenterRepository.listConversations(orgId!, limit, offset),
    enabled: Boolean(orgId) && enabled,
  });
}
