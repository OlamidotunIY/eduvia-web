import { useQuery } from '@tanstack/react-query';
import { marketplaceRepository } from '../../infrastructure';

export const MARKETPLACE_ORG_SUBJECTS_QUERY_KEY =
  'marketplace-organization-subjects';

export function useMarketplaceOrganizationSubjectsQuery(
  organizationId?: string,
  enabled = true,
) {
  return useQuery({
    queryKey: [MARKETPLACE_ORG_SUBJECTS_QUERY_KEY, organizationId],
    queryFn: async () => {
      if (!organizationId) return [];
      return marketplaceRepository.listPublicOrganizationSubjects(
        organizationId,
      );
    },
    enabled: Boolean(organizationId) && enabled,
  });
}
