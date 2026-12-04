import { useQuery } from '@tanstack/react-query';
import { billingRepository } from '../../infrastructure';

export function useOrgPayoutsQuery(organizationId?: string) {
  return useQuery({
    queryKey: ['billing', 'payouts', organizationId],
    queryFn: () => billingRepository.listOrgPayouts(organizationId!),
    enabled: Boolean(organizationId),
  });
}
