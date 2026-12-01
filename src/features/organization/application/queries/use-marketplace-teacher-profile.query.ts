import { useQuery } from '@tanstack/react-query';
import { organizationRepository } from '../../infrastructure';

export function useMarketplaceTeacherProfileQuery(userId?: string) {
  return useQuery({
    queryKey: ['marketplace', 'teacher-profile', userId],
    queryFn: () => organizationRepository.getMarketplaceTeacherProfile(userId!),
    enabled: Boolean(userId),
    staleTime: 60_000,
  });
}
