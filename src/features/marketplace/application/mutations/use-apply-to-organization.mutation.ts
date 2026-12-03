import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { ReceiveTeacherApplicationDto } from '@/shared/api/generated';
import { marketplaceRepository } from '../../infrastructure';

export function useApplyToOrganizationMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      organizationId,
      input,
    }: {
      organizationId: string;
      input: ReceiveTeacherApplicationDto;
    }) => marketplaceRepository.applyToOrganization(organizationId, input),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ['marketplace', 'my-applications'],
      });
    },
  });
}
