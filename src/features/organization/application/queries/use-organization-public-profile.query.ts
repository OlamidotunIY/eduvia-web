import { useQuery } from '@tanstack/react-query';
import { organizationRepository } from '../../infrastructure/repository/organization.repository';

export const ORGANIZATION_PUBLIC_PROFILE_QUERY_KEY = 'organization-public-profile';

export function useOrganizationPublicProfileQuery(slug?: string | null) {
  return useQuery({
    queryKey: [ORGANIZATION_PUBLIC_PROFILE_QUERY_KEY, slug],
    queryFn: async () => {
      if (!slug) return null;
      return organizationRepository.getBySlug(slug);
    },
    enabled: Boolean(slug),
  });
}
