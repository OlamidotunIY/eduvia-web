import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { ApproveApplicationDto } from '@/shared/api/generated';
import { organizationRepository } from '../../infrastructure';
import { ORGANIZATION_MEMBERS_QUERY_KEY } from '../queries/use-organization-members.query';
import { TEACHER_APPLICATIONS_QUERY_KEY } from '../queries/use-teacher-applications.query';

export function useApproveApplicationMutation(organizationId?: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      applicationId,
      input,
    }: {
      applicationId: string;
      input?: ApproveApplicationDto;
    }) => {
      if (!organizationId) throw new Error('Missing active organization');
      return organizationRepository.approveApplication(
        organizationId,
        applicationId,
        input,
      );
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: [TEACHER_APPLICATIONS_QUERY_KEY, organizationId],
      });
      void queryClient.invalidateQueries({
        queryKey: [ORGANIZATION_MEMBERS_QUERY_KEY, organizationId],
      });
    },
  });
}
