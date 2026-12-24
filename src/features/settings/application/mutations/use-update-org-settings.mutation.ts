import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { UpdateOrganizationSettingsDto } from "@/shared/api/generated";
import { settingsApi } from "../../infrastructure/settings.api";

export function useUpdateOrgSettingsMutation(orgId?: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: UpdateOrganizationSettingsDto) => {
      if (!orgId) throw new Error("No active organization");
      return settingsApi.updateOrgSettings(orgId, body);
    },
    onSuccess: (updated) => {
      queryClient.setQueryData(["org-settings", orgId], updated);
    },
  });
}
