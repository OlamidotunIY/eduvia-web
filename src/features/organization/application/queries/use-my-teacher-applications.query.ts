import { useQuery } from '@tanstack/react-query';
import { organizationRepository } from '../../infrastructure';

export function useMyTeacherApplicationsQuery(enabled = true) {
  return useQuery({
    queryKey: ['marketplace', 'my-applications'],
    queryFn: () => organizationRepository.listMyApplications(),
    enabled,
    staleTime: 30_000,
  });
}
