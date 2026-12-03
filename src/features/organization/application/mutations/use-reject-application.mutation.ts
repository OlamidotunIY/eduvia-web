import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { RejectApplicationDto } from '@/shared/api/generated';
import { organizationRepository } from '../../infrastructure';
import { TEACHER_APPLICATIONS_QUERY_KEY } from '../queries/use-teacher-applications.query';

export function useRejectApplicationMutation(organizationId?: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      applicationId,
      input,
    }: {
      applicationId: string;
      input?: RejectApplicationDto;
    }) => {
      if (!organizationId) throw new Error('Missing active organization');
      return organizationRepository.rejectApplication(
        organizationId,
        applicationId,
        input,
      );
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: [TEACHER_APPLICATIONS_QUERY_KEY, organizationId],
      });
    },
  });
}
