import { useQuery } from "@tanstack/react-query";
import { settingsApi } from "../../infrastructure/settings.api";

export function useOrgPolicyQuery(orgId?: string, enabled = true) {
  return useQuery({
    queryKey: ["org-policy", orgId],
    queryFn: () => settingsApi.getOrgPolicy(orgId!),
    enabled: Boolean(orgId) && enabled,
    staleTime: 1000 * 60 * 5,
  });
}
