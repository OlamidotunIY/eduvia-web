import { useQuery } from '@tanstack/react-query';
import { marketplaceRepository } from '../../infrastructure';

export const marketplaceOrganizationsQueryKey = [
  'marketplace',
  'organizations',
] as const;

export function useMarketplaceOrganizationsQuery() {
  return useQuery({
    queryKey: marketplaceOrganizationsQueryKey,
    queryFn: () => marketplaceRepository.listPublicOrganizations(),
  });
}
