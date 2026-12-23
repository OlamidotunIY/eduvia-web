import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from '@/shared/ui/toast';
import { organizationRepository } from '../../infrastructure/repository/organization.repository';
import { ORGANIZATION_MEMBERS_QUERY_KEY } from '../queries/use-organization-members.query';

export function useResendMemberInvitationMutation(organizationId?: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (invitationId: string) => {
      if (!organizationId) throw new Error('Missing active organization');
      return organizationRepository.resendInvitation(organizationId, invitationId);
    },
    onSuccess: () => {
      toast.add({
        title: 'Invitation resent',
        description: 'A fresh invitation link has been emailed.',
        type: 'success',
      });
      queryClient.invalidateQueries({
        queryKey: [ORGANIZATION_MEMBERS_QUERY_KEY, organizationId],
      });
    },
    onError: (err) => {
      toast.add({
        title: 'Failed to resend invitation',
        description: err instanceof Error ? err.message : 'Please try again.',
        type: 'error',
      });
    },
  });
}
