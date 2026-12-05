import { useQuery } from "@tanstack/react-query";
import { aiQuotaStore } from "@/shared/store";
import { commandCenterRepository } from "../../infrastructure";

export const orgAiQuotaQueryKey = (orgId: string) =>
  ["organizations", orgId, "ai", "quota"] as const;

export function useOrgAiQuotaQuery(orgId: string | undefined, enabled = true) {
  return useQuery({
    queryKey: orgAiQuotaQueryKey(orgId ?? ""),
    queryFn: async () => {
      const summary = await commandCenterRepository.getOrgAiQuota(orgId!);
      aiQuotaStore.getState().setQuota(summary);
      return summary;
    },
    enabled: Boolean(orgId) && enabled,
    staleTime: Infinity,
    refetchOnWindowFocus: false,
  });
}
