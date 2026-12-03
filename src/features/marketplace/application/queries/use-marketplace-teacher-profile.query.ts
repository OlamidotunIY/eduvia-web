import { useQuery } from '@tanstack/react-query';
import { marketplaceRepository } from '../../infrastructure';

export function useMarketplaceTeacherProfileQuery(userId?: string) {
  return useQuery({
    queryKey: ['marketplace', 'teacher-profile', userId],
    queryFn: () => marketplaceRepository.getPublicTeacherProfile(userId!),
    enabled: Boolean(userId),
    staleTime: 60_000,
  });
}
