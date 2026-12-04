import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { UpdateSubscriptionPlanDto } from '@/shared/api/generated';
import { billingRepository } from '../../infrastructure';

export function useUpdateOrgSubscriptionPlanMutation(organizationId?: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      planId,
      payload,
    }: {
      planId: string;
      payload: UpdateSubscriptionPlanDto;
    }) =>
      billingRepository.updateOrgSubscriptionPlan(
        organizationId!,
        planId,
        payload,
      ),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ['billing', 'subscription-plans', organizationId],
      });
      void queryClient.invalidateQueries({
        queryKey: ['organization', 'marketplace-settings'],
      });
      void queryClient.invalidateQueries({
        queryKey: ['marketplace'],
      });
    },
  });
}
