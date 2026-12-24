import { useQuery } from "@tanstack/react-query";
import { settingsApi } from "../../infrastructure/settings.api";

export function useOrgSettingsQuery(orgId?: string, enabled = true) {
  return useQuery({
    queryKey: ["org-settings", orgId],
    queryFn: () => settingsApi.getOrgSettings(orgId!),
    enabled: Boolean(orgId) && enabled,
    staleTime: 1000 * 60 * 5,
  });
}
