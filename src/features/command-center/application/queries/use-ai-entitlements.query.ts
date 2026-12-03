import { useQuery } from "@tanstack/react-query";
import { commandCenterRepository } from "../../infrastructure";

export const aiEntitlementsQueryKey = (orgId: string) =>
  ["organizations", orgId, "ai", "entitlements"] as const;

export function useAiEntitlementsQuery(
  orgId: string | undefined,
  enabled = true,
) {
  return useQuery({
    queryKey: aiEntitlementsQueryKey(orgId ?? ""),
    queryFn: () => commandCenterRepository.getEntitlements(orgId!),
    enabled: Boolean(orgId) && enabled,
  });
}
