import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from '@/shared/ui/toast';
import { organizationRepository } from '../../infrastructure/repository/organization.repository';
import { ORGANIZATION_MEMBERS_QUERY_KEY } from '../queries/use-organization-members.query';

export function useRevokeMemberInvitationMutation(organizationId?: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (invitationId: string) => {
      if (!organizationId) throw new Error('Missing active organization');
      return organizationRepository.revokeInvitation(organizationId, invitationId);
    },
    onSuccess: () => {
      toast.add({
        title: 'Invitation revoked',
        description: 'The invitation link is no longer valid.',
        type: 'success',
      });
      queryClient.invalidateQueries({
        queryKey: [ORGANIZATION_MEMBERS_QUERY_KEY, organizationId],
      });
    },
    onError: (err) => {
      toast.add({
        title: 'Failed to revoke invitation',
        description: err instanceof Error ? err.message : 'Please try again.',
        type: 'error',
      });
    },
  });
}
