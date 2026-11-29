import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { UpdateOrganizationProfilePayload } from '@/shared/domain';
import { organizationRepository } from '../../infrastructure/repository/organization.repository';
import { ORGANIZATION_PUBLIC_PROFILE_QUERY_KEY } from '../queries/use-organization-public-profile.query';
import { TEACHER_APPLICATION_SETTINGS_QUERY_KEY } from '../queries/use-teacher-application-settings.query';

export function useUpdateOrganizationProfileMutation(
  organizationId?: string,
  slug?: string | null,
) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: UpdateOrganizationProfilePayload) => {
      if (!organizationId) throw new Error('Missing active organization');
      await organizationRepository.updateProfile(organizationId, input);
    },
    onSuccess: () => {
      if (slug) {
        queryClient.invalidateQueries({
          queryKey: [ORGANIZATION_PUBLIC_PROFILE_QUERY_KEY, slug],
        });
      }
      if (organizationId) {
        queryClient.invalidateQueries({
          queryKey: [TEACHER_APPLICATION_SETTINGS_QUERY_KEY, organizationId],
        });
      }
      queryClient.invalidateQueries({ queryKey: ['marketplace', 'organizations'] });
      queryClient.invalidateQueries({ queryKey: ['auth', 'me'] });
    },
  });
}
