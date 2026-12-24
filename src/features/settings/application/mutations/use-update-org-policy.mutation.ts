import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { UpdatePolicyDto } from "@/shared/api/generated";
import { settingsApi } from "../../infrastructure/settings.api";

export function useUpdateOrgPolicyMutation(orgId?: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: UpdatePolicyDto) => {
      if (!orgId) throw new Error("No active organization");
      return settingsApi.updateOrgPolicy(orgId, body);
    },
    onSuccess: (updated) => {
      queryClient.setQueryData(["org-policy", orgId], updated);
    },
  });
}
