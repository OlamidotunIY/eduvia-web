import { useQuery } from '@tanstack/react-query';
import { marketplaceRepository } from '../../infrastructure';

export function useMyTeacherApplicationsQuery(enabled = true) {
  return useQuery({
    queryKey: ['marketplace', 'my-applications'],
    queryFn: () => marketplaceRepository.listMyApplications(),
    enabled,
    staleTime: 30_000,
  });
}
