import { useQuery } from '@tanstack/react-query';
import { billingRepository } from '../../infrastructure';

export function useConnectStatusQuery(organizationId?: string) {
  return useQuery({
    queryKey: ['billing', 'connect-status', organizationId],
    queryFn: () => billingRepository.getConnectStatus(organizationId!),
    enabled: Boolean(organizationId),
  });
}
