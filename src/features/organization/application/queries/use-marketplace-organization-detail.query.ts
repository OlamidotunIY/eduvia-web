import { useQuery } from '@tanstack/react-query';
import { organizationRepository } from '../../infrastructure';

export function useMarketplaceOrganizationDetailQuery(slugOrId?: string) {
  return useQuery({
    queryKey: ['marketplace', 'organization-detail', slugOrId],
    queryFn: () => organizationRepository.getMarketplaceOrganizationDetail(slugOrId!),
    enabled: Boolean(slugOrId),
    staleTime: 60_000,
  });
}
