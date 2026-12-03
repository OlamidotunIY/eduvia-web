import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { CreateSubscriptionPlanDto } from '@/shared/api/generated';
import { billingRepository } from '../../infrastructure';
import { orgSubscriptionPlansQueryKey } from '../queries/use-org-subscription-plans.query';

export function useCreateOrgSubscriptionPlanMutation(organizationId?: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: CreateSubscriptionPlanDto) => {
      if (!organizationId) throw new Error('Missing active organization');
      return billingRepository.createOrgSubscriptionPlan(
        organizationId,
        payload,
      );
    },
    onSuccess: () => {
      if (organizationId) {
        void queryClient.invalidateQueries({
          queryKey: orgSubscriptionPlansQueryKey(organizationId),
        });
      }
      void queryClient.invalidateQueries({ queryKey: ['marketplace'] });
    },
  });
}
