import { useQuery } from "@tanstack/react-query";
import { commandCenterRepository } from "../../infrastructure";

export const aiDelegationPoliciesQueryKey = (orgId: string) =>
  ["organizations", orgId, "ai", "delegation-policies"] as const;

export function useAiDelegationPoliciesQuery(
  orgId: string | undefined,
  enabled = true,
) {
  return useQuery({
    queryKey: aiDelegationPoliciesQueryKey(orgId ?? ""),
    queryFn: () => commandCenterRepository.listDelegationPolicies(orgId!),
    enabled: Boolean(orgId) && enabled,
  });
}
