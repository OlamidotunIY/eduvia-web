import { useQuery } from '@tanstack/react-query';
import { billingRepository } from '../../infrastructure';

export const orgSubscriptionPlansQueryKey = (organizationId?: string) =>
  ['billing', 'org-subscription-plans', organizationId] as const;

export function useOrgSubscriptionPlansQuery(
  organizationId?: string,
  activeOnly = true,
) {
  return useQuery({
    queryKey: [...orgSubscriptionPlansQueryKey(organizationId), activeOnly],
    queryFn: async () => {
      if (!organizationId) return [];
      return billingRepository.listOrgSubscriptionPlans(
        organizationId,
        activeOnly,
      );
    },
    enabled: Boolean(organizationId),
  });
}
