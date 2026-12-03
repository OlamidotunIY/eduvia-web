import { useQuery } from '@tanstack/react-query';
import { marketplaceRepository } from '../../infrastructure';

export function useMarketplaceOrganizationDetailQuery(slugOrId?: string) {
  return useQuery({
    queryKey: ['marketplace', 'organization-detail', slugOrId],
    queryFn: () => marketplaceRepository.getPublicOrganization(slugOrId!),
    enabled: Boolean(slugOrId),
    staleTime: 60_000,
  });
}
