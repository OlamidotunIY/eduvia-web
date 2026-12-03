import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { UpsertAiDelegationPolicyRequestDto } from "@/shared/api/generated";
import { commandCenterRepository } from "../../infrastructure";
import { aiDelegationPoliciesQueryKey } from "../queries/use-ai-delegation-policies.query";

export function useUpsertAiDelegationPolicyMutation(orgId: string | undefined) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      category,
      input,
    }: {
      category: string;
      input: UpsertAiDelegationPolicyRequestDto;
    }) => {
      if (!orgId) throw new Error("Organization context is required");
      return commandCenterRepository.upsertDelegationPolicy(
        orgId,
        category,
        input,
      );
    },
    onSuccess: () => {
      if (orgId) {
        void queryClient.invalidateQueries({
          queryKey: aiDelegationPoliciesQueryKey(orgId),
        });
      }
    },
  });
}
