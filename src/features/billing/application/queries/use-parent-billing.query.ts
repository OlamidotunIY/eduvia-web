import { useQuery } from '@tanstack/react-query';
import { billingRepository } from '../../infrastructure';

export function useParentSubscriptionsQuery(enabled = true) {
  return useQuery({
    queryKey: ['billing', 'parent-subscriptions'] as const,
    queryFn: () => billingRepository.listParentSubscriptions(),
    enabled,
  });
}

export function useParentBillingHistoryQuery(enabled = true) {
  return useQuery({
    queryKey: ['billing', 'parent-billing-history'] as const,
    queryFn: () => billingRepository.listParentBillingHistory(),
    enabled,
  });
}
