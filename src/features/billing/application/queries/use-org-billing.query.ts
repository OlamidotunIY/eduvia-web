import { useQuery } from '@tanstack/react-query';
import { billingRepository } from '../../infrastructure';

export function useOrgBillingQuery(organizationId?: string) {
  return useQuery({
    queryKey: ['billing', 'account', organizationId],
    queryFn: () => billingRepository.getOrgBillingAccount(organizationId!),
    enabled: Boolean(organizationId),
  });
}
