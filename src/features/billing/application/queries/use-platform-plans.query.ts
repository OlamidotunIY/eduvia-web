import { useQuery } from '@tanstack/react-query';
import { billingRepository } from '../../infrastructure';

export function usePlatformPlansQuery(organizationId?: string, enabled = true) {
  return useQuery({
    queryKey: ['billing', 'platform-plans', organizationId],
    queryFn: () => billingRepository.getPlatformPlanCatalog(organizationId!),
    enabled: Boolean(organizationId) && enabled,
    staleTime: 1000 * 60 * 5,
  });
}
